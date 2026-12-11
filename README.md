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

## Authentication and roles

- Register customers through `POST /api/auth/register`; sign in through `POST /api/auth/login`.
- Passwords are stored as salted scrypt hashes. The API returns a short-lived bearer token; keep `JWT_SECRET` private and use a long random value.
- Customer appointment endpoints require `Authorization: Bearer <token>` and only return appointments owned by the signed-in account.
- Public availability returns time-slot availability only; it does not return customer information.
- New accounts always receive the `customer` role. Public registration cannot choose an administrator role.
- To provision an administrator, use a trusted database administration process to set the account's `role` field to `admin`. Do not expose role changes through public APIs.
- Admin endpoints require both a valid bearer token and the database-backed `admin` role:
  - `GET /api/admin/appointments` (optional `?status=Pending`)
  - `PATCH /api/admin/appointments/:id/status` with a JSON body such as `{"status":"Completed"}`.

## Tests

Run backend tests with `cd backend && npm test`. Run frontend tests and a production build with `cd frontend && npm test && npm run build`. Pull requests and pushes to `main` also run these checks through GitHub Actions.
