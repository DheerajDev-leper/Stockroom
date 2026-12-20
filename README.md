# Inventory Ledger

## Backend setup

1. Copy `.env.example` to `.env`.
2. Set `DATABASE_URL` to a PostgreSQL database.
3. Set `JWT_SECRET_KEY` to a unique random secret.
4. Each registered username automatically receives a separate inventory.
5. Install dependencies with `pip install -r requirements.txt`.
6. Start the API with `uvicorn backend.main:app --reload`.

## Frontend setup

1. Copy `frontend/.env.example` to `frontend/.env`.
2. Set `REACT_APP_API_URL` if the API is not at `http://localhost:8000`.
3. Run `npm install` inside `frontend`.
4. Start the UI with `npm start`.

## Tests

Run `pytest backend/test_models.py` and `npm run build --prefix frontend`.
