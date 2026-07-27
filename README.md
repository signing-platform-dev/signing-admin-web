# Signing Admin Portal

A modern, enterprise-grade web application for managing digital form signing workflows — including form design, submission tracking, signing jobs, device management, user administration, and a full audit trail.

---

## Features

- **Dashboard** — at-a-glance stats and charts for forms, submissions, and signing job statuses
- **Form Builder** — visual drag-and-drop designer supporting text, number, date, multiline, select, and signature fields, with full version control (create, edit, archive, restore)
- **Submissions** — browse and inspect form submissions; download generated PDFs
- **Signing Jobs** — create and track document signing jobs through their full lifecycle (`Pending → InProgress → Completed / Failed`)
- **Device Management** — register, activate, and deactivate field devices
- **User Management** — create admin users, assign roles, reset passwords, and toggle active status
- **Audit Trail** — immutable log of all actor actions across the portal
- **System Settings** — configure company profile, ERP callback URL, certificate mode, signing policy, and device heartbeat
- **Role-based access control** — permissions enforced per route and per UI element
- **Dark mode** — persisted theme preference
- **Responsive layout** — collapsible sidebar navigation for mobile

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | React 19 |
| Language | TypeScript 6 |
| Build tool | Vite 8 |
| Routing | React Router 7 |
| Styling | Tailwind CSS v4 |
| Data tables | TanStack Table v8 |
| Charts | Recharts |
| Icons | Lucide React |

---

## Roles & Permissions

| Permission | Admin | Reviewer | Auditor | FieldOfficer |
|---|:---:|:---:|:---:|:---:|
| Dashboard | ✅ | ✅ | ✅ | ❌ |
| Forms (view) | ✅ | ✅ | ✅ | ❌ |
| Forms (manage) | ✅ | ❌ | ❌ | ❌ |
| Submissions | ✅ | ✅ | ✅ | ❌ |
| Signing Jobs | ✅ | ✅ | ✅ | ❌ |
| Devices (view) | ✅ | ✅ | ✅ | ❌ |
| Devices (manage) | ✅ | ❌ | ❌ | ❌ |
| Users | ✅ | ❌ | ❌ | ❌ |
| Audit Trail | ✅ | ❌ | ✅ | ❌ |
| Settings | ✅ | ❌ | ❌ | ❌ |

> **Note:** `FieldOfficer` accounts cannot log in to the admin portal at all. They are reserved for mobile/device-side access.

---

## Getting Started

### Prerequisites

- Node.js 18+
- A running instance of the Signing backend API

### Installation

```bash
git clone https://github.com/matetcho-steven/signing-admin-portal.git
cd signing-admin-portal
npm install
```

### Environment Variables

Create a `.env` file in the project root:

```env
VITE_API_BASE_URL=http://localhost:5000
```

Replace the URL with the address of your backend API.

### Running in Development

```bash
npm run dev
```

The app will be available at `http://localhost:5173`.

### Building for Production

```bash
npm run build
```

Output is written to the `dist/` folder. Preview the production build with:

```bash
npm run preview
```

### Linting

```bash
npm run lint
```

---

## Project Structure

```
src/
├── api/
│   └── apiClient.ts          # All API calls (auth, forms, submissions, jobs, etc.)
├── auth/
│   ├── AuthContext.tsx        # Auth provider, login/logout, token storage
│   ├── RequireAuth.tsx        # Route guard — redirects to /login if unauthenticated
│   ├── RequirePermission.tsx  # Route guard — blocks access by permission
│   ├── authTypes.ts           # UserRole and Permission types
│   └── permissions.ts        # Role → permission mapping
├── components/
│   ├── dashboard/
│   │   └── DashboardCharts.tsx
│   ├── forms/
│   │   └── FormDesigner.tsx   # Visual field builder
│   └── ui/
│       ├── PageHeader.tsx
│       └── PaginationControls.tsx
├── layouts/
│   └── AdminLayout.tsx        # Sidebar, topbar, dark mode, responsive nav
├── pages/
│   ├── LoginPage.tsx
│   ├── DashboardPage.tsx
│   ├── FormsPage.tsx
│   ├── CreateFormPage.tsx
│   ├── EditFormPage.tsx
│   ├── FormDetailsPage.tsx
│   ├── FormVersionDetailsPage.tsx
│   ├── CreateFormVersionPage.tsx
│   ├── SubmissionsPage.tsx
│   ├── SubmissionDetailsPage.tsx
│   ├── SigningJobsPage.tsx
│   ├── SigningJobDetailsPage.tsx
│   ├── CreateSigningJobPage.tsx
│   ├── DevicesPage.tsx
│   ├── UsersPage.tsx
│   ├── AuditTrailPage.tsx
│   └── SystemSettingsPage.tsx
├── types/
│   └── adminTypes.ts          # Shared TypeScript types for all domain models
└── utils/
    ├── exportCsv.ts           # CSV export helper
    └── formDisplay.ts         # Date formatting, status badges, answer rendering
```

---

## API Integration

The portal communicates with a REST backend via the `VITE_API_BASE_URL` base URL. All authenticated requests include a `Bearer` token and additional headers (`X-Admin-Username`, `X-Admin-Role`) read from `localStorage`.

Key endpoints consumed:

| Area | Endpoints |
|---|---|
| Auth | `POST /api/auth/login` |
| Forms | `GET/POST /api/forms`, `PUT/PATCH /api/forms/:id` |
| Form versions | `GET/POST /api/forms/:id/versions` |
| Submissions | `GET /api/form-submissions`, `GET /api/form-submissions/:id/pdf` |
| Signing Jobs | `GET/POST /api/signing-jobs`, `PATCH /api/signing-jobs/:id/status` |
| Devices | `GET/POST /api/devices`, `PATCH /api/devices/:id/activate|deactivate` |
| Users | `GET/POST /api/admin-users`, `PATCH /api/admin-users/:id/reset-password` |
| Audit Logs | `GET /api/audit-logs` |
| Dashboard | `GET /api/admin-dashboard/summary` |
| Settings | `GET/PUT /api/system-settings` |

---

## Authentication Flow

1. User submits credentials on `/login`
2. Portal calls `POST /api/auth/login` and receives `{ username, displayName, role, token }`
3. Session is persisted to `localStorage` under the key `signing-admin-user`
4. On every subsequent request, the token is injected as `Authorization: Bearer <token>`
5. On logout, the stored session is cleared and the user is redirected to `/login`

---

## License

This project is private. All rights reserved.
