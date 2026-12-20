# Stockroom – Inventory Ledger

A full-stack inventory management application that allows users to maintain and manage their inventory through a dedicated account. Each registered user automatically gets a separate inventory, ensuring data isolation between users.

## 🚀 Features

- **User Authentication:** Secure authentication using JWT.
- **Individual Inventories:** Each registered username automatically receives a separate inventory.
- **Data Isolation:** Users have their own inventory data.
- **REST API:** Backend API built using FastAPI.
- **Database Integration:** PostgreSQL for persistent data storage.
- **Frontend Interface:** React-based user interface.
- **Environment Configuration:** Environment variables for managing application settings and secrets.

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| Python | Backend programming |
| FastAPI | REST API development |
| PostgreSQL | Database |
| JWT | Authentication |
| React.js | Frontend |
| JavaScript | Frontend programming |
| Pytest | Backend testing |
| npm | Frontend dependency management |

## 📁 Project Structure

```text
Stockroom/
│
├── backend/
│   ├── main.py
│   └── ...
│
├── frontend/
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── ...
│
├── .env.example
├── .gitignore
├── requirements.txt
└── README.md
```

## ⚙️ Installation & Setup

### 1. Clone the Repository

```bash
git clone https://github.com/DheerajDev-leper/Stockroom.git

cd Stockroom
```

### 2. Backend Setup

Create and activate a virtual environment:

**Windows:**

```bash
python -m venv venv
venv\Scripts\activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

### 3. Configure Environment Variables

Copy the example environment file:

```bash
copy .env.example .env
```

Configure the following variables in your `.env` file:

```env
DATABASE_URL=your_postgresql_connection_string
JWT_SECRET_KEY=your_secure_random_secret
```

Make sure PostgreSQL is running and the database is accessible.

### 4. Start the Backend

From the project root directory, run:

```bash
uvicorn backend.main:app --reload
```

Backend will be available at:

`http://localhost:8000`

### 5. API Documentation

FastAPI automatically generates interactive API documentation.

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

### 6. Frontend Setup

Open another terminal:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Configure the frontend environment:

Copy `frontend/.env.example` to `frontend/.env`.

Set the API URL if required:

```env
REACT_APP_API_URL=http://localhost:8000
```

Start the frontend:

```bash
npm start
```

## 🧪 Testing

### Backend Tests

From the project root:

```bash
pytest backend/test_models.py
```

### Frontend Build

```bash
npm run build --prefix frontend
```

## 🔐 Security

- JWT-based authentication.
- Environment variables for sensitive configuration.
- Database connection configuration kept outside source code.
- Separate inventory allocation for registered users.


## 🎯 Project Objective

Stockroom aims to provide a simple and structured way to manage inventory using a modern full-stack architecture.

The project demonstrates practical implementation of backend API development, database integration, authentication and frontend-backend communication.

## 👨‍💻 Author

**Dheeraj Malviya**

- GitHub: [@DheerajDev-leper](https://github.com/DheerajDev-leper)
- LinkedIn: [Connect with me](https://www.linkedin.com/in/dheeraj-malviya-coder25/)

---

⭐ If you find this project interesting, consider giving the repository a star!