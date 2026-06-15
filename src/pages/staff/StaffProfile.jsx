import { useState, useEffect } from 'react';
import { FaUser, FaEnvelope, FaPhone, FaClock, FaTools, FaMoneyBillWave, FaCalendarAlt, FaCoffee } from 'react-icons/fa';
import { MdWork, MdStar, MdFaceRetouchingNatural } from 'react-icons/md';
import API from '../../utils/api';
import { getCached, setCached } from '../../utils/dataCache';

function getInitials(name = '') {
  const p = name.trim().split(' ');
  return ((p[0]?.[0] || '') + (p[p.length - 1]?.[0] || '')).toUpperCase();
}

const levelColor = { beginner: '#66BB6A', intermediate: '#FFB74D', expert: '#E8A0B4' };
const levelLabel = { beginner: 'Beginner', intermediate: 'Intermediate', expert: 'Expert' };

export default function StaffProfile() {
  const staffId = localStorage.getItem('staffId') || '';
  const staffName = localStorage.getItem('staffName') || 'Staff';

  const cacheKey = `staffProfile_${staffId}`;
  const [profile, setProfile] = useState(() => getCached(cacheKey) || { name: staffName });
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const endpoint = staffId ? `/staff/${staffId}` : '/staff/me';
        const res = await API.get(endpoint);
        const data = res.data.data;
        setProfile(data);
        setCached(cacheKey, data);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load profile');
      }
    };
    fetchProfile();
  }, [staffId]);

  if (error) return (
    <div className="glass-card p-5 text-center" style={{ color: '#EF5350' }}>
      ⚠️ {error}
    </div>
  );

  const skills = Array.isArray(profile.skills)
    ? profile.skills.map(s => typeof s === 'string' ? { skillName: s, level: 'beginner' } : s)
    : [];

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto', width: '100%' }}>
      <div className="topbar">
        <h2 style={{ fontFamily: 'var(--font-heading)', background: 'linear-gradient(135deg, #E8A0B4, #C9748A)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', fontWeight: 800 }}>
          <MdFaceRetouchingNatural style={{ color: '#E8A0B4', marginRight: 10, verticalAlign: 'text-bottom' }} /> Staff Profile
        </h2>
      </div>

      <div className="row g-4">
        {/* Left Column - ID Card */}
        <div className="col-lg-4" data-aos="fade-right">
          <div className="glass-card p-4 text-center" style={{ 
            border: '1px solid rgba(232,160,180,0.3)', 
            background: 'linear-gradient(145deg, #2A1720 0%, #170912 100%)', 
            display: 'flex', flexDirection: 'column', alignItems: 'center',
            boxShadow: '0 10px 40px rgba(232,160,180,0.15)'
          }}>
            <div style={{
              width: 130, height: 130, borderRadius: '50%',
              background: 'linear-gradient(135deg, rgba(232,160,180,0.4), rgba(212,168,83,0.3))',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontFamily: 'var(--font-heading)', fontSize: '3.5rem', fontWeight: 900,
              color: '#FAF0F5', border: '4px solid rgba(232,160,180,0.6)',
              boxShadow: '0 0 30px rgba(232,160,180,0.25)', marginBottom: '20px', textShadow: '0 2px 10px rgba(0,0,0,0.5)'
            }}>
              {getInitials(profile.name)}
            </div>
            
            <h3 style={{ fontFamily: 'var(--font-heading)', color: '#FAF0F5', marginBottom: '4px', textShadow: '0 2px 4px rgba(0,0,0,0.3)' }}>{profile.name}</h3>
            <span className="badge-rose" style={{ padding: '6px 16px', fontSize: '0.85rem', marginBottom: '24px', color: '#FAF0F5', fontWeight: 700 }}>Expert Stylist</span>
            
            <div style={{ width: '100%', borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: '16px', color: '#D4A8B8', fontWeight: 500 }}>
                <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'rgba(232,160,180,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#E8A0B4' }}><FaEnvelope /></div>
                <span style={{ fontSize: '0.9rem' }}>{profile.email || '—'}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: '16px', color: '#D4A8B8', fontWeight: 500 }}>
                <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'rgba(212,168,83,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#D4A853' }}><FaPhone /></div>
                <span style={{ fontSize: '0.9rem' }}>{profile.phone || 'No phone added'}</span>
              </div>
              {profile.weeklyOffDay && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, color: '#D4A8B8', fontWeight: 500 }}>
                  <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'rgba(255,183,77,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FFB74D' }}><FaCalendarAlt /></div>
                  <span style={{ fontSize: '0.9rem' }}>Off Day: <strong style={{ color: '#FFB74D' }}>{profile.weeklyOffDay}</strong></span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column - Stats & Details */}
        <div className="col-lg-8" data-aos="fade-left">
          {/* Quick Stats Grid */}
          <div className="row g-3 mb-4">
            {profile.workingHours && (
              <div className="col-sm-6">
                <div className="glass-card p-3" style={{ borderLeft: '4px solid #64B5F6', display: 'flex', alignItems: 'center', gap: 16 }}>
                  <div style={{ width: 48, height: 48, borderRadius: 12, background: 'rgba(100,181,246,0.15)', color: '#64B5F6', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.4rem' }}><FaClock /></div>
                  <div>
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: 1, fontWeight: 600 }}>Shift</div>
                    <div style={{ color: '#64B5F6', fontSize: '1.1rem', fontWeight: 800 }}>{profile.workingHours}</div>
                  </div>
                </div>
              </div>
            )}
            
            {profile.breakTime && (
              <div className="col-sm-6">
                <div className="glass-card p-3" style={{ borderLeft: '4px solid #FFB74D', display: 'flex', alignItems: 'center', gap: 16 }}>
                  <div style={{ width: 48, height: 48, borderRadius: 12, background: 'rgba(255,183,77,0.15)', color: '#FFB74D', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.4rem' }}><FaCoffee /></div>
                  <div>
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: 1, fontWeight: 600 }}>Break</div>
                    <div style={{ color: '#FFB74D', fontSize: '1.1rem', fontWeight: 800 }}>{profile.breakTime}</div>
                  </div>
                </div>
              </div>
            )}

            {(profile.commissionPercent > 0 || profile.commission > 0) && (
              <div className="col-sm-6">
                <div className="glass-card p-3" style={{ borderLeft: '4px solid #66BB6A', display: 'flex', alignItems: 'center', gap: 16 }}>
                  <div style={{ width: 48, height: 48, borderRadius: 12, background: 'rgba(102,187,106,0.15)', color: '#66BB6A', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.4rem' }}><MdStar /></div>
                  <div>
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: 1, fontWeight: 600 }}>Commission</div>
                    <div style={{ color: '#66BB6A', fontSize: '1.2rem', fontWeight: 900, fontFamily: 'var(--font-heading)' }}>{profile.commissionPercent || profile.commission || 0}%</div>
                  </div>
                </div>
              </div>
            )}

            {profile.salary > 0 && (
              <div className="col-sm-6">
                <div className="glass-card p-3" style={{ borderLeft: '4px solid #D4A853', display: 'flex', alignItems: 'center', gap: 16 }}>
                  <div style={{ width: 48, height: 48, borderRadius: 12, background: 'rgba(212,168,83,0.15)', color: '#D4A853', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.4rem' }}><FaMoneyBillWave /></div>
                  <div>
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: 1, fontWeight: 600 }}>Base Salary</div>
                    <div style={{ color: '#D4A853', fontSize: '1.2rem', fontWeight: 900, fontFamily: 'var(--font-heading)' }}>Rs. {profile.salary?.toLocaleString()}</div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Skills Section */}
          {skills.length > 0 && (
            <div className="glass-card p-4 mb-4" style={{ border: '1px solid rgba(232,160,180,0.15)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
                <div style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(232,160,180,0.15)', color: 'var(--accent-rose)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><FaTools /></div>
                <h4 style={{ fontFamily: 'var(--font-heading)', color: 'var(--accent-rose)', margin: 0 }}>My Skills</h4>
              </div>
              <div className="row g-2">
                {skills.map((sk, i) => {
                  const skillName = typeof sk === 'string' ? sk : sk.skillName;
                  const level = typeof sk === 'string' ? 'beginner' : (sk.level || 'beginner');
                  return (
                    <div key={i} className="col-md-6">
                      <div style={{
                        padding: '12px 16px', borderRadius: 12,
                        background: `linear-gradient(90deg, ${levelColor[level] || '#E8A0B4'}15, transparent)`,
                        border: `1px solid ${levelColor[level] || '#E8A0B4'}30`,
                        borderLeft: `4px solid ${levelColor[level] || '#E8A0B4'}`,
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between'
                      }}>
                        <span style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.9rem' }}>{skillName}</span>
                        <span style={{ fontSize: '0.75rem', fontWeight: 800, color: levelColor[level] || '#E8A0B4', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                          {levelLabel[level] || level}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Assigned Services */}
          {profile.assignedServices?.length > 0 && (
            <div className="glass-card p-4 mb-4" style={{ border: '1px solid rgba(212,168,83,0.15)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
                <div style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(212,168,83,0.15)', color: 'var(--accent-gold)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><MdWork /></div>
                <h4 style={{ fontFamily: 'var(--font-heading)', color: 'var(--accent-gold)', margin: 0 }}>Assigned Services</h4>
              </div>
              <div className="d-flex flex-wrap gap-2">
                {profile.assignedServices.map((svc, i) => (
                  <div key={i} style={{
                    padding: '8px 16px', borderRadius: 50,
                    background: 'rgba(212,168,83,0.08)', border: '1px solid rgba(212,168,83,0.25)',
                    color: 'var(--accent-gold)', fontWeight: 600, fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: 8
                  }}>
                    <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--accent-gold)' }} />
                    {svc.name || svc}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Notice Box */}
          <div className="glass-card p-3" style={{ border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.02)', textAlign: 'center' }}>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.82rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              <span style={{ fontSize: '1.2rem' }}>ℹ️</span> To update your personal information or password, please contact the Administrator.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
