import { useState, useEffect, useRef } from 'react';
import { FaPlus, FaEdit, FaTrash, FaCheck, FaTimes, FaCalendarCheck, FaHistory, FaKey, FaEye, FaEyeSlash } from 'react-icons/fa';
import { MdPersonOff, MdAccessTime } from 'react-icons/md';
import { Modal } from 'react-bootstrap';
import { toast } from 'react-toastify';
import API from '../../utils/api';
import { getCached, setCached } from '../../utils/dataCache';

function getInitials(name) {
  const p = name.split(' ');
  return ((p[0]?.[0] || '') + (p[p.length - 1]?.[0] || '')).toUpperCase();
}

export default function ManageStaff() {
  const [staff, setStaff] = useState(() => getCached('staff') || []);
  const [leaves, setLeaves] = useState(() => getCached('leaves') || []);
  const [attendance, setAttendance] = useState([]);
  const [attHistory, setAttHistory] = useState([]);
  const [attTab, setAttTab] = useState('today');
  const [attHistoryDate, setAttHistoryDate] = useState('');
  const [attHistoryStaff, setAttHistoryStaff] = useState('');
  const [markingId, setMarkingId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ name: '', email: '', phone: '', skills: '', assignedServices: [], workingHours: '', breakTime: '', commissionPercent: '', salary: '', salaryType: 'cash', weeklyOffDay: 'Sunday' });
  const [services, setServices] = useState(() => getCached('services') || []);
  const [resetModal, setResetModal] = useState(false);
  const [resetTarget, setResetTarget] = useState(null);   // { _id, name }
  const [newPwd, setNewPwd] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [resetting, setResetting] = useState(false);

  const today = new Date().toISOString().split('T')[0];

  const prevLeaveCountRef = useRef(null);

  const [countryCode, setCountryCode] = useState('+92');
  const countryCodes = [
    {code: '+92', flag: '🇵🇰', label: 'Pakistan'},
    {code: '+1',  flag: '🇺🇸', label: 'USA'},
    {code: '+44', flag: '🇬🇧', label: 'UK'},
    {code: '+971', flag: '🇦🇪', label: 'UAE'},
    {code: '+966', flag: '🇸🇦', label: 'Saudi Arabia'},
    {code: '+91', flag: '🇮🇳', label: 'India'},
    {code: '+880', flag: '🇧🇩', label: 'Bangladesh'},
    {code: '+93', flag: '🇦🇫', label: 'Afghanistan'},
  ];

  useEffect(() => {
    fetchStaff();
    fetchLeaves();
    fetchTodayAttendance();
    API.get('/services').then(res => {
      setServices(res.data.data || res.data);
      setCached('services', res.data.data || res.data);
    });

    // ⏱ Real-time polling — check for new leave requests every 8 seconds
    const pollInterval = setInterval(async () => {
      try {
        const res = await API.get('/staff/leaves/all');
        const fresh = res.data.data || res.data;
        const pendingCount = fresh.filter(l => l.status === 'pending').length;

        // If we already have a baseline and pending count increased — alert admin
        if (prevLeaveCountRef.current !== null && pendingCount > prevLeaveCountRef.current) {
          const newest = fresh
            .filter(l => l.status === 'pending')
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0];
          toast.info(
            `📋 New leave request from ${newest?.staff?.name || 'a staff member'}`,
            { autoClose: 6000, position: 'top-right' }
          );
        }
        prevLeaveCountRef.current = pendingCount;
        setLeaves(fresh);
      } catch (_) {}
    }, 8000);

    return () => clearInterval(pollInterval);
  }, []);

  const fetchStaff = async () => {
    try {
      const res = await API.get('/staff');
      const data = res.data.data || res.data;
      setStaff(data);
      setCached('staff', data);
    } catch (err) {
      toast.error('Failed to load staff');
    }
  };

  const fetchLeaves = async () => {
    try {
      const res = await API.get('/staff/leaves/all');
      const data = res.data.data || res.data;
      setLeaves(data);
      setCached('leaves', data);
    } catch (err) { console.error(err); }
  };

  const fetchTodayAttendance = async () => {
    try {
      const res = await API.get(`/staff/attendance/all?date=${today}`);
      setAttendance(res.data.data || []);
    } catch (err) { console.error(err); }
  };

  const fetchAttHistory = async () => {
    try {
      let url = '/staff/attendance/all?';
      if (attHistoryDate) url += `date=${attHistoryDate}&`;
      if (attHistoryStaff) url += `staffId=${attHistoryStaff}`;
      const res = await API.get(url);
      setAttHistory(res.data.data || []);
    } catch (err) { console.error(err); }
  };

  const handleMarkAttendance = async (staffMember, status) => {
    setMarkingId(staffMember._id + status);
    try {
      await API.post('/staff/attendance/mark', {
        staff: staffMember._id,
        date: today,
        status,
      });
      toast.success(`${staffMember.name} marked as ${status}`);
      fetchTodayAttendance();
    } catch (err) {
      toast.error('Failed to mark attendance');
    } finally {
      setMarkingId(null);
    }
  };

  const handleMarkCheckOut = async (staffMember) => {
    setMarkingId(staffMember._id + 'checkout');
    try {
      const res = await API.post('/staff/attendance/checkout', {
        staff: staffMember._id,
        date: today,
      });
      toast.success(`${staffMember.name} checked out at ${res.data.data.checkOut}`);
      fetchTodayAttendance();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to mark check-out');
    } finally {
      setMarkingId(null);
    }
  };

  const openAdd = () => {
    setEditingId(null);
    setCountryCode('+92');
    setForm({ name: '', email: '', phone: '', skillsArray: [], assignedServices: [], workingHours: '', breakTime: '', commissionPercent: '', salary: '', salaryType: 'cash', weeklyOffDay: 'Sunday' });
    setShowModal(true);
  };

  const openEdit = (s) => {
    setEditingId(s._id);
    let pulledPhone = s.phone || '';
    let pulledCode = '+92';
    for (let c of countryCodes) {
       if (pulledPhone.startsWith(c.code)) {
         pulledCode = c.code;
         pulledPhone = pulledPhone.slice(c.code.length);
         break;
       }
    }
    setCountryCode(pulledCode);

    const [workingStart = '', workingEnd = ''] = (s.workingHours || '').split(' - ');
    const [breakStart = '', breakEnd = ''] = (s.breakTime || '').split(' - ');
    setForm({
      name: s.name, email: s.email, phone: pulledPhone,
      skillsArray: Array.isArray(s.skills)
        ? s.skills.map(sk => typeof sk === 'string' ? { skillName: sk, level: 'beginner' } : sk)
        : [],
      assignedServices: s.assignedServices?.map(sv => sv._id || sv) || [],
      workingHours: s.workingHours || '', workingStart, workingEnd,
      breakTime: s.breakTime || '', breakStart, breakEnd,
      commissionPercent: String(s.commissionPercent || s.commission || ''),
      salary: String(s.salary || ''),
      salaryType: s.salaryType || 'cash',
      weeklyOffDay: s.weeklyOffDay || 'Sunday',
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.name || !form.email || !form.phone || !form.commissionPercent || !form.workingHours || !form.breakTime || !form.salary) {
      return toast.warn('Please fill all required fields');
    }
    if (form.phone.length !== 11) return toast.warn('Phone number must be exactly 11 digits');

    try {
      const skillsArray = form.skillsArray || [];
      const skillNames = skillsArray.map(s => s.skillName).filter(Boolean);

      if (editingId) {
        const payload = {
          name: form.name, email: form.email, phone: `${countryCode}${form.phone}`,
          commissionPercent: Number(form.commissionPercent || 0),
          workingHours: form.workingHours || '',
          breakTime: form.breakTime || '',
          skills: skillNames,
          assignedServices: form.assignedServices || [],
          salary: Number(form.salary || 0),
          salaryType: form.salaryType || 'cash',
          weeklyOffDay: form.weeklyOffDay || 'Sunday',
        };
        // Optimistic: update state immediately
        setStaff(prev => prev.map(s => s._id === editingId ? { ...s, ...payload } : s));
        setShowModal(false);
        await API.put(`/staff/${editingId}`, payload);
        await syncSkillsToDB(editingId, form.name, skillsArray);
        toast.success('Staff updated!');
        fetchStaff(); // sync with server
      } else {
        const autoPassword = Math.random().toString(36).slice(-8) + '@Hub1';
        const payload = {
          name: form.name, email: form.email,
          password: autoPassword, phone: `${countryCode}${form.phone}`,
          commissionPercent: Number(form.commissionPercent || 0),
          workingHours: form.workingHours || '',
          breakTime: form.breakTime || '',
          skills: skillNames,
          assignedServices: form.assignedServices || [],
          role: 'staff',
          salary: Number(form.salary || 0),
          salaryType: form.salaryType || 'cash',
          weeklyOffDay: form.weeklyOffDay || 'Sunday',
        };
        setShowModal(false);
        const res = await API.post('/staff', payload);
        const newStaffId = res.data.data?._id || res.data._id;
        if (newStaffId) await syncSkillsToDB(newStaffId, form.name, skillsArray);
        toast.success(`Staff added! Auto password: ${autoPassword}`);
        fetchStaff(); // sync with server — show real data
      }
    } catch (err) {
      fetchStaff(); // revert on error
      toast.error(err.response?.data?.message || 'Failed to save staff');
    }
  };


  // Helper: upsert ONE document for all skills of a staff
  const syncSkillsToDB = async (staffId, staffName, skillsArray) => {
    try {
      await API.post('/staff/skills/add', {
        staff: staffId,
        staffName: staffName || '',
        skills: skillsArray.filter(s => s.skillName)
      });
    } catch (e) {
      console.warn('Skills sync warning:', e.message);
    }
  };

  // Add empty skill row
  const addSkillRow = () =>
    setForm(f => ({ ...f, skillsArray: [...(f.skillsArray || []), { skillName: '', level: 'beginner' }] }));

  // Update a specific skill row
  const updateSkillRow = (idx, field, val) =>
    setForm(f => {
      const arr = [...(f.skillsArray || [])];
      arr[idx] = { ...arr[idx], [field]: val };
      return { ...f, skillsArray: arr };
    });

  // Remove a skill row
  const removeSkillRow = (idx) =>
    setForm(f => ({ ...f, skillsArray: (f.skillsArray || []).filter((_, i) => i !== idx) }));


  const handleDelete = async (id) => {
    if (!window.confirm('Delete this staff member?')) return;
    // Optimistic: remove from UI immediately
    setStaff(prev => prev.filter(s => s._id !== id));
    try {
      await API.delete(`/staff/${id}`);
      toast.success('Staff removed!');
    } catch (err) {
      // Revert on failure
      fetchStaff();
      toast.error(err.response?.data?.message || 'Failed to delete staff');
    }
  };

  const openResetPwd = (s) => {
    setResetTarget(s);
    setNewPwd('');
    setShowPwd(false);
    setResetModal(true);
  };

  const handleResetPassword = async () => {
    if (!newPwd || newPwd.trim().length < 6) return toast.warn('Password must be at least 6 characters');
    setResetting(true);
    try {
      await API.put(`/staff/${resetTarget._id}/reset-password`, { newPassword: newPwd });
      toast.success(`🔑 Password reset for ${resetTarget.name}!`);
      setResetModal(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reset password');
    } finally {
      setResetting(false);
    }
  };

  const handleLeaveStatus = async (id, status) => {
    try {
      await API.put(`/staff/leaves/${id}/status`, { status });
      toast.success(`Leave ${status}!`);
      fetchLeaves();
    } catch (err) {
      toast.error('Failed to update leave status');
    }
  };

  const handleConfirmReturn = async (id, staffName) => {
    if (!window.confirm(`Confirm that ${staffName} has returned early and end their leave?`)) return;
    try {
      await API.put(`/staff/leaves/${id}/cancel-confirm`);
      toast.success(`✅ ${staffName}'s leave ended — they are now available!`);
      fetchLeaves();
    } catch (err) {
      toast.error('Failed to confirm early return');
    }
  };




  return (
    <div>
      <div className="topbar"><h2 className="gradient-heading-sm">Manage Staff</h2><button className="btn-gold d-flex align-items-center gap-2" onClick={openAdd}><FaPlus /> Add Staff</button></div>
      <div className="row g-4 mb-5">
        {staff.map((s, i) => (
          <div key={s._id} className="col-lg-4 col-md-6" data-aos="fade-up" data-aos-delay={i * 80}>
            <div className="staff-card">
              <div className="initials-avatar">{getInitials(s.name)}</div>
              <div style={{ fontFamily: 'var(--font-heading)', fontSize: '1.4rem', fontWeight: 800, marginBottom: 8, color: 'var(--text-primary)' }}>{s.name}</div>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.95rem', fontWeight: 600, marginBottom: 4 }}>{s.email}</div>
              <div className="d-flex flex-wrap gap-1 justify-content-center mb-3">
                {(s.skills || []).map((skill, j) => <span key={j} className="badge-rose" style={{ fontSize: '0.8rem', fontWeight: 700 }}>{skill}</span>)}
              </div>
              <div style={{ color: 'var(--text-primary)', fontSize: '0.95rem', fontWeight: 700, marginBottom: 6 }}>
                Commission: <span className="badge-gold" style={{ fontSize: '1rem', padding: '4px 8px' }}>{s.commissionPercent || s.commission || 0}%</span>
              </div>
              {s.salary > 0 && (
                <div style={{ color: 'var(--text-primary)', fontSize: '0.95rem', fontWeight: 700, marginBottom: 6 }}>
                  Salary: <span style={{ color: '#66BB6A', fontSize: '1rem' }}>Rs.{s.salary?.toLocaleString()}</span> <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem', fontWeight: 500 }}>via {s.salaryType === 'online' ? '🏦 Online' : '💵 Cash'}</span>
                </div>
              )}
              {s.weeklyOffDay && (
                <div style={{ color: 'var(--text-primary)', fontSize: '0.95rem', fontWeight: 700, marginBottom: 6 }}>
                  Off Day: <span className="badge-rose" style={{ fontSize: '0.85rem' }}>{s.weeklyOffDay}</span>
                </div>
              )}
              <div style={{ color: 'var(--text-muted)', fontSize: '0.95rem', fontWeight: 700, marginBottom: 16 }}>🕒 {s.workingHours}</div>
              <div className="d-flex gap-2 justify-content-center">
                <button onClick={() => openEdit(s)} title="Edit" style={{ background: 'rgba(232,160,180,0.08)', border: 'none', color: 'var(--accent-rose)', borderRadius: 8, padding: '6px 14px', cursor: 'pointer' }}><FaEdit /></button>
                <button onClick={() => openResetPwd(s)} title="Reset Password" style={{ background: 'rgba(100,181,246,0.08)', border: 'none', color: '#64B5F6', borderRadius: 8, padding: '6px 14px', cursor: 'pointer' }}><FaKey /></button>
                <button onClick={() => handleDelete(s._id)} title="Delete" style={{ background: 'rgba(239,83,80,0.08)', border: 'none', color: '#EF5350', borderRadius: 8, padding: '6px 14px', cursor: 'pointer' }}><FaTrash /></button>
              </div>
            </div>
          </div>
        ))}
        {staff.length === 0 && (
          <div className="col-12 text-center" style={{ color: 'var(--text-muted)', padding: 40 }}>No staff members yet</div>
        )}
      </div>

      <div className="glass-card p-4" data-aos="fade-up">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h4 style={{ fontFamily: 'var(--font-heading)', color: 'var(--accent-rose)', margin: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
            Leave Requests
            {leaves.filter(l => l.status === 'pending').length > 0 && (
              <span style={{ background: 'var(--accent-rose)', color: '#fff', fontSize: 11, fontWeight: 700, borderRadius: 10, padding: '2px 10px', animation: 'pulse 1.5s infinite' }}>
                {leaves.filter(l => l.status === 'pending').length} pending
              </span>
            )}
            {leaves.filter(l => l.cancellationRequested).length > 0 && (
              <span style={{ background: '#D4A853', color: '#fff', fontSize: 11, fontWeight: 700, borderRadius: 10, padding: '2px 10px', animation: 'pulse 1.5s infinite' }}>
                🏃 {leaves.filter(l => l.cancellationRequested).length} early return
              </span>
            )}
          </h4>
        </div>
        <style>{`@keyframes pulse { 0%,100% { opacity:1; } 50% { opacity:0.6; } }`}</style>
        <div className="table-responsive">
          <table className="table-dark-custom" style={{ minWidth: '750px' }}>
            <thead><tr><th>Staff</th><th>From</th><th>To</th><th>Reason</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {leaves.map(l => (
                <tr key={l._id} style={{
                  background: l.cancellationRequested
                    ? 'rgba(212,168,83,0.07)'   // gold — early return requested
                    : l.status === 'pending'
                    ? 'rgba(232,160,180,0.05)'
                    : 'transparent',
                  transition: 'background 0.3s',
                }}>
                  <td style={{ fontWeight: 600 }}>
                    {l.staffName || l.staff?.name}
                    {l.cancellationRequested && (
                      <div style={{ fontSize: 10, color: '#D4A853', fontWeight: 700, marginTop: 3 }}>
                        🏃 Wants to return early
                        {l.cancelReason && ` — "${l.cancelReason}"`}
                      </div>
                    )}
                  </td>
                  <td>{l.fromDate ? new Date(l.fromDate).toLocaleDateString() : l.fromDate}</td>
                  <td>{l.toDate ? new Date(l.toDate).toLocaleDateString() : l.toDate}</td>
                  <td>{l.reason}</td>
                  <td>
                    <span className={`status-badge status-${l.status}`}>{l.status}</span>
                    {l.status === 'cancelled' && l.cancelledAt && (
                      <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 3 }}>
                        Ended {new Date(l.cancelledAt).toLocaleDateString()}
                      </div>
                    )}
                  </td>
                  <td>
                    <div className="d-flex gap-2 flex-wrap">
                      {/* Approve / Reject for pending leaves */}
                      {l.status === 'pending' && (
                        <>
                          <button onClick={() => handleLeaveStatus(l._id, 'approved')} title="Approve" style={{ background: 'rgba(76,175,80,0.08)', border: 'none', color: '#66BB6A', borderRadius: 8, padding: '6px 10px', cursor: 'pointer' }}><FaCheck /></button>
                          <button onClick={() => handleLeaveStatus(l._id, 'rejected')} title="Reject" style={{ background: 'rgba(239,83,80,0.08)', border: 'none', color: '#EF5350', borderRadius: 8, padding: '6px 10px', cursor: 'pointer' }}><FaTimes /></button>
                        </>
                      )}
                      {/* Confirm early return */}
                      {l.cancellationRequested && (
                        <button
                          onClick={() => handleConfirmReturn(l._id, l.staffName || l.staff?.name)}
                          style={{ background: 'rgba(212,168,83,0.12)', border: '1px solid rgba(212,168,83,0.4)', color: '#D4A853', borderRadius: 8, padding: '5px 10px', cursor: 'pointer', fontSize: 11, fontWeight: 700, whiteSpace: 'nowrap' }}
                        >
                          ✅ Confirm Return
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {leaves.length === 0 && (
                <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 24 }}>No leave requests</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>


      {/* ════ Attendance Section ════ */}
      <div className="glass-card p-4 mt-4" data-aos="fade-up">
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
          <h4 style={{ fontFamily: 'var(--font-heading)', color: 'var(--accent-gold)', margin: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
            <FaCalendarCheck /> Attendance Management
          </h4>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              onClick={() => setAttTab('today')}
              style={{ padding: '6px 18px', borderRadius: 20, border: attTab === 'today' ? '1.5px solid var(--accent-gold)' : '1px solid rgba(255,255,255,0.12)', background: attTab === 'today' ? 'rgba(212,168,83,0.12)' : 'transparent', color: attTab === 'today' ? 'var(--accent-gold)' : 'var(--text-muted)', cursor: 'pointer', fontWeight: attTab === 'today' ? 700 : 400, fontSize: '0.8rem' }}
            >📅 Today</button>
            <button
              onClick={() => { setAttTab('history'); fetchAttHistory(); }}
              style={{ padding: '6px 18px', borderRadius: 20, border: attTab === 'history' ? '1.5px solid var(--accent-rose)' : '1px solid rgba(255,255,255,0.12)', background: attTab === 'history' ? 'rgba(232,160,180,0.12)' : 'transparent', color: attTab === 'history' ? 'var(--accent-rose)' : 'var(--text-muted)', cursor: 'pointer', fontWeight: attTab === 'history' ? 700 : 400, fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 6 }}
            ><FaHistory /> History</button>
          </div>
        </div>

        {attTab === 'today' && (
          <div>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: 16 }}>
              📅 {new Date().toLocaleDateString('en-PK', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
              <span style={{ marginLeft: 12, color: 'var(--accent-rose)' }}>{attendance.length} marked</span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {staff.map(s => {
                const rec = attendance.find(a => (a.staff?._id || a.staff) === s._id || (a.staff?._id || a.staff)?.toString() === s._id?.toString());
                const status = rec?.status || null;
                return (
                  <div key={s._id} style={{
                    display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap',
                    padding: '12px 16px', borderRadius: 14,
                    background: status === 'present' ? 'rgba(102,187,106,0.06)'
                      : status === 'absent' ? 'rgba(239,83,80,0.06)'
                      : status === 'late' ? 'rgba(255,183,77,0.06)'
                      : 'rgba(255,255,255,0.02)',
                    border: status === 'present' ? '1px solid rgba(102,187,106,0.25)'
                      : status === 'absent' ? '1px solid rgba(239,83,80,0.25)'
                      : status === 'late' ? '1px solid rgba(255,183,77,0.25)'
                      : '1px solid var(--glass-border)',
                    transition: 'all 0.3s'
                  }}>
                    {/* Avatar */}
                    <div style={{ width: 40, height: 40, borderRadius: '50%', background: 'linear-gradient(135deg, rgba(232,160,180,0.3), rgba(212,168,83,0.2))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, color: 'var(--accent-rose)', fontSize: 15, flexShrink: 0 }}>
                      {(s.name?.charAt(0) || '?').toUpperCase()}
                    </div>

                    {/* Name */}
                    <div style={{ flex: 1, minWidth: 120 }}>
                      <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.9rem' }}>{s.name}</div>
                      {status && (
                        <div style={{ marginTop: 4 }}>
                          <div style={{ fontSize: 11, color: status === 'present' ? '#66BB6A' : status === 'absent' ? '#EF5350' : '#FFB74D', fontWeight: 700 }}>
                            {status === 'present' ? '✅ Present' : status === 'absent' ? '❌ Absent' : '⏰ Late'}
                          </div>
                          {rec?.checkIn && (
                            <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 2 }}>
                              🕐 In: <strong style={{ color: '#66BB6A' }}>{rec.checkIn}</strong>
                              {rec?.checkOut && <> &nbsp;|&nbsp; Out: <strong style={{ color: 'var(--accent-rose)' }}>{rec.checkOut}</strong></>}
                            </div>
                          )}
                        </div>
                      )}
                      {!status && <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Not marked yet</div>}
                    </div>

                    {/* Action buttons */}
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <button
                        onClick={() => handleMarkAttendance(s, 'present')}
                        disabled={markingId === s._id + 'present'}
                        style={{
                          background: status === 'present' ? 'rgba(102,187,106,0.2)' : 'rgba(102,187,106,0.06)',
                          border: `1.5px solid ${status === 'present' ? '#66BB6A' : 'rgba(102,187,106,0.3)'}`,
                          color: '#66BB6A', borderRadius: 8, padding: '6px 14px',
                          cursor: 'pointer', fontSize: '0.78rem', fontWeight: 700, transition: 'all 0.2s'
                        }}
                      >✅ Present</button>
                      <button
                        onClick={() => handleMarkAttendance(s, 'late')}
                        disabled={markingId === s._id + 'late'}
                        style={{
                          background: status === 'late' ? 'rgba(255,183,77,0.2)' : 'rgba(255,183,77,0.06)',
                          border: `1.5px solid ${status === 'late' ? '#FFB74D' : 'rgba(255,183,77,0.3)'}`,
                          color: '#FFB74D', borderRadius: 8, padding: '6px 14px',
                          cursor: 'pointer', fontSize: '0.78rem', fontWeight: 700, transition: 'all 0.2s'
                        }}
                      >⏰ Late</button>
                      <button
                        onClick={() => handleMarkAttendance(s, 'absent')}
                        disabled={markingId === s._id + 'absent'}
                        style={{
                          background: status === 'absent' ? 'rgba(239,83,80,0.2)' : 'rgba(239,83,80,0.06)',
                          border: `1.5px solid ${status === 'absent' ? '#EF5350' : 'rgba(239,83,80,0.3)'}`,
                          color: '#EF5350', borderRadius: 8, padding: '6px 14px',
                          cursor: 'pointer', fontSize: '0.78rem', fontWeight: 700, transition: 'all 0.2s'
                        }}
                      >❌ Absent</button>

                      {/* Mark Check-Out button — only if present or late and no checkout yet */}
                      {(status === 'present' || status === 'late') && !rec?.checkOut && (
                        <button
                          onClick={() => handleMarkCheckOut(s)}
                          disabled={markingId === s._id + 'checkout'}
                          style={{
                            background: 'rgba(100,181,246,0.1)',
                            border: '1.5px solid rgba(100,181,246,0.4)',
                            color: '#64B5F6', borderRadius: 8, padding: '6px 14px',
                            cursor: 'pointer', fontSize: '0.78rem', fontWeight: 700, transition: 'all 0.2s'
                          }}
                        >
                          {markingId === s._id + 'checkout' ? '...' : '🚪 Mark Out'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
              {staff.length === 0 && <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: 24 }}>No staff members found</div>}
            </div>
          </div>
        )}

        {attTab === 'history' && (
          <div>
            {/* Filters */}
            <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap', alignItems: 'flex-end' }}>
              <div>
                <label className="form-label-gold" style={{ fontSize: '0.75rem', marginBottom: 4, display: 'block' }}>Filter by Date</label>
                <input type="date" className="form-control form-control-dark" style={{ width: 180 }}
                  value={attHistoryDate} onChange={e => setAttHistoryDate(e.target.value)} />
              </div>
              <div>
                <label className="form-label-gold" style={{ fontSize: '0.75rem', marginBottom: 4, display: 'block' }}>Filter by Staff</label>
                <select className="form-select form-select-dark" style={{ width: 180 }}
                  value={attHistoryStaff} onChange={e => setAttHistoryStaff(e.target.value)}>
                  <option value="">All Staff</option>
                  {staff.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
                </select>
              </div>
              <button className="btn-gold" style={{ padding: '8px 20px', fontSize: '0.82rem' }} onClick={fetchAttHistory}>
                🔍 Search
              </button>
            </div>

            {/* History Table */}
            <div className="table-responsive">
              <table className="table-dark-custom" style={{ minWidth: 550 }}>
                <thead>
                  <tr>
                    <th>Staff</th>
                    <th>Date</th>
                    <th>Day</th>
                    <th>Status</th>
                    <th>Check In</th>
                    <th>Check Out</th>
                  </tr>
                </thead>
                <tbody>
                  {attHistory.map(r => (
                    <tr key={r._id}>
                      <td style={{ fontWeight: 600 }}>{r.staff?.name || '—'}</td>
                      <td>{r.date ? new Date(r.date).toLocaleDateString('en-PK') : '—'}</td>
                      <td style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>
                        {r.date ? new Date(r.date).toLocaleDateString('en-PK', { weekday: 'long' }) : '—'}
                      </td>
                      <td>
                        <span style={{
                          padding: '3px 12px', borderRadius: 10, fontSize: '0.75rem', fontWeight: 700,
                          background: r.status === 'present' ? 'rgba(102,187,106,0.12)'
                            : r.status === 'absent' ? 'rgba(239,83,80,0.12)'
                            : r.status === 'late' ? 'rgba(255,183,77,0.12)'
                            : 'rgba(255,255,255,0.06)',
                          color: r.status === 'present' ? '#66BB6A'
                            : r.status === 'absent' ? '#EF5350'
                            : r.status === 'late' ? '#FFB74D'
                            : 'var(--text-muted)'
                        }}>
                          {r.status === 'present' ? '✅ Present' : r.status === 'absent' ? '❌ Absent' : r.status === 'late' ? '⏰ Late' : r.status}
                        </span>
                      </td>
                      <td style={{ color: '#66BB6A', fontSize: '0.82rem', fontWeight: 600 }}>
                        {r.checkIn || <span style={{ color: 'var(--text-muted)' }}>—</span>}
                      </td>
                      <td style={{ color: 'var(--accent-rose)', fontSize: '0.82rem', fontWeight: 600 }}>
                        {r.checkOut || <span style={{ color: 'var(--text-muted)' }}>—</span>}
                      </td>
                    </tr>
                  ))}
                  {attHistory.length === 0 && (
                    <tr><td colSpan={4} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 24 }}>No records found. Use filters above to search.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>


      <Modal show={showModal} onHide={() => setShowModal(false)} centered className="modal-dark" size="lg">
        <Modal.Header closeButton><Modal.Title>{editingId ? 'Edit Staff' : 'Add Staff'}</Modal.Title></Modal.Header>
        <Modal.Body>
          <div className="row g-3">
            <div className="col-md-6"><label className="form-label-gold">Name *</label><input className="form-control form-control-dark" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
            <div className="col-md-6"><label className="form-label-gold">Email *</label><input className="form-control form-control-dark" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></div>
            <div className="col-md-6">
              <label className="form-label-gold">Phone *</label>
              <div className="input-group">
                <select className="form-select form-select-dark" style={{maxWidth: 110, fontSize: '0.85rem'}} value={countryCode} onChange={e => setCountryCode(e.target.value)}>
                  {countryCodes.map(c => <option key={c.code} value={c.code}>{c.flag} {c.code}</option>)}
                </select>
                <input className="form-control form-control-dark" placeholder="11 digits (e.g. 03001234567)" value={form.phone} onChange={e => {
                  let val = e.target.value.replace(/\D/g, '');
                  if (val.length <= 11) setForm({...form, phone: val});
                }} />
              </div>
            </div>
            <div className="col-md-6"><label className="form-label-gold">Commission % *</label><input type="number" className="form-control form-control-dark" value={form.commissionPercent} onChange={e => setForm({ ...form, commissionPercent: e.target.value })} /></div>
            <div className="col-12">
              <label className="form-label-gold">Skills &amp; Level</label>
              {(form.skillsArray || []).map((sk, idx) => (
                <div key={idx} style={{ display: 'flex', gap: 8, marginBottom: 8, alignItems: 'center' }}>
                  <input
                    className="form-control form-control-dark"
                    placeholder="Skill name (e.g. Haircut)"
                    value={sk.skillName}
                    onChange={e => updateSkillRow(idx, 'skillName', e.target.value)}
                    style={{ flex: 2 }}
                  />
                  <select
                    className="form-select form-select-dark"
                    value={sk.level}
                    onChange={e => updateSkillRow(idx, 'level', e.target.value)}
                    style={{ flex: 1 }}
                  >
                    <option value="beginner">🟢 Beginner</option>
                    <option value="intermediate">🟡 Intermediate</option>
                    <option value="expert">🔴 Expert</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => removeSkillRow(idx)}
                    style={{ background: 'rgba(239,83,80,0.1)', border: '1px solid rgba(239,83,80,0.3)', color: '#EF5350', borderRadius: 8, padding: '6px 10px', cursor: 'pointer', flexShrink: 0 }}
                  >✕</button>
                </div>
              ))}
              <button
                type="button"
                onClick={addSkillRow}
                style={{ background: 'rgba(232,160,180,0.08)', border: '1px dashed var(--accent-rose)', color: 'var(--accent-rose)', borderRadius: 8, padding: '6px 16px', cursor: 'pointer', fontSize: '0.82rem', width: '100%' }}
              >+ Add Skill</button>
            </div>
            <div className="col-12">
              <label className="form-label-gold">Assigned Services (Hold Ctrl to select multiple)</label>
              <select
                multiple
                className="form-control form-control-dark"
                value={form.assignedServices}
                onChange={e => setForm({...form,
                  assignedServices: Array.from(e.target.selectedOptions, opt => opt.value)
                })}
                style={{ minHeight: 120 }}
              >
                {services.map(s => (
                  <option key={s._id} value={s._id}>
                    {s.name} — Rs.{s.price}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label-gold">Working Hours *</label>
              <div className="d-flex align-items-center gap-2">
                <input
                  type="time"
                  className="form-control form-control-dark"
                  value={form.workingStart || ''}
                  onChange={e => setForm({ ...form, workingStart: e.target.value, workingHours: `${e.target.value} - ${form.workingEnd || ''}` })}
                />
                <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>to</span>
                <input
                  type="time"
                  className="form-control form-control-dark"
                  value={form.workingEnd || ''}
                  onChange={e => setForm({ ...form, workingEnd: e.target.value, workingHours: `${form.workingStart || ''} - ${e.target.value}` })}
                />
              </div>
            </div>
            <div className="col-md-6">
              <label className="form-label-gold">Break Time *</label>
              <div className="d-flex align-items-center gap-2">
                <input
                  type="time"
                  className="form-control form-control-dark"
                  value={form.breakStart || ''}
                  onChange={e => setForm({ ...form, breakStart: e.target.value, breakTime: `${e.target.value} - ${form.breakEnd || ''}` })}
                />
                <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>to</span>
                <input
                  type="time"
                  className="form-control form-control-dark"
                  value={form.breakEnd || ''}
                  onChange={e => setForm({ ...form, breakEnd: e.target.value, breakTime: `${form.breakStart || ''} - ${e.target.value}` })}
                />
              </div>
            </div>

            {/* ── Salary Section ── */}
            <div className="col-12">
              <div style={{ height: 1, background: 'var(--glass-border)', margin: '8px 0' }} />
              <div style={{ color: 'var(--accent-gold)', fontWeight: 700, fontSize: '0.82rem', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 8 }}>
                💰 Salary Settings
              </div>
            </div>
            <div className="col-md-4">
              <label className="form-label-gold">Monthly Salary (Rs.)</label>
              <input
                type="number"
                className="form-control form-control-dark"
                placeholder="e.g. 25000"
                value={form.salary}
                onChange={e => setForm({ ...form, salary: e.target.value })}
              />
            </div>
            <div className="col-md-4">
              <label className="form-label-gold">Salary Method</label>
              <select
                className="form-select form-select-dark"
                value={form.salaryType}
                onChange={e => setForm({ ...form, salaryType: e.target.value })}
              >
                <option value="cash">💵 Cash (Hand to Hand)</option>
                <option value="online">🏦 Online Transfer</option>
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label-gold">Weekly Off Day</label>
              <select
                className="form-select form-select-dark"
                value={form.weeklyOffDay}
                onChange={e => setForm({ ...form, weeklyOffDay: e.target.value })}
              >
                {['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'].map(d => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
          </div>
        </Modal.Body>
        <Modal.Footer><button className="btn-outline-gold" onClick={() => setShowModal(false)}>Cancel</button><button className="btn-gold" onClick={handleSave}>{editingId ? 'Update' : 'Add'} Staff</button></Modal.Footer>
      </Modal>

      {/* ════ Reset Password Modal ════ */}
      <Modal show={resetModal} onHide={() => setResetModal(false)} centered className="modal-dark" size="sm">
        <Modal.Header closeButton>
          <Modal.Title style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <FaKey style={{ color: '#64B5F6' }} /> Reset Password
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: 16 }}>
            Set a new password for <strong style={{ color: 'var(--accent-rose)' }}>{resetTarget?.name}</strong>.
            They will be notified via dashboard notification.
          </div>
          <label className="form-label-gold">New Password</label>
          <div style={{ position: 'relative' }}>
            <input
              type={showPwd ? 'text' : 'password'}
              className="form-control form-control-dark"
              placeholder="Min. 6 characters"
              value={newPwd}
              onChange={e => setNewPwd(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleResetPassword()}
              style={{ paddingRight: 40 }}
            />
            <button
              type="button"
              onClick={() => setShowPwd(p => !p)}
              style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 0 }}
            >
              {showPwd ? <FaEyeSlash /> : <FaEye />}
            </button>
          </div>
          <div style={{ marginTop: 10 }}>
            <button
              style={{ background: 'rgba(100,181,246,0.08)', border: '1px solid rgba(100,181,246,0.3)', color: '#64B5F6', borderRadius: 8, padding: '5px 12px', cursor: 'pointer', fontSize: '0.78rem' }}
              onClick={() => {
                const auto = Math.random().toString(36).slice(-8) + '@Hub1';
                setNewPwd(auto);
                setShowPwd(true);
              }}
            >
              🎲 Auto-generate
            </button>
          </div>
        </Modal.Body>
        <Modal.Footer>
          <button className="btn-outline-gold" onClick={() => setResetModal(false)}>Cancel</button>
          <button className="btn-gold" onClick={handleResetPassword} disabled={resetting}>
            {resetting ? '⏳ Resetting...' : '🔑 Reset Password'}
          </button>
        </Modal.Footer>
      </Modal>
    </div>
  );
}
