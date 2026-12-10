# Employee Management System (EMS)

A full-stack Employee Management System with JWT authentication, three-tier role-based access control (RBAC), employee management, and organizational hierarchy with circular-reporting prevention.

**Live demo:** https://employee-management-system-client-six.vercel.app/

**API health check:** https://ems-api-mt3j.onrender.com/api/health

> The API runs on a free tier and sleeps when idle, so the first request after a pause can take up to a minute.

---

## Screenshots

|               Login                |                 Dashboard                  |
| :--------------------------------: | :----------------------------------------: |
| ![Login](screenshots/01-login.png) | ![Dashboard](screenshots/02-dashboard.png) |

|                  Employee list                  |                     Add employee                      |
| :---------------------------------------------: | :---------------------------------------------------: |
| ![Employees](screenshots/03-employees-list.png) | ![Add employee](screenshots/04-add-employee-form.png) |

|                 Organization tree                 |                 RBAC restriction                  |
| :-----------------------------------------------: | :-----------------------------------------------: |
| ![Org tree](screenshots/05-organization-tree.png) | ![RBAC](screenshots/06-rbac-role-restriction.png) |

|                      Circular reporting prevention                       |
| :----------------------------------------------------------------------: |
| ![Circular reporting error](screenshots/07-circular-reporting-error.png) |

---

## Tech Stack

| Layer      | Technology                                                                   |
| ---------- | ---------------------------------------------------------------------------- |
| Frontend   | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS, Axios, Recharts |
| Backend    | Node.js, Express.js, TypeScript                                              |
| Database   | MongoDB with Mongoose ODM                                                    |
| Auth       | JWT stored in an httpOnly cookie, bcrypt password hashing                    |
| Security   | Helmet security headers, login rate limiting, input whitelisting             |
| Validation | express-validator (server), HTML5 + controlled inputs (client)               |
| Hosting    | Vercel (client), Render (API), MongoDB Atlas (database)                      |

---

## Features

### Authentication

Users sign in with their work email and password. The API manages the login session with httpOnly cookies, and users can change their password from their profile. There is no public sign-up: an administrator or HR Manager creates accounts.

### Role-Based Access Control

The app has three roles: **Super Admin**, **HR Manager**, and **Employee**. Super Admins manage all employee records and roles; HR Managers manage employee records but not Super Admin accounts; Employees can view their own record and update limited profile details. The API checks permissions for every protected action, not just in the interface.

### Employee Management and Hierarchy

Authorized users can create, view, edit, search, filter, and sort employee records. Each record includes work and contact details, status, role, and an optional reporting manager. The organization view displays the reporting structure, prevents circular manager assignments, and reassigns direct reports when a manager is removed.

### Dashboard and Analytics

The dashboard summarizes total, active, and inactive employees, department counts, and headcount by department.

---

## Architecture

```
Browser
   │
   ▼
Next.js frontend on Vercel ── forwards /api requests ──► Express API on Render
                                                           │
                                                           ├─ Authenticate user
                                                           ├─ Check role permissions
                                                           ├─ Apply employee and hierarchy rules
                                                           ▼
                                                    MongoDB Atlas
```

- The frontend sends requests through Vercel to the API; the API reads and updates employee data in MongoDB.
- For protected requests, the API identifies the signed-in user and checks their role before carrying out an action.
- The API provides employee records, the reporting tree, and dashboard summaries to the frontend.
- Login sessions use httpOnly cookies, which the browser sends with API requests.

---

## API Overview

All routes are prefixed with `/api`. `/auth/login`, `/auth/refresh`, `/auth/logout`, and `/health` are public; other routes require authentication.

| Method | Endpoint                   | Access                                  | Description                                |
| ------ | -------------------------- | --------------------------------------- | ------------------------------------------ |
| GET    | `/health`                  | Public                                  | Health check                               |
| POST   | `/auth/login`              | Public                                  | Log in, sets access and refresh cookies    |
| POST   | `/auth/refresh`            | Public (refresh cookie)                 | Rotate the token pair                      |
| POST   | `/auth/logout`             | Public (refresh cookie optional)        | Revoke refresh token and clear cookies     |
| GET    | `/auth/me`                 | Authenticated                           | Current user                               |
| PATCH  | `/auth/change-password`    | Authenticated                           | Change your own password                   |
| GET    | `/employees`               | Authenticated (Employee sees self only) | List with search, filter, sort, pagination |
| POST   | `/employees`               | Super Admin, HR                         | Create employee                            |
| GET    | `/employees/:id`           | Authenticated (Employee: self only)     | Get one employee                           |
| PUT    | `/employees/:id`           | Authenticated (field-level rules)       | Update employee                            |
| DELETE | `/employees/:id`           | Super Admin                             | Soft-delete, reassigns direct reports      |
| GET    | `/employees/:id/reportees` | Authenticated                           | Direct reports of an employee              |
| PATCH  | `/employees/:id/manager`   | Super Admin, HR                         | Change reporting manager                   |
| GET    | `/dashboard/stats`         | Authenticated                           | Counts and department breakdown            |
| GET    | `/organization/tree`       | Authenticated                           | Nested reporting tree                      |

Full request and response examples are in [API_DOCUMENTATION.md](API_DOCUMENTATION.md).

---

## Project Structure

```
employee-management-system/
├── server/                     # Express + TypeScript API
│   └── src/
│       ├── config/             # MongoDB connection
│       ├── controllers/        # Auth and employee handlers
│       ├── middleware/         # protect, authorize, validators
│       ├── models/             # Employee schema, hooks
│       ├── routes/             # Express routers
│       ├── utils/              # JWT helpers, seed script
│       ├── app.ts              # Express app (Helmet, CORS, cookies, routes, error handling)
│       └── server.ts           # Entry point
├── client/                     # Next.js frontend
│   └── src/
│       ├── app/                # Pages: login, dashboard, employees, organization, profile
│       ├── components/         # Sidebar, StatCard, Badge, EmployeeFormModal, OrgTreeNode
│       ├── context/            # AuthContext
│       └── lib/                # Axios instance, shared types
├── screenshots/
├── API_DOCUMENTATION.md
└── README.md
```

---

## Getting Started

### Prerequisites

- Node.js 18 or newer
- A MongoDB database: a local install or a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster

### 1. Clone

```bash
git clone https://github.com/RockyDarshan/employee-management-system.git
cd employee-management-system
```

### 2. Backend

```bash
cd server
npm install
cp .env.example .env      # on Windows: copy .env.example .env
```

Fill in `server/.env` (never commit this file):

| Variable                  | Description                                       | Example                                           |
| ------------------------- | ------------------------------------------------- | ------------------------------------------------- |
| `PORT`                    | API port                                          | `5000`                                            |
| `NODE_ENV`                | `development` or `production`                     | `development`                                     |
| `MONGO_URI`               | MongoDB connection string, including the database | `mongodb+srv://user:pass@cluster.mongodb.net/ems` |
| `JWT_SECRET`              | Long random string used to sign tokens            | `openssl rand -hex 32`                            |
| `JWT_EXPIRES_IN`          | Token lifetime                                    | `1d`                                              |
| `JWT_COOKIE_EXPIRES_DAYS` | Cookie lifetime in days                           | `1`                                               |
| `JWT_REFRESH_SECRET`      | Separate long random string for refresh tokens    | `openssl rand -hex 32`                            |
| `JWT_REFRESH_EXPIRES_IN`  | Refresh token lifetime                            | `7d`                                              |
| `REFRESH_COOKIE_DAYS`     | Refresh cookie lifetime in days                   | `7`                                               |
| `CLIENT_URL`              | Frontend origin allowed by CORS                   | `http://localhost:3000`                           |
| `SEED_ADMIN_EMAIL`        | Email of the first Super Admin (used by the seed) | `admin@example.com`                               |
| `SEED_ADMIN_PASSWORD`     | Password of the first Super Admin, 8+ characters  | choose a strong one                               |

Create the first Super Admin and start the API:

```bash
npm run seed     # creates the Super Admin from SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD
npm run dev      # http://localhost:5000
```

The seed does nothing if a Super Admin already exists.

### 3. Frontend

```bash
cd ../client
npm install
```

Create `client/.env.local`:

| Variable              | Description  | Default                     |
| --------------------- | ------------ | --------------------------- |
| `NEXT_PUBLIC_API_URL` | API base URL | `http://localhost:5000/api` |

```bash
npm run dev      # http://localhost:3000
```

Log in with the seeded Super Admin, then create HR Manager and Employee accounts from the Employees page to see how each role's view changes.

---

## Deployment

| Part     | Platform             | Notes                                                                                          |
| -------- | -------------------- | ---------------------------------------------------------------------------------------------- |
| Database | MongoDB Atlas        | Allow network access from anywhere (`0.0.0.0/0`) so the host can connect                       |
| API      | Render (Web Service) | Root directory `server`, build `npm install --include=dev && npm run build`, start `npm start` |
| Client   | Vercel               | Root directory `client`                                                                        |

The client calls `/api/...` on its own domain and a Next.js rewrite forwards it to the API. The browser therefore only talks to one origin, which keeps the httpOnly cookie first-party and avoids cross-site cookie issues.

Vercel environment variables (both are read at build time, so redeploy after changing them):

| Variable              | Value                                                              |
| --------------------- | ------------------------------------------------------------------ |
| `NEXT_PUBLIC_API_URL` | `/api`                                                             |
| `BACKEND_URL`         | The Render service URL, for example `https://ems-api.onrender.com` |

Render environment variables: `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `JWT_COOKIE_EXPIRES_DAYS`, `JWT_REFRESH_SECRET`, `JWT_REFRESH_EXPIRES_IN`, `REFRESH_COOKIE_DAYS`, `NODE_ENV=production`, `CLIENT_URL` (the Vercel URL, without a trailing slash).

**Troubleshooting:** if login fails on the deployed site with a generic message, check that `NEXT_PUBLIC_API_URL` is `/api`, that `BACKEND_URL` is correct, and that the Render service is awake (open the health URL first).

---

## Demo Accounts

Create these accounts in the deployed app before sharing the demo. Sign in with the Super Admin account configured for your deployment, open **Employees**, and select **Add employee** to create each account with the role and credentials below. The accounts are not created automatically. Keep the Super Admin credentials private.

First, check that the [API health endpoint](https://ems-api-mt3j.onrender.com/api/health) responds with `{"status":"ok"}`. Then sign in to the [live app](https://employee-management-system-client-six.vercel.app/) with your Super Admin credentials.

| Role       | Email                   | Password      |
| ---------- | ----------------------- | ------------- |
| HR Manager | `hr.demo@ems.com`       | `DemoHr@123`  |
| Employee   | `employee.demo@ems.com` | `DemoEmp@123` |

These are demo-only credentials. Do not reuse them for real accounts, and update this table if the demo account passwords change.

---

## Limitations and Next Steps

- Automated tests can be expanded for role permissions, employee management, and reporting relationships.
- The free-tier API may sleep when idle, so the first request can take longer.

---

## Author

**Darshan** — [GitHub](https://github.com/RockyDarshan)
