# Setup and run the app

## 1. Install prerequisites (if needed)

- **Python 3.10+**  
  https://www.python.org/downloads/  
  - During install, check **“Add Python to PATH”**.
- **Node.js 18+**  
  https://nodejs.org/  
  - Use the LTS installer (npm is included).

## 2. Run the backend

Open a terminal in the project folder and run:

```bat
cd backend
setup_and_run.bat
```

Or manually (use `py -3` if `python` is not on PATH):

```bat
cd backend
py -3 -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8080
```

Leave this window open. Backend will be at **http://localhost:8080** (docs: http://localhost:8080/docs).

## 3. Run the frontend

Open a **second** terminal and run:

```bat
cd frontend
setup_and_run.bat
```

Or manually:

```bat
cd frontend
npm install
npm run dev
```

Leave this window open. Frontend will be at **http://localhost:5173**.

## 4. Use the app

- Open **http://localhost:5173** in your browser.
- **Admin login:** `admin@example.com` / `admin123`
- Or use **Customer login** / **Sign up** for the customer flow.
