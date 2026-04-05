import { useState } from 'react';
import api from '../../utils/api';
import { useToast } from '../../context/ToastContext';
import '../../styles/dashboard.css';

const ChangePassword = () => {
  const { toast } = useToast();
  const [form, setForm]       = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.newPassword !== form.confirmPassword)
      return toast('New passwords do not match', 'error');
    if (form.newPassword.length < 6)
      return toast('Password must be at least 6 characters', 'error');
    setLoading(true);
    try {
      await api.put('/auth/password', {
        currentPassword: form.currentPassword,
        newPassword:     form.newPassword,
      });
      toast('Password changed successfully ✅', 'success');
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast(err.response?.data?.message || 'Failed to change password', 'error');
    } finally {
      setLoading(false);
    }
  };

  const mismatch = form.newPassword && form.confirmPassword && form.newPassword !== form.confirmPassword;

  return (
    <div className="dashboard">
      <h1>Change Password</h1>
      <div className="card" style={{ maxWidth: 440 }}>
        <form onSubmit={handleSubmit}>
          {[
            ['currentPassword', 'Current Password'],
            ['newPassword',     'New Password (min 6 chars)'],
            ['confirmPassword', 'Confirm New Password'],
          ].map(([k, l]) => (
            <div className="form-group" key={k}>
              <label>{l}</label>
              <input type="password" value={form[k]} required
                onChange={e => setForm({ ...form, [k]: e.target.value })} />
            </div>
          ))}
          {mismatch && <div className="error-msg">⚠ Passwords do not match</div>}
          <button type="submit" className="btn btn-blue"
            disabled={loading || !!mismatch} style={{ width: '100%', marginTop: 4 }}>
            {loading ? 'Changing...' : 'Change Password'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ChangePassword;
