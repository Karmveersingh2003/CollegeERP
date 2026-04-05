import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { useNavigate, NavLink, useLocation } from 'react-router-dom';
import './Sidebar.css';

const MENUS = {
  superadmin: [
    { label: '📊 Dashboard',  path: '/superadmin' },
    { label: '⚠ Defaulters',  path: '/superadmin/defaulters' },
    { label: '🔔 Notifications', path: '/notifications' },
  ],
  admin: [
    { label: '📊 Dashboard',   path: '/admin' },
    { label: '📅 Sessions',    path: '/admin/sessions' },
    { label: '🏫 Colleges',    path: '/admin/colleges' },
    { label: '📚 Classes',     path: '/admin/classes' },
    { label: '🏢 Departments', path: '/admin/departments' },
    { label: '👥 Employees',   path: '/admin/employees' },
    { label: '🎓 Students',    path: '/admin/students' },
    { label: '📋 Backlogs',    path: '/admin/backlogs' },
    { label: '🚌 Transport',   path: '/admin/transport' },
    { label: '💰 Fees',        path: '/admin/fees' },
    { label: '👤 Users',       path: '/admin/users' },
    { label: '🔔 Notifications', path: '/notifications' },
  ],
  clerk: [
    { label: '📊 Dashboard',  path: '/clerk' },
    { label: '🎓 Students',   path: '/clerk/students' },
    { label: '💳 Payments',   path: '/clerk/payments' },
    { label: '⚠ Defaulters',  path: '/clerk/defaulters' },
    { label: '📈 Reports',    path: '/clerk/reports' },
    { label: '🔔 Notifications', path: '/notifications' },
  ],
  collegeadmin: [
    { label: '📊 Dashboard',   path: '/collegeadmin' },
    { label: '🎓 Students',    path: '/collegeadmin/students' },
    { label: '👥 Staff',       path: '/collegeadmin/employees' },
    { label: '📅 Sessions',    path: '/collegeadmin/sessions' },
    { label: '📚 Classes',     path: '/collegeadmin/classes' },
    { label: '🏢 Departments', path: '/collegeadmin/departments' },
    { label: '💰 Fees',        path: '/collegeadmin/fees' },
    { label: '🔔 Notifications', path: '/notifications' },
  ],
};

const Sidebar = () => {
  const { user, logout }   = useAuth();
  const { unread }         = useNotifications();
  const navigate  = useNavigate();
  const location  = useLocation();
  const [open, setOpen] = useState(false);
  const menu = MENUS[user?.role] || [];

  // close sidebar on route change (mobile)
  useEffect(() => { setOpen(false); }, [location.pathname]);

  // close on resize to desktop
  useEffect(() => {
    const handler = () => { if (window.innerWidth > 768) setOpen(false); };
    window.addEventListener('resize', handler);
    return () => window.removeEventListener('resize', handler);
  }, []);

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <>
      {/* Hamburger button — mobile only */}
      <button className="sidebar-toggle" onClick={() => setOpen(o => !o)} aria-label="Toggle menu">
        {open ? '✕' : '☰'}
      </button>

      {/* Overlay — mobile only */}
      <div className={`sidebar-overlay ${open ? 'open' : ''}`} onClick={() => setOpen(false)} />

      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="sidebar-brand">🎓 ERP System</div>
        <div className="sidebar-role">{user?.role?.toUpperCase()}</div>
        <nav className="sidebar-nav">
          {menu.map(m => (
            <NavLink
              key={m.path}
              to={m.path}
              end
              className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}
            >
              {m.label}
              {m.path === '/notifications' && unread > 0 && (
                <span style={{
                  marginLeft: 'auto', background: '#ef4444', color: '#fff',
                  fontSize: '0.65rem', fontWeight: 700, minWidth: 16, height: 16,
                  borderRadius: 8, display: 'inline-flex', alignItems: 'center',
                  justifyContent: 'center', padding: '0 4px',
                }}>{unread > 99 ? '99+' : unread}</span>
              )}
            </NavLink>
          ))}
        </nav>
        <button className="sidebar-logout" onClick={handleLogout}>🚪 Logout</button>
        <NavLink to="/change-password" className="sidebar-pwd">🔑 Change Password</NavLink>
      </aside>
    </>
  );
};

export default Sidebar;
