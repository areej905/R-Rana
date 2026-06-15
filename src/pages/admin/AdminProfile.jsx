import { useState, useEffect } from 'react';
import { FaUser, FaEnvelope, FaPhone, FaLock, FaSave, FaCheckCircle } from 'react-icons/fa';
import { toast } from 'react-toastify';
import API from '../../utils/api';

export default function AdminProfile() {
  const [profile, setProfile] = useState({ name: '', email: '', phone: '', role: 'admin' });
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [loading, setLoading] = useState(false);
  const [passLoading, setPassLoading] = useState(false);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const res = await API.get('/auth/profile');
      if (res.data.user) {
        setProfile(res.data.user);
      }
    } catch (err) {
      toast.error('Failed to load profile');
    }
  };

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await API.put('/auth/profile', {
        name: profile.name,
        email: profile.email,
        phone: profile.phone
      });
      toast.success('Profile updated successfully!');
      localStorage.setItem('adminName', res.data.user.name); // update name in localStorage
      setProfile(res.data.user);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (passwords.newPassword !== passwords.confirmPassword) {
      return toast.warn('New passwords do not match');
    }
    if (passwords.newPassword.length < 6) {
      return toast.warn('Password must be at least 6 characters');
    }
    setPassLoading(true);
    try {
      await API.post('/auth/change-password', {
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword
      });
      toast.success('Password changed successfully!');
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to change password');
    } finally {
      setPassLoading(false);
    }
  };

  const getInitials = (name) => {
    if (!name) return 'A';
    const p = name.trim().split(' ');
    return ((p[0]?.[0] || '') + (p[p.length - 1]?.[0] || '')).toUpperCase();
  };

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto', width: '100%' }}>
      <div className="topbar">
        <h2 className="gradient-heading-sm">👑 Admin Profile</h2>
      </div>

      <div className="row g-4">
        {/* Profile Info Section */}
        <div className="col-lg-5" data-aos="fade-right">
          <div className="glass-card text-center p-4" style={{ 
            border: '1px solid rgba(232,160,180,0.3)', 
            height: '100%', display: 'flex', flexDirection: 'column', 
            alignItems: 'center', justifyContent: 'center',
            background: 'linear-gradient(145deg, #2A1720 0%, #170912 100%)',
            boxShadow: '0 10px 40px rgba(232,160,180,0.15)'
          }}>
            <div style={{
              width: 120, height: 120, borderRadius: '50%',
              background: 'linear-gradient(135deg, rgba(232,160,180,0.4), rgba(212,168,83,0.3))',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontFamily: 'var(--font-heading)', fontSize: '3rem', fontWeight: 900,
              color: '#FAF0F5', border: '3px solid rgba(232,160,180,0.6)',
              boxShadow: '0 0 30px rgba(232,160,180,0.25)', marginBottom: '24px', textShadow: '0 2px 10px rgba(0,0,0,0.5)'
            }}>
              {getInitials(profile.name)}
            </div>
            <h3 style={{ fontFamily: 'var(--font-heading)', color: '#FAF0F5', marginBottom: '8px', textShadow: '0 2px 4px rgba(0,0,0,0.3)' }}>{profile.name || 'Admin Name'}</h3>
            <span className="badge-rose" style={{ padding: '6px 16px', fontSize: '0.85rem', color: '#FAF0F5', fontWeight: 700 }}>Administrator</span>
            <div style={{ marginTop: '30px', textAlign: 'left', width: '100%', padding: '0 10%' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: '16px', color: '#D4A8B8', fontWeight: 500 }}>
                <FaEnvelope style={{ color: 'var(--accent-rose)', fontSize: '1.1rem' }} />
                <span>{profile.email || '—'}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, color: '#D4A8B8', fontWeight: 500 }}>
                <FaPhone style={{ color: 'var(--accent-gold)', fontSize: '1.1rem' }} />
                <span>{profile.phone || 'No phone added'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Update Forms Section */}
        <div className="col-lg-7" data-aos="fade-left">
          {/* Details Form */}
          <div className="glass-card p-4 mb-4" style={{ border: '1px solid rgba(212,168,83,0.2)' }}>
            <h4 style={{ fontFamily: 'var(--font-heading)', color: 'var(--accent-gold)', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: 10 }}>
              <FaUser /> Update Details
            </h4>
            <form onSubmit={handleProfileUpdate} className="row g-3">
              <div className="col-md-6">
                <label className="form-label-gold">Full Name</label>
                <input type="text" className="form-control form-control-dark" value={profile.name} onChange={e => setProfile({ ...profile, name: e.target.value })} required />
              </div>
              <div className="col-md-6">
                <label className="form-label-gold">Phone Number</label>
                <input type="text" className="form-control form-control-dark" value={profile.phone || ''} onChange={e => setProfile({ ...profile, phone: e.target.value })} placeholder="e.g. 03001234567" />
              </div>
              <div className="col-12">
                <label className="form-label-gold">Email Address</label>
                <input type="email" className="form-control form-control-dark" value={profile.email} onChange={e => setProfile({ ...profile, email: e.target.value })} required />
              </div>
              <div className="col-12 mt-4 text-end">
                <button type="submit" className="btn-gold d-inline-flex align-items-center gap-2" disabled={loading}>
                  {loading ? 'Saving...' : <><FaSave /> Save Changes</>}
                </button>
              </div>
            </form>
          </div>

          {/* Password Form */}
          <div className="glass-card p-4" style={{ border: '1px solid rgba(155,79,158,0.2)' }}>
            <h4 style={{ fontFamily: 'var(--font-heading)', color: '#9B4F9E', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: 10 }}>
              <FaLock /> Change Password
            </h4>
            <form onSubmit={handlePasswordChange} className="row g-3">
              <div className="col-12">
                <label className="form-label-gold" style={{ color: '#D4A8B8' }}>Current Password</label>
                <input type="password" className="form-control form-control-dark" value={passwords.currentPassword} onChange={e => setPasswords({ ...passwords, currentPassword: e.target.value })} required />
              </div>
              <div className="col-md-6">
                <label className="form-label-gold" style={{ color: '#D4A8B8' }}>New Password</label>
                <input type="password" className="form-control form-control-dark" value={passwords.newPassword} onChange={e => setPasswords({ ...passwords, newPassword: e.target.value })} required minLength={6} />
              </div>
              <div className="col-md-6">
                <label className="form-label-gold" style={{ color: '#D4A8B8' }}>Confirm Password</label>
                <input type="password" className="form-control form-control-dark" value={passwords.confirmPassword} onChange={e => setPasswords({ ...passwords, confirmPassword: e.target.value })} required minLength={6} />
              </div>
              <div className="col-12 mt-4 text-end">
                <button type="submit" className="btn-outline-gold d-inline-flex align-items-center gap-2" disabled={passLoading} style={{ borderColor: '#9B4F9E', color: '#9B4F9E' }}>
                  {passLoading ? 'Updating...' : <><FaCheckCircle /> Update Password</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
