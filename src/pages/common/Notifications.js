import { useNotifications } from '../../context/NotificationContext';
import '../../styles/dashboard.css';

const TYPE_BADGE = {
  payment:     'badge-green',
  defaulter:   'badge-red',
  backlog:     'badge-yellow',
  info:        'badge-blue',
};

const Notifications = () => {
  const { notifications, unread, markRead, markAllRead } = useNotifications();

  return (
    <div className="dashboard">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 8 }}>
        <h1 style={{ margin: 0 }}>
          Notifications
          {unread > 0 && <span className="badge badge-red" style={{ marginLeft: 10, fontSize: '0.8rem' }}>{unread} new</span>}
        </h1>
        {unread > 0 && (
          <button className="btn btn-gray btn-sm" onClick={markAllRead}>✓ Mark all as read</button>
        )}
      </div>

      <div className="card" style={{ padding: 0 }}>
        {notifications.length === 0 ? (
          <div style={{ padding: 40, textAlign: 'center', color: '#94a3b8' }}>
            🔔 No notifications yet
          </div>
        ) : (
          notifications.map(n => (
            <div key={n._id}
              onClick={() => !n.read && markRead(n._id)}
              style={{
                padding: '14px 18px',
                borderBottom: '1px solid #f1f5f9',
                background: n.read ? '#fff' : '#eff6ff',
                cursor: n.read ? 'default' : 'pointer',
                display: 'flex',
                gap: 12,
                alignItems: 'flex-start',
              }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 4 }}>
                  <span className={`badge ${TYPE_BADGE[n.type] || 'badge-blue'}`}>{n.type || 'info'}</span>
                  {!n.read && <span className="badge badge-blue" style={{ fontSize: '0.65rem' }}>NEW</span>}
                  <span style={{ fontSize: '0.75rem', color: '#94a3b8', marginLeft: 'auto' }}>
                    {new Date(n.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                  </span>
                </div>
                <div style={{ fontWeight: n.read ? 400 : 600, color: '#1e293b', fontSize: '0.9rem' }}>{n.title}</div>
                {n.message && <div style={{ fontSize: '0.82rem', color: '#64748b', marginTop: 3 }}>{n.message}</div>}
              </div>
              {!n.read && (
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#3b82f6', flexShrink: 0, marginTop: 6 }} />
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default Notifications;
