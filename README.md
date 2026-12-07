# Appointment Booking System

A full-stack Appointment Booking System built with React (Vite), Node.js, Express.js, MongoDB, and CSS.

## Tech Stack

- **Frontend:** React.js, Vite, CSS
- **Backend:** Node.js, Express.js
- **Database:** MongoDB (Mongoose)

## Project Structure

```
appointment-booking-system/
├── .gitignore
├── README.md
├── backend/
│   ├── .env.example
│   ├── package.json
│   └── src/
│       ├── app.js
│       ├── server.js
│       ├── config/
│       │   └── db.js
│       ├── controllers/
│       │   └── healthController.js
│       ├── middleware/
│       │   └── errorHandler.js
│       ├── models/
│       └── routes/
│           └── healthRoutes.js
└── frontend/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── main.jsx
        ├── components/
        ├── pages/
        ├── services/
        │   └── api.js
        └── styles/
            ├── App.css
            └── index.css
```

## Getting Started

### Prerequisites

- Node.js (v18+ recommended)
- npm
- MongoDB (local instance or MongoDB Atlas URI)

### 1. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
npm run dev
```

The backend server runs on `http://localhost:5000` by default.

- **Health Check:** `GET http://localhost:5000/api/health`

### 2. Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

The frontend development server runs on `http://localhost:5173` by default.
