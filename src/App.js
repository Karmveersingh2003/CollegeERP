import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider }         from './context/ToastContext';
import { ConfirmProvider }       from './components/common/ConfirmDialog';
import { NotificationProvider }  from './context/NotificationContext';
import ProtectedRoute            from './components/common/ProtectedRoute';
import Layout                    from './components/layout/Layout';

import Login           from './pages/auth/Login';
import ChangePassword  from './pages/common/ChangePassword';
import StudentProfile  from './pages/common/StudentProfile';
import Notifications   from './pages/common/Notifications';

import AdminDashboard  from './pages/admin/Dashboard';
import Colleges        from './pages/admin/Colleges';
import Sessions        from './pages/admin/Sessions';
import Classes         from './pages/admin/Classes';
import Departments     from './pages/admin/Departments';
import Employees       from './pages/admin/Employees';
import Students        from './pages/admin/Students';
import Transport       from './pages/admin/Transport';
import Fees            from './pages/admin/Fees';
import UserManagement  from './pages/admin/UserManagement';
import Backlogs        from './pages/admin/Backlogs';

import ClerkDashboard  from './pages/clerk/Dashboard';
import Payments        from './pages/clerk/Payments';
import Defaulters      from './pages/clerk/Defaulters';
import Reports         from './pages/clerk/Reports';

import CollegeAdminDashboard from './pages/collegeadmin/Dashboard';
import CollegeAdminClasses   from './pages/collegeadmin/Classes';
import CollegeAdminDepts     from './pages/collegeadmin/Departments';
import CollegeAdminFees      from './pages/collegeadmin/Fees';

import SuperAdminDashboard  from './pages/superadmin/Dashboard';
import SuperAdminDefaulters from './pages/superadmin/Defaulters';

import './App.css';

const ROLE_HOME = { superadmin: '/superadmin', admin: '/admin', clerk: '/clerk', collegeadmin: '/collegeadmin' };
const ALL = ['superadmin', 'admin', 'clerk', 'collegeadmin'];

const RoleRedirect = () => {
  const { user } = useAuth();
  return <Navigate to={user ? ROLE_HOME[user.role] : '/login'} replace />;
};

const Guard = ({ children, roles = ['admin'] }) => (
  <ProtectedRoute roles={roles}><Layout>{children}</Layout></ProtectedRoute>
);

const App = () => (
  <ToastProvider>
    <ConfirmProvider>
      <AuthProvider>
        <NotificationProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/"      element={<RoleRedirect />} />

              {/* ── Shared (all roles) ── */}
              <Route path="/change-password" element={<Guard roles={ALL}><ChangePassword /></Guard>} />
              <Route path="/students/:id"    element={<Guard roles={ALL}><StudentProfile /></Guard>} />
              <Route path="/notifications"   element={<Guard roles={ALL}><Notifications /></Guard>} />

              {/* ── Super Admin ── */}
              <Route path="/superadmin"            element={<Guard roles={['superadmin']}><SuperAdminDashboard /></Guard>} />
              <Route path="/superadmin/defaulters" element={<Guard roles={['superadmin']}><SuperAdminDefaulters /></Guard>} />

              {/* ── Admin ── */}
              <Route path="/admin"             element={<Guard><AdminDashboard /></Guard>} />
              <Route path="/admin/sessions"    element={<Guard><Sessions /></Guard>} />
              <Route path="/admin/colleges"    element={<Guard><Colleges /></Guard>} />
              <Route path="/admin/classes"     element={<Guard><Classes /></Guard>} />
              <Route path="/admin/departments" element={<Guard><Departments /></Guard>} />
              <Route path="/admin/employees"   element={<Guard><Employees /></Guard>} />
              <Route path="/admin/students"    element={<Guard><Students /></Guard>} />
              <Route path="/admin/transport"   element={<Guard><Transport /></Guard>} />
              <Route path="/admin/fees"        element={<Guard><Fees /></Guard>} />
              <Route path="/admin/users"       element={<Guard><UserManagement /></Guard>} />
              <Route path="/admin/backlogs"    element={<Guard><Backlogs /></Guard>} />

              {/* ── Clerk ── */}
              <Route path="/clerk"            element={<Guard roles={['clerk']}><ClerkDashboard /></Guard>} />
              <Route path="/clerk/students"   element={<Guard roles={['clerk']}><Students readOnly /></Guard>} />
              <Route path="/clerk/payments"   element={<Guard roles={['clerk']}><Payments /></Guard>} />
              <Route path="/clerk/defaulters" element={<Guard roles={['clerk']}><Defaulters /></Guard>} />
              <Route path="/clerk/reports"    element={<Guard roles={['clerk']}><Reports /></Guard>} />

              {/* ── College Admin ── */}
              <Route path="/collegeadmin"             element={<Guard roles={['collegeadmin']}><CollegeAdminDashboard /></Guard>} />
              <Route path="/collegeadmin/students"    element={<Guard roles={['collegeadmin']}><Students /></Guard>} />
              <Route path="/collegeadmin/sessions"    element={<Guard roles={['collegeadmin']}><Sessions /></Guard>} />
              <Route path="/collegeadmin/employees"   element={<Guard roles={['collegeadmin']}><Employees /></Guard>} />
              <Route path="/collegeadmin/classes"     element={<Guard roles={['collegeadmin']}><CollegeAdminClasses /></Guard>} />
              <Route path="/collegeadmin/departments" element={<Guard roles={['collegeadmin']}><CollegeAdminDepts /></Guard>} />
              <Route path="/collegeadmin/fees"        element={<Guard roles={['collegeadmin']}><CollegeAdminFees /></Guard>} />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </NotificationProvider>
      </AuthProvider>
    </ConfirmProvider>
  </ToastProvider>
);

export default App;
