# How to Run the Licence Management System

This implementation uses a **Python (FastAPI)** backend and **React (Vite)** frontend, matching the OpenAPI spec and README requirements.

## Prerequisites

- Python 3.10+
- Node.js 18+

## Backend (Python)

```bash
cd backend
python -m venv venv
venv\Scripts\activate   # Windows
# source venv/bin/activate  # macOS/Linux
pip install -r requirements.txt
uvicorn main:app --reload --port 8080
```

- API base: http://localhost:8080  
- Interactive docs: http://localhost:8080/docs  
- Default admin: **admin@example.com** / **admin123** (created on first run)

Database is SQLite: `./licence.db` (created in the `backend` directory).

## Frontend (React)

```bash
cd frontend
npm install
npm run dev
```

- App: http://localhost:5173  
- API requests are proxied to http://localhost:8080 (see `vite.config.js`).

## Quick Test

1. Open http://localhost:5173  
2. **Admin**: sign in with **admin@example.com** / **admin123** → Dashboard, Customers, Packs, Subscriptions  
3. **Customer**: use “Customer login” or “Sign up” → request subscription (admin must approve/activate under Subscriptions)

## SDK (API key)

- **Login**: `POST http://localhost:8080/sdk/auth/login` with `{"email":"customer@example.com","password":"..."}`  
- Response includes `api_key`. Use header `X-API-Key: <api_key>` for:
  - `GET /sdk/v1/subscription`
  - `POST /sdk/v1/subscription` (body: `{"pack_sku":"premium-plan"}`)
  - `DELETE /sdk/v1/subscription`
  - `GET /sdk/v1/subscription-history`
