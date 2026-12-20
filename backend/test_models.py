import pytest
from pydantic import ValidationError
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from database_model import Base, Inventory, Product as DatabaseProduct, User

from models import Product, ProductCreate, UserCreate


def test_product_rejects_negative_values():
    with pytest.raises(ValidationError):
        Product(id=1, name="Phone", description="Test", price=-1, quantity=1)

    with pytest.raises(ValidationError):
        Product(id=1, name="Phone", description="Test", price=1, quantity=-1)


def test_product_accepts_valid_decimal_values():
    product = Product(id=1, name="Phone", description="Test", price="12.34", quantity=5)
    assert str(product.price) == "12.34"


def test_registration_requires_strong_username_and_password():
    with pytest.raises(ValidationError):
        UserCreate(username="bad username", password="password")

    with pytest.raises(ValidationError):
        UserCreate(username="valid_user", password="short")

    user = UserCreate(username="valid_user", password="long-password")
    assert user.username == "valid_user"


def test_users_get_separate_inventory_records():
    engine = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(engine)
    session = sessionmaker(bind=engine)()

    first = User(username="first", hashed_password="hash")
    second = User(username="second", hashed_password="hash")
    session.add_all([first, second])
    session.flush()

    first_inventory = Inventory(user_id=first.id)
    second_inventory = Inventory(user_id=second.id)
    session.add_all([first_inventory, second_inventory])
    session.commit()

    assert first_inventory.id != second_inventory.id
    assert first_inventory.user_id == first.id
    assert second_inventory.user_id == second.id


def test_product_create_does_not_require_id():
    product = ProductCreate(
        name="Phone",
        description="Test",
        price="12.34",
        quantity=5,
    )
    assert product.name == "Phone"


def test_database_generates_product_ids():
    engine = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(engine)
    session = sessionmaker(bind=engine)()

    inventory = Inventory(user_id=1)
    session.add(inventory)
    session.flush()

    first = DatabaseProduct(
        inventory_id=inventory.id,
        name="First",
        description="Test",
        price="10.00",
        quantity=1,
    )
    second = DatabaseProduct(
        inventory_id=inventory.id,
        name="Second",
        description="Test",
        price="20.00",
        quantity=2,
    )
    session.add_all([first, second])
    session.commit()

    assert first.id is not None
    assert second.id is not None
    assert first.id != second.id
