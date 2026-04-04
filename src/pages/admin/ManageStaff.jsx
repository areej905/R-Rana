import { useState, useEffect, useRef } from 'react';
import { FaPlus, FaEdit, FaTrash, FaCheck, FaTimes, FaCalendarCheck, FaHistory } from 'react-icons/fa';
import { MdPersonOff, MdAccessTime } from 'react-icons/md';
import { Modal } from 'react-bootstrap';
import { toast } from 'react-toastify';
import API from '../../utils/api';

function getInitials(name) {
  const p = name.split(' ');
  return ((p[0]?.[0] || '') + (p[p.length - 1]?.[0] || '')).toUpperCase();
}

export default function ManageStaff() {
  const [staff, setStaff] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [attendance, setAttendance] = useState([]);       // today's records
  const [attHistory, setAttHistory] = useState([]);        // history records
  const [attTab, setAttTab] = useState('today');           // 'today' | 'history'
  const [attHistoryDate, setAttHistoryDate] = useState('');
  const [attHistoryStaff, setAttHistoryStaff] = useState('');
  const [markingId, setMarkingId] = useState(null);        // staffId being saved
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ name: '', email: '', phone: '', skills: '', assignedServices: [], workingHours: '', breakTime: '', commissionPercent: '' });
  const [services, setServices] = useState([]);

  const today = new Date().toISOString().split('T')[0];

  const prevLeaveCountRef = useRef(null);

  useEffect(() => {
    fetchStaff();
    fetchLeaves();
    fetchTodayAttendance();
    API.get('/services').then(res => setServices(res.data.data || res.data));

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
      setStaff(res.data.data || res.data);
    } catch (err) {
      toast.error('Failed to load staff');
    } finally {
      setLoading(false);
    }
  };

  const fetchLeaves = async () => {
    try {
      const res = await API.get('/staff/leaves/all');
      setLeaves(res.data.data || res.data);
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
    setForm({ name: '', email: '', phone: '', skillsArray: [], assignedServices: [], workingHours: '', breakTime: '', commissionPercent: '' });
    setShowModal(true);
  };

  const openEdit = (s) => {
    setEditingId(s._id);
    setForm({
      name: s.name, email: s.email, phone: s.phone || '',
      skillsArray: Array.isArray(s.skills)
        ? s.skills.map(sk => typeof sk === 'string' ? { skillName: sk, level: 'beginner' } : sk)
        : [],
      assignedServices: s.assignedServices?.map(sv => sv._id || sv) || [],
      workingHours: s.workingHours || '', breakTime: s.breakTime || '',
      commissionPercent: String(s.commissionPercent || s.commission || '')
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.name) return toast.warn('Name is required');
    try {
      const skillsArray = form.skillsArray || [];
      const skillNames = skillsArray.map(s => s.skillName).filter(Boolean);

      if (editingId) {
        const payload = {
          name: form.name, email: form.email, phone: form.phone,
          commissionPercent: Number(form.commissionPercent || 0),
          workingHours: form.workingHours || '',
          breakTime: form.breakTime || '',
          skills: skillNames,
          assignedServices: form.assignedServices || []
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
          password: autoPassword, phone: form.phone,
          commissionPercent: Number(form.commissionPercent || 0),
          workingHours: form.workingHours || '',
          breakTime: form.breakTime || '',
          skills: skillNames,
          assignedServices: form.assignedServices || [],
          role: 'staff'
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


  if (loading) return (
    <div className="d-flex justify-content-center align-items-center" style={{ minHeight: 400 }}>
      <div className="spinner-border" style={{ color: 'var(--accent-rose)' }} role="status" />
    </div>
  );

  return (
    <div>
      <div className="topbar"><h2 className="gradient-heading-sm">Manage Staff</h2><button className="btn-gold d-flex align-items-center gap-2" onClick={openAdd}><FaPlus /> Add Staff</button></div>
      <div className="row g-4 mb-5">
        {staff.map((s, i) => (
          <div key={s._id} className="col-lg-4 col-md-6" data-aos="fade-up" data-aos-delay={i * 80}>
            <div className="staff-card">
              <div className="initials-avatar">{getInitials(s.name)}</div>
              <div style={{ fontFamily: 'var(--font-heading)', fontSize: '1.2rem', marginBottom: 8, color: 'var(--text-primary)' }}>{s.name}</div>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: 4 }}>{s.email}</div>
              <div className="d-flex flex-wrap gap-1 justify-content-center mb-3">
                {(s.skills || []).map((skill, j) => <span key={j} className="badge-rose" style={{ fontSize: '0.7rem' }}>{skill}</span>)}
              </div>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: 4 }}>Commission: <span className="badge-gold">{s.commissionPercent || s.commission || 0}%</span></div>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: 12 }}>{s.workingHours}</div>
              <div className="d-flex gap-2 justify-content-center">
                <button onClick={() => openEdit(s)} style={{ background: 'rgba(232,160,180,0.08)', border: 'none', color: 'var(--accent-rose)', borderRadius: 8, padding: '6px 14px', cursor: 'pointer' }}><FaEdit /></button>
                <button onClick={() => handleDelete(s._id)} style={{ background: 'rgba(239,83,80,0.08)', border: 'none', color: '#EF5350', borderRadius: 8, padding: '6px 14px', cursor: 'pointer' }}><FaTrash /></button>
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
            <div className="col-md-6"><label className="form-label-gold">Name</label><input className="form-control form-control-dark" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
            <div className="col-md-6"><label className="form-label-gold">Email</label><input className="form-control form-control-dark" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></div>
            <div className="col-md-6"><label className="form-label-gold">Phone</label><input className="form-control form-control-dark" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} /></div>
            <div className="col-md-6"><label className="form-label-gold">Commission %</label><input type="number" className="form-control form-control-dark" value={form.commissionPercent} onChange={e => setForm({ ...form, commissionPercent: e.target.value })} /></div>
            <div className="col-12">
              <label className="form-label-gold">Skills & Level</label>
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
                style={{ minHeight: 120, background: 'rgba(255,255,255,0.05)' }}
              >
                {services.map(s => (
                  <option key={s._id} value={s._id} style={{ background: '#1C0A1A', padding: 8 }}>
                    {s.name} — Rs.{s.price}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-6"><label className="form-label-gold">Working Hours</label><input className="form-control form-control-dark" value={form.workingHours} onChange={e => setForm({ ...form, workingHours: e.target.value })} placeholder="10:00AM - 7:00PM" /></div>
            <div className="col-md-6"><label className="form-label-gold">Break Time</label><input className="form-control form-control-dark" value={form.breakTime} onChange={e => setForm({ ...form, breakTime: e.target.value })} placeholder="1:00PM - 2:00PM" /></div>
          </div>
        </Modal.Body>
        <Modal.Footer><button className="btn-outline-gold" onClick={() => setShowModal(false)}>Cancel</button><button className="btn-gold" onClick={handleSave}>{editingId ? 'Update' : 'Add'} Staff</button></Modal.Footer>
      </Modal>
    </div>
  );
}
