<<<<<<< HEAD
# StudentSpace

A responsive student registration app built with React, Express, and SQLite.
The React client uses the API for all student data; SQLite is the persistent
source of truth.

## Requirements

- Node.js 22.12 or newer

## Install and run

From the project root:

```bash
npm install
npm --prefix src/server install
npm run dev:full
```

The React app runs at `http://localhost:5173`; the API runs at
`http://localhost:5000`. Vite forwards `/api` requests to the API. Student
records are stored in `src/server/data/students.sqlite`; the database is created
automatically on first start, and no external database server or credentials
are required.

You can also run each part in a separate terminal with `npm run dev` and
`npm run dev:server`. To store the database somewhere else, set `DATABASE_PATH`
before starting the API.

## API

- `GET /api/health` — API and MongoDB connection status
- `GET /api/students` — list students
- `GET /api/students/:id` — retrieve one student
- `POST /api/students` — register a student
- `PUT /api/students/:id` — update a student
- `DELETE /api/students/:id` — delete a student

Student records are validated by both the React form and the API. Roll numbers
are unique; records include name, roll number, email, phone, course, gender,
address, and status. The SQLite file is local and should be backed up if the
records matter.

## Checks

```bash
npm run lint
npm run build
```
=======
# studentmanagement
>>>>>>> ec0534084b75c72ca4c7d6969323159f9f67539e
