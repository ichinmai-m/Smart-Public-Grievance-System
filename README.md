# 🏛️ Smart Public Grievance System

A web-based civic grievance management platform that connects citizens, municipal workers, and administrators through a centralized system. It allows citizens to report public issues, workers to manage assigned complaints, and administrators to monitor and coordinate complaint resolution.

## ✨ Key Features

### 👤 Citizen Dashboard
- Register and log in securely.
- Submit civic complaints with descriptions, images, and location details.
- Pinpoint complaint locations using interactive maps.
- Track complaint status and progress.
- Vote on complaints and provide ratings after resolution.

### 🛠️ Worker Dashboard
- View assigned complaints.
- Update complaint statuses, including In Progress and Resolved.
- Upload photographs as proof of completed work.
- View feedback and ratings from citizens.

### 🛡️ Admin Dashboard
- View and manage submitted complaints.
- Assign complaints to workers.
- Monitor complaint categories, priorities, and statuses.
- View system analytics and workforce performance.
- Manage complaint records.

### 🌐 Additional Features
- Role-based authentication and protected routes.
- JWT-based authentication.
- Interactive maps using Leaflet.
- Image uploads for complaints and resolution evidence.
- SQLite database support with a MySQL connection option.
- Responsive dark-themed user interface.

## 🧰 Technology Stack

| Component | Technologies |
|---|---|
| Frontend | React 19, Vite |
| Styling | Tailwind CSS v4 |
| Icons | Lucide React |
| Maps | Leaflet, React-Leaflet |
| Backend | Python, Flask |
| Authentication | Flask-JWT-Extended |
| Database ORM | Flask-SQLAlchemy |
| Database | SQLite, MySQL support |
| Other Libraries | Flask-CORS, Werkzeug, PyMySQL, python-dotenv |

## 📁 Project Structure

```text
Smart-Public-Grievance/
│
├── backend/
│   ├── app.py
│   ├── db_setup.py
│   ├── migrate.py
│   ├── models.py
│   ├── requirements.txt
│   ├── instance/
│   └── uploads/
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── App.jsx
│   │   ├── AuthContext.jsx
│   │   ├── authContext.js
│   │   └── useAuth.js
│   ├── package.json
│   ├── package-lock.json
│   └── vite.config.js
│
├── .gitignore
└── README.md
```

## ⚙️ Installation and Setup

### 📋 Prerequisites

Install the following before running the application:

- Python 3
- Node.js and npm
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git
cd YOUR-REPOSITORY
```

Replace the repository URL with your GitHub repository URL.

### 2. Backend Setup

Navigate to the backend directory:

```bash
cd backend
```

Create a Python virtual environment:

```bash
python -m venv venv
```

Activate it on Windows:

```powershell
.\venv\Scripts\Activate.ps1
```

Install the dependencies:

```bash
pip install -r requirements.txt
```

### 3. 🔐 Configure Environment Variables

Create a file named `.env` inside the `backend` directory.

Add the following configuration:

```env
JWT_SECRET_KEY=replace-with-your-own-secret-key
```

Replace the placeholder with a strong, randomly generated secret.

**Important:** Never upload your actual `.env` file or secret key to GitHub.

### 4. 🗄️ Initialize the Database

With the backend virtual environment activated, run:

```bash
python db_setup.py
```

This initializes the database and creates the default demonstration accounts. The application supports SQLite fallback when a local MySQL connection is unavailable.

### 5. Start the Backend Server

```bash
python app.py
```

The Flask backend runs at:

```text
http://127.0.0.1:5000
```

Keep this terminal running.

### 6. Frontend Setup

Open a **separate terminal** and navigate to the frontend directory from the project root:

```bash
cd frontend
```

Install the frontend dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open the local URL displayed in the terminal, usually:

```text
http://localhost:5173
```

Keep both the backend and frontend servers running while using the application.

## 🧪 Demonstration Accounts

The following demonstration accounts are created by the database setup script:

| Role | Email | Password |
|---|---|---|
| Administrator | admin@test.com | password |
| Worker | worker1@test.com | password |
| Citizen | user1@test.com | password |

**Note:** These are demonstration credentials intended for local testing. Change or replace them before any public deployment.

## ✅ Development Checks

Run the following commands from the frontend directory.

Check code quality:

```bash
npm run lint
```

Create a production build:

```bash
npm run build
```

## 🔒 Security and Configuration Notes

- Authentication uses JSON Web Tokens (JWT).
- The JWT secret is loaded from a local environment file.
- Environment files, virtual environments, local databases, and uploaded test files should not be committed to the public repository.
- Demonstration credentials are not intended for production use.
- The application is intended for development and demonstration purposes and requires additional security hardening before public deployment.

## 🎯 Project Purpose

The Smart Public Grievance System aims to simplify civic issue reporting and improve coordination between citizens, municipal workers, and administrators through a centralized digital platform.

---

**Developed as a web application using React and Flask.**
