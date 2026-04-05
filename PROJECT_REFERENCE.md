# College ERP System — Project Reference

## Status: ✅ Working (Login + Backend Connected)

---

## Tech Stack
- Frontend: React.js (CRA) + Plain CSS, react-router-dom v6, axios, react-toastify
- Backend: Node.js + Express.js (MVC)
- Database: MongoDB (Mongoose v7) on 127.0.0.1:27017
- Auth: JWT (jsonwebtoken + bcryptjs)

---

## How to Run

### Prerequisites
- MongoDB service must be RUNNING (not just Compass)
  - Win+R → services.msc → find MongoDB → Start
  - OR: `net start MongoDB` (as Administrator)

### Backend
```bash
cd backend
npm run dev
# Runs on http://localhost:5000
```

### Frontend
```bash
cd collegesoftware   (root)
npm start
# Runs on http://localhost:3000
```

### Seed SuperAdmin (first time only)
```bash
cd backend
node seed.js
# Creates: superadmin@erp.com / Admin@123
```

---

## Environment Files

### backend/.env
```
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/college_erp
JWT_SECRET=your_super_secret_jwt_key_change_in_production
JWT_EXPIRE=7d
NODE_ENV=development
```

### .env (frontend root)
```
REACT_APP_API_URL=http://localhost:5000/api
```

> NOTE: api.js has hardcoded fallback: `|| 'http://localhost:5000/api'`
> CRA requires full restart (npm start) after any .env change

---

## Roles & Login Credentials

| Role         | Email                    | Password   | Created By        |
|--------------|--------------------------|------------|-------------------|
| superadmin   | superadmin@erp.com       | Admin@123  | seed.js           |
| admin        | (create via POST /api/auth/users) | -  | superadmin/admin  |
| clerk        | (create via POST /api/auth/users) | -  | superadmin/admin  |
| collegeadmin | (auto-created when adding college) | - | admin             |

### Create User API (POST /api/auth/users)
```json
Headers: Authorization: Bearer <token>
Body: {
  "name": "Admin User",
  "email": "admin@erp.com",
  "password": "Admin@123",
  "role": "admin"
}
```

---

## Folder Structure

```
collegesoftware/
├── backend/
│   ├── config/
│   │   └── db.js                    ← MongoDB connection
│   ├── controllers/
│   │   ├── auth.controller.js       ← login, getMe, createUser, updatePassword
│   │   ├── class.controller.js      ← CRUD + addSection
│   │   ├── college.controller.js    ← CRUD + auto-create collegeadmin user
│   │   ├── department.controller.js ← CRUD
│   │   ├── employee.controller.js   ← CRUD + search + pagination
│   │   ├── fee.controller.js        ← CRUD fee structures
│   │   ├── payment.controller.js    ← collect, relaxation, defaulters, PDF receipt, summary report
│   │   ├── session.controller.js    ← CRUD + activateSession (auto-promotes students)
│   │   ├── student.controller.js    ← CRUD + Excel import/export + search + pagination
│   │   └── transport.controller.js  ← routes, buses, allocations (capacity check)
│   ├── middleware/
│   │   ├── auth.middleware.js       ← protect (JWT verify) + authorize (RBAC)
│   │   └── validate.middleware.js   ← express-validator error handler
│   ├── models/
│   │   ├── User.model.js            ← roles: superadmin/admin/clerk/collegeadmin
│   │   ├── College.model.js
│   │   ├── Session.model.js         ← isActive flag
│   │   ├── Class.model.js           ← sections[], order (for promotion)
│   │   ├── Department.model.js      ← teaching/non-teaching
│   │   ├── Employee.model.js
│   │   ├── Student.model.js         ← hasBacklog, backlogSubjects[]
│   │   ├── Transport.model.js       ← Route, Bus, TransportAllocation (3 models in 1 file)
│   │   ├── FeeStructure.model.js    ← items[], plan: monthly/quarterly/yearly
│   │   └── Payment.model.js         ← status: paid/partial/pending, receiptNo
│   ├── routes/
│   │   ├── auth.routes.js           ← POST /login, GET /me, POST /users, PUT /password
│   │   ├── college.routes.js        ← superadmin+admin only
│   │   ├── session.routes.js        ← PUT /:id/activate triggers student promotion
│   │   ├── class.routes.js          ← POST /:id/sections to add section
│   │   ├── department.routes.js
│   │   ├── employee.routes.js
│   │   ├── student.routes.js        ← POST /import (multer), GET /export (xlsx)
│   │   ├── transport.routes.js      ← /routes, /buses, /allocations
│   │   ├── fee.routes.js
│   │   └── payment.routes.js        ← GET /defaulters, GET /report/summary, GET /:id/receipt (PDF)
│   ├── utils/
│   │   ├── token.util.js            ← generateToken, sendToken
│   │   └── paginate.util.js         ← paginate(query, page, limit), paginateMeta
│   ├── seed.js                      ← creates superadmin user
│   └── server.js                    ← Express app, all routes mounted
│
├── src/
│   ├── context/
│   │   └── AuthContext.js           ← user state, login(), logout()
│   ├── utils/
│   │   └── api.js                   ← axios instance, JWT interceptor, 401 redirect
│   ├── components/
│   │   ├── common/
│   │   │   └── ProtectedRoute.js    ← role-based route guard
│   │   └── layout/
│   │       ├── Layout.js            ← Sidebar + main content wrapper
│   │       ├── Layout.css
│   │       ├── Sidebar.js           ← role-aware nav menu
│   │       └── Sidebar.css
│   ├── pages/
│   │   ├── auth/
│   │   │   ├── Login.js             ← single login, redirects by role
│   │   │   └── Login.css
│   │   ├── admin/
│   │   │   ├── Dashboard.js         ← stats: students, employees, defaulters
│   │   │   ├── Colleges.js          ← CRUD + auto-create collegeadmin
│   │   │   └── Students.js          ← CRUD + search/filter + Excel export
│   │   ├── clerk/
│   │   │   ├── Dashboard.js         ← fee summary stats
│   │   │   ├── Payments.js          ← collect payment + PDF receipt download
│   │   │   ├── Defaulters.js        ← list pending/partial payments
│   │   │   └── Reports.js           ← collected/pending/transport totals
│   │   ├── superadmin/
│   │   │   └── Dashboard.js         ← all colleges table + defaulter count
│   │   └── collegeadmin/
│   │       └── Dashboard.js         ← students + employees count
│   ├── styles/
│   │   └── dashboard.css            ← shared CSS: cards, tables, modals, badges, pagination
│   └── App.js                       ← all routes wired with ProtectedRoute + Layout
```

---

## API Endpoints Reference

### Auth
| Method | Endpoint              | Access              |
|--------|-----------------------|---------------------|
| POST   | /api/auth/login       | Public              |
| GET    | /api/auth/me          | All logged in       |
| POST   | /api/auth/users       | superadmin, admin   |
| PUT    | /api/auth/password    | All logged in       |

### Colleges
| Method | Endpoint              | Access              |
|--------|-----------------------|---------------------|
| GET    | /api/colleges         | superadmin, admin   |
| POST   | /api/colleges         | superadmin, admin   |
| PUT    | /api/colleges/:id     | superadmin, admin   |
| DELETE | /api/colleges/:id     | superadmin only     |

### Sessions
| Method | Endpoint                    | Access                        |
|--------|-----------------------------|-------------------------------|
| GET    | /api/sessions               | superadmin, admin, collegeadmin |
| POST   | /api/sessions               | admin, collegeadmin           |
| PUT    | /api/sessions/:id/activate  | admin, collegeadmin (promotes students) |

### Classes
| Method | Endpoint                  | Access              |
|--------|---------------------------|---------------------|
| GET    | /api/classes              | admin, collegeadmin |
| POST   | /api/classes              | admin, collegeadmin |
| PUT    | /api/classes/:id          | admin, collegeadmin |
| DELETE | /api/classes/:id          | admin, collegeadmin |
| POST   | /api/classes/:id/sections | admin, collegeadmin |

### Students
| Method | Endpoint               | Access                          |
|--------|------------------------|---------------------------------|
| GET    | /api/students          | all roles                       |
| GET    | /api/students/export   | admin, collegeadmin, superadmin |
| GET    | /api/students/:id      | admin, collegeadmin, clerk      |
| POST   | /api/students          | admin, collegeadmin             |
| POST   | /api/students/import   | admin, collegeadmin (xlsx file) |
| PUT    | /api/students/:id      | admin, collegeadmin             |
| DELETE | /api/students/:id      | admin, collegeadmin             |

### Transport
| Method | Endpoint                       | Access              |
|--------|--------------------------------|---------------------|
| GET    | /api/transport/routes          | admin, collegeadmin |
| POST   | /api/transport/routes          | admin, collegeadmin |
| GET    | /api/transport/buses           | admin, collegeadmin |
| POST   | /api/transport/buses           | admin, collegeadmin |
| GET    | /api/transport/allocations     | admin, collegeadmin, clerk |
| POST   | /api/transport/allocations     | admin, collegeadmin (capacity enforced) |
| DELETE | /api/transport/allocations/:id | admin, collegeadmin |

### Fees
| Method | Endpoint          | Access              |
|--------|-------------------|---------------------|
| GET    | /api/fees         | admin, collegeadmin |
| POST   | /api/fees         | admin, collegeadmin |
| PUT    | /api/fees/:id     | admin, collegeadmin |
| DELETE | /api/fees/:id     | admin, collegeadmin |

### Payments
| Method | Endpoint                       | Access                     |
|--------|--------------------------------|----------------------------|
| GET    | /api/payments                  | all roles                  |
| GET    | /api/payments/defaulters       | all roles                  |
| GET    | /api/payments/report/summary   | all roles                  |
| GET    | /api/payments/:id/receipt      | admin, collegeadmin, clerk (PDF) |
| POST   | /api/payments                  | clerk, admin, collegeadmin |
| PUT    | /api/payments/:id/relaxation   | clerk, admin, collegeadmin |

---

## Transport Fee Auto-Calculation Logic
- Each stop on a route has a `fare` field (₹)
- When admin allocates student to bus + stop → Payment record auto-created with feeType:'transport', amountDue=stop.fare, status:'pending'
- If stop has no fare (0) → no payment created, yellow warning shown
- Clerk sees transport fee in Payments list and can collect it
- Summary report counts transport fees by amountDue (not amountPaid) so pending fees show correctly

## Key Architecture Notes
- Admin role has NO college field → all controllers must use `const college = req.user.college || req.query.college` and only apply filter if college exists
- sparse:true required on any unique field that can be empty (admissionNo, employeeId)
- PDF receipt download uses ?token= query param because browser window.open cannot send Authorization headers
- MongoDB aggregate $match needs proper ObjectId casting, not plain strings

### Student Promotion (Session Activation)
- PUT /api/sessions/:id/activate
- Deactivates current active session for college
- Finds all active students → moves to next class (by order field)
- Keeps hasBacklog + backlogSubjects[] tags intact

### Transport Capacity
- POST /api/transport/allocations
- Counts existing allocations for that bus+session
- Returns 400 error if count >= bus.capacity

### Fee Defaulters
- Any Payment with status: 'pending' or 'partial'
- Relaxation: PUT /api/payments/:id/relaxation adds discount, recalculates balance
- If balance becomes 0 after relaxation → status auto-set to 'paid'

### PDF Receipt
- GET /api/payments/:id/receipt
- Generated server-side using pdfkit
- Streams directly as application/pdf download

### Excel Import (Students)
- POST /api/students/import (multipart/form-data, field: 'file')
- Uses multer memoryStorage + xlsx library
- Requires college and session in request body

---

## Known Issues Fixed
1. `connect ECONNREFUSED ::1:27017` → Changed MONGO_URI to use 127.0.0.1 instead of localhost
2. Login 404 → api.js had no fallback baseURL, added `|| 'http://localhost:5000/api'`
3. mongoose v9 incompatible with Node 18 → downgraded to mongoose@7
4. react-router-dom v7 incompatible with Node 18 → downgraded to v6
5. Sessions not saving → getSessions filtered by req.user.college but admin has no college field. Fixed to allow admin to see all sessions
6. Classes not displaying → same college filter bug as sessions. Fixed getClasses
7. Student POST 500 → admissionNo unique:true without sparse:true caused duplicate key on empty values. Fixed with sparse:true + delete empty admissionNo before save
8. Employee POST 500 → employeeId unique:true without sparse:true. Fixed same way. college was required but admin has none
9. Transport POST 500 → college required:true on Route/Bus/Allocation models. Removed required, made optional
10. Payment college required → removed required from Payment.model college field. Auto-fetch college from student record in transport allocation
11. Transport fee shows 0 in summary → aggregate used amountPaid but transport fees are pending (amountPaid=0). Fixed to use amountDue for transport total
12. Receipt PDF 403 → window.open cannot send JWT headers. Fixed by passing token as query param ?token= (auth middleware already supports this)
14. Clerk 403 on GET /sessions → clerk role was missing from session.routes.js GET / authorize list. Added clerk
15. Relaxation feature → built full relaxation modal in Payments page with payment summary, discount input with live new-balance preview, required reason textarea
16. Clerk 403 on Students page → GET /classes and GET /colleges blocked for clerk. Added clerk to both routes
17. Sessions not showing in collect payment → getSessions forced college filter even when clerk has no college. Fixed to only apply filter if college exists
18. Students page → rebuilt with full search+filter panel (name, college, session, class), total count display, role-aware UI (clerk sees read-only view, no add/delete/import buttons)
19. Sessions dropdown empty in Collect Payment → parallel useEffect calls — if one fails it crashes others. Fixed by adding .catch() to every API call independently so failures are isolated
20. Full mobile responsive redesign → mobile-first CSS with breakpoints at 1280px, 1024px, 768px, 480px, 360px. Sidebar becomes slide-in drawer on mobile with hamburger toggle + overlay.
21. College data isolation → created scopeCollege() utility in backend. collegeadmin/clerk roles are ALWAYS forced to their own college on all queries and creates — cannot be overridden by frontend. Admin/superadmin can query any college. Frontend hides college selector for scoped roles and shows a blue banner “Showing students for: JIET”.

---

## Pages Still To Build
- [x] Admin: Sessions page (create + activate with promotion UI) ✅
- [x] Admin: Classes page (create class + add sections) ✅
- [x] Admin: Departments page ✅
- [x] Admin: Employees page ✅
- [x] Admin: Transport page (routes, buses, allocations with capacity enforcement) ✅
- [x] Admin: Fee Structures page (dynamic fee item builder) ✅
- [x] Students: Excel import UI (file upload + college/session selector) ✅
- [x] Students: Backlog badge display ✅
- [ ] Clerk: Student fee detail view (per student fee status)
- [ ] CollegeAdmin: Classes management
- [x] SuperAdmin: Full dashboard with college-wise report (students, defaulters, collected, pending) ✅
- [x] SuperAdmin: Defaulters page with college/feeType/name filter + college summary cards ✅
- [x] SuperAdmin: Export defaulters as Excel ✅
- [x] SuperAdmin: Download defaulters as PDF (grouped by college) ✅
- [ ] Notifications system (optional)

---

## Dependencies

### Backend (backend/package.json)
```
express, mongoose@7, dotenv, bcryptjs, jsonwebtoken,
cors, helmet, morgan, express-validator,
multer, xlsx, pdfkit, nodemon (dev)
```

### Frontend (package.json)
```
react, react-dom, react-router-dom@6, axios, react-toastify
```
