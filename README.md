# PERN Tutorial App

This project is a full-stack task manager built with React, Express, and PostgreSQL.

## Run locally

From the project root:

```bash
npm install
npm run dev
```

This starts:
- the React frontend on http://localhost:5173 or the next available Vite port
- the Express API on http://localhost:5000

## Database setup

If you want PostgreSQL persistence, make sure PostgreSQL is running and set DATABASE_URL in .env to a valid connection string.

Example:

```env
DATABASE_URL=postgres://postgres:postgres@localhost:5432/pern_tutorial
PORT=5000
```

If PostgreSQL is not available, the app will continue to run with an in-memory fallback so the project still works locally from this same folder.
