import { useNavigate } from 'react-router-dom';
import Sidebar from './Sidebar';
import { useNotifications } from '../../context/NotificationContext';
import './Layout.css';

const Layout = ({ children }) => {
  const { unread } = useNotifications();
  const navigate   = useNavigate();

  return (
    <div className="layout">
      <Sidebar />
      <main className="main-content">
        <div className="topbar">
          <button className="notif-bell" onClick={() => navigate('/notifications')} title="Notifications">
            🔔
            {unread > 0 && <span className="notif-badge">{unread > 99 ? '99+' : unread}</span>}
          </button>
        </div>
        {children}
      </main>
    </div>
  );
};

export default Layout;
