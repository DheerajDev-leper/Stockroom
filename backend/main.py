import os

from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from sqlalchemy import inspect, text

try:
    from .models import Product, ProductCreate, ProductUpdate, UserCreate, UserOut, Token
    from .database import SessionLocal, engine
    from . import database_model
    from . import auth
except ImportError:
    from models import Product, ProductCreate, ProductUpdate, UserCreate, UserOut, Token
    from database import SessionLocal, engine
    import database_model
    import auth

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        origin.strip()
        for origin in os.getenv("CORS_ORIGINS", "http://localhost:3000").split(",")
        if origin.strip()
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

database_model.Base.metadata.create_all(bind=engine)

@app.get("/")
def greet():
    return "Welcome"

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def ensure_inventories_and_migrate():
    db = SessionLocal()
    try:
        users = db.query(database_model.User).all()
        first_inventory = db.query(database_model.Inventory).first()

        for user in users:
            inventory = db.query(database_model.Inventory).filter(
                database_model.Inventory.user_id == user.id
            ).first()
            if inventory is None:
                inventory = database_model.Inventory(user_id=user.id)
                db.add(inventory)
                db.flush()
            if first_inventory is None:
                first_inventory = inventory

        db.commit()

        inspector = inspect(db.bind)
        if "product" in inspector.get_table_names():
            product_columns = {
                column["name"] for column in inspector.get_columns("product")
            }
            if "inventory_id" not in product_columns:
                db.execute(text(
                    "ALTER TABLE product ADD COLUMN inventory_id INTEGER"
                ))
                db.commit()

                if first_inventory is not None:
                    db.execute(
                        text("UPDATE product SET inventory_id = :inventory_id "
                             "WHERE inventory_id IS NULL"),
                        {"inventory_id": first_inventory.id},
                    )
                    db.commit()
                else:
                    db.execute(text("DELETE FROM product"))
                    db.commit()

                if db.bind.dialect.name == "postgresql":
                    db.execute(text(
                        "ALTER TABLE product ALTER COLUMN inventory_id SET NOT NULL"
                    ))
                    db.commit()

        db.execute(text(
            "CREATE INDEX IF NOT EXISTS ix_product_inventory_id "
            "ON product (inventory_id)"
        ))
        db.commit()

        if db.bind.dialect.name == "postgresql":
            sequence_name = db.execute(text(
                "SELECT pg_get_serial_sequence('product', 'id')"
            )).scalar_one()
            if sequence_name is None:
                raise RuntimeError("Product ID column has no PostgreSQL sequence")
            db.execute(
                text(
                    "SELECT setval(CAST(:sequence_name AS regclass), "
                    "COALESCE(MAX(id), 1), COUNT(*) > 0) FROM product"
                ),
                {"sequence_name": sequence_name},
            )
            db.commit()
    finally:
        db.close()


def get_user_inventory(db: Session, user: database_model.User):
    inventory = db.query(database_model.Inventory).filter(
        database_model.Inventory.user_id == user.id
    ).first()
    if inventory is None:
        inventory = database_model.Inventory(user_id=user.id)
        db.add(inventory)
        db.commit()
        db.refresh(inventory)
    return inventory


ensure_inventories_and_migrate()


# ---------- Auth ----------

@app.post("/auth/register", response_model=UserOut)
def register(user: UserCreate, db: Session = Depends(get_db)):
    existing = db.query(database_model.User).filter(
        database_model.User.username == user.username
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Username already taken")

    db_user = database_model.User(
        username=user.username,
        hashed_password=auth.hash_password(user.password),
    )
    db.add(db_user)
    try:
        db.flush()
        db.add(database_model.Inventory(user_id=db_user.id))
        db.commit()
        db.refresh(db_user)
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Username already taken")
    return db_user


@app.post("/auth/login", response_model=Token)
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = auth.authenticate_user(db, form_data.username, form_data.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token = auth.create_access_token(data={"sub": user.username})
    return Token(access_token=access_token)


@app.get("/auth/me", response_model=UserOut)
def read_current_user(current_user: database_model.User = Depends(auth.get_current_user)):
    return current_user


# ---------- Products (all require a valid token) ----------

@app.get("/products")
def get_all_products(
    db: Session = Depends(get_db),
    current_user: database_model.User = Depends(auth.get_current_user),
):
    inventory = get_user_inventory(db, current_user)
    db_products = db.query(database_model.Product).filter(
        database_model.Product.inventory_id == inventory.id
    ).all()
    return db_products

@app.get("/products/{id}")
def get_product_by_id(
    id: int,
    db: Session = Depends(get_db),
    current_user: database_model.User = Depends(auth.get_current_user),
):
    inventory = get_user_inventory(db, current_user)
    db_product = db.query(database_model.Product).filter(
        database_model.Product.id == id,
        database_model.Product.inventory_id == inventory.id,
    ).first()
    if db_product is None:
        raise HTTPException(status_code=404, detail="Product not found")
    return db_product

@app.post("/products")
def add_products(
    product: ProductCreate,
    db: Session = Depends(get_db),
    current_user: database_model.User = Depends(auth.get_current_user),
):
    inventory = get_user_inventory(db, current_user)
    db_product = database_model.Product(
        **product.model_dump(),
        inventory_id=inventory.id,
    )
    db.add(db_product)
    try:
        db.commit()
        db.refresh(db_product)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Product could not be created because of a database conflict",
        )
    return db_product

@app.put("/products/{id}")
def update_product(
    id: int,
    product: ProductUpdate,
    db: Session = Depends(get_db),
    current_user: database_model.User = Depends(auth.get_current_user),
):
    inventory = get_user_inventory(db, current_user)
    db_product = db.query(database_model.Product).filter(
        database_model.Product.id == id,
        database_model.Product.inventory_id == inventory.id,
    ).first()
    if db_product:
        db_product.name = product.name
        db_product.description = product.description
        db_product.price = product.price
        db_product.quantity = product.quantity
        db.commit()
        db.refresh(db_product)
        return db_product
    else:
        raise HTTPException(status_code=404, detail="Product not found")

@app.delete("/products/{id}")
def delete_product(
    id: int,
    db: Session = Depends(get_db),
    current_user: database_model.User = Depends(auth.get_current_user),
):
    inventory = get_user_inventory(db, current_user)
    db_product = db.query(database_model.Product).filter(
        database_model.Product.id == id,
        database_model.Product.inventory_id == inventory.id,
    ).first()
    if db_product:
        db.delete(db_product)
        db.commit()
        return {"detail": "Product deleted successfully."}
    else:
        raise HTTPException(status_code=404, detail="Product not found")