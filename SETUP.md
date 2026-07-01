# Enterprise Student Portal - Setup Guide

## Prerequisites

- Node.js v18+ (v20 recommended)
- MySQL 8.0+ (or Docker for containerized setup)
- npm or yarn

## Quick Start (Local Development)

### 1. Clone & Install Dependencies

```bash
# Install server dependencies
cd server
npm install

# Install client dependencies
cd ../client
npm install
```

### 2. Database Setup

**Option A: Using Docker (recommended)**
```bash
docker compose -f docker/docker-compose.yml up mysql -d
```

**Option B: Manual MySQL Setup**
1. Install MySQL 8.0 locally
2. Create database:
```bash
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS school_portal"
```
3. Run schema:
```bash
mysql -u root -p school_portal < server/src/database/schema.sql
```
4. Run seed:
```bash
mysql -u root -p school_portal < server/src/database/seed.sql
```

### 3. Configure Environment

```bash
cp server/.env.example server/.env
# Edit server/.env with your MySQL credentials
```

### 4. Start Development Servers

```bash
# Terminal 1: Start Backend (port 5000)
cd server
npm run dev

# Terminal 2: Start Frontend (port 5173)
cd client
npm run dev
```

Visit **http://localhost:5173**

## Docker Deployment (Full Stack)

```bash
docker compose -f docker/docker-compose.yml up -d
```

This starts:
- MySQL 8.0 on port 3306
- Node.js API on port 5000
- React SPA on port 5173 (served via nginx)

## Default Login Credentials

| Role | Email | Password |
|------|-------|----------|
| Super Admin | admin@schoolportal.edu | password123 |
| Admin | registrar@schoolportal.edu | password123 |
| Lecturer | dr.oyeka@schoolportal.edu | password123 |
| Student | student.001@schoolportal.edu | password123 |

## Project Structure

```
school-portal/
├── client/                    # React 18 + TypeScript + Tailwind
│   ├── src/
│   │   ├── components/ui/    # 12 shared UI components
│   │   ├── pages/
│   │   │   ├── auth/        # Login, Register, ForgotPassword
│   │   │   ├── admin/       # Dashboard, Users, Students, Courses, Sessions
│   │   │   ├── student/     # Dashboard, Courses, Results, Timetable, Payments
│   │   │   └── lecturer/    # Dashboard, Courses, Attendance, Results
│   │   ├── layouts/         # AuthLayout, MainLayout (sidebar + navbar)
│   │   ├── store/           # Redux Toolkit (auth slice)
│   │   ├── services/        # Axios API client with JWT refresh
│   │   ├── hooks/           # useAuth custom hook
│   │   └── types/           # TypeScript interfaces
│   └── ...
├── server/                    # Node.js + Express + MySQL
│   ├── src/
│   │   ├── config/          # Database pool, env, logger
│   │   ├── middleware/      # Auth, RBAC, validation, audit, upload
│   │   ├── modules/         # 9 feature modules (auth, user, student, etc.)
│   │   ├── database/        # MySQL schema, seed data, migration script
│   │   └── utils/           # Helpers (matric no, receipt no, GPA calc)
│   └── ...
├── docker/                    # Docker compose
├── Dockerfile.server
├── Dockerfile.client
└── nginx.conf
```

## Architecture

### Backend (API)
- **Pattern**: Service Layer + Controller + Routes
- **Auth**: JWT access tokens (15min) + refresh tokens (7 days)
- **RBAC**: 5 roles (super_admin, admin, lecturer, student, parent)
- **Database**: MySQL with 25+ tables, full-text indexes, foreign keys
- **Security**: Helmet, CORS, rate limiting, bcrypt(12), audit logging

### Frontend (SPA)
- **Stack**: React 18, TypeScript, Tailwind CSS, Redux Toolkit
- **State**: Redux for auth, component-level for data
- **Routing**: React Router v6, protected routes by role
- **UI**: 12 reusable components, dark mode, responsive design

## API Endpoints

### Auth
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `POST /api/auth/refresh` - Refresh access token
- `POST /api/auth/logout` - Logout
- `POST /api/auth/forgot-password` - Request password reset
- `POST /api/auth/reset-password/:token` - Reset password
- `GET /api/auth/profile` - Get user profile
- `PATCH /api/auth/profile` - Update profile
- `POST /api/auth/change-password` - Change password

### Academic
- `GET/POST /api/academic/sessions` - Session management
- `GET/POST /api/academic/semesters` - Semester management
- `GET/POST /api/academic/departments` - Department management
- `GET/POST /api/academic/programmes` - Programme management
- `GET/POST /api/academic/courses` - Course management
- `GET/POST /api/academic/enrollments` - Enrollment management
- `GET/POST /api/academic/timetable` - Timetable management
- `GET/POST /api/academic/courses/:id/materials` - Course materials

### Results
- `GET/POST /api/results` - Result listing & management
- `POST /api/results/scores` - Enter scores
- `POST /api/results/submit` - Submit for approval
- `POST /api/results/:id/approve` - Approve/reject result
- `GET /api/results/transcript/:studentId` - Generate transcript

### Payments
- `GET/POST /api/payments/fee-types` - Fee type management
- `GET/POST /api/payments/invoices` - Invoice management
- `POST /api/payments/pay` - Process payment
- `GET /api/payments/payments` - Payment history
- `GET /api/payments/my-fees` - Student fee summary

## Testing

```bash
# Backend tests
cd server
npm test

# Frontend build check
cd client
npm run build
```
