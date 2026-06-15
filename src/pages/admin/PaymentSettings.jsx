import { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import { FaSave, FaTrash, FaUniversity, FaMobileAlt } from 'react-icons/fa';
import API from '../../utils/api';
import { getCached, setCached } from '../../utils/dataCache';

const PAKISTAN_BANKS = [
  'Meezan Bank',
  'HBL (Habib Bank Limited)',
  'UBL (United Bank Limited)',
  'MCB Bank',
  'Allied Bank Limited',
  'Bank Alfalah',
  'Askari Bank',
  'Bank Al Habib',
  'Faysal Bank',
  'National Bank of Pakistan (NBP)',
  'Standard Chartered Pakistan',
  'Habib Metropolitan Bank',
  'JS Bank',
  'Silk Bank',
  'Dubai Islamic Bank Pakistan',
  'Bank of Punjab',
  'Bank of Khyber',
  'Soneri Bank',
  'SAMBA Bank',
  'First Women Bank',
  'Summit Bank',
  'NRSP Microfinance Bank',
  'Telenor Microfinance Bank (Easypaisa)',
  'JazzCash (Mobilink Microfinance Bank)',
  'Other',
];

const EMPTY_FORM = {
  jazzcashNumber: '', jazzcashName: '',
  easypaisaNumber: '', easypaisaName: '',
  bankName: '', bankAccount: '', bankHolder: '',
  onlineNote: '',
};

export default function PaymentSettings() {
  const [saving, setSaving] = useState(null); // 'jazz' | 'easy' | 'bank' | 'note' | 'all'
  const [form, setForm] = useState(() => getCached('paymentSettingsCache') || EMPTY_FORM);

  useEffect(() => {
    API.get('/payment-settings')
      .then(res => {
        const d = res.data.data || {};
        const fresh = {
          jazzcashNumber:  d.jazzcashNumber  || '',
          jazzcashName:    d.jazzcashName    || '',
          easypaisaNumber: d.easypaisaNumber || '',
          easypaisaName:   d.easypaisaName   || '',
          bankName:        d.bankName        || '',
          bankAccount:     d.bankAccount     || '',
          bankHolder:      d.bankHolder      || '',
          onlineNote:      d.onlineNote      || '',
        };
        setForm(fresh);
        setCached('paymentSettingsCache', fresh);
      })
      .catch(() => toast.error('Failed to load payment settings'));
  }, []);

  const saveSection = async (section, patch) => {
    setSaving(section);
    try {
      const res = await API.put('/payment-settings', { ...form, ...patch });
      const updated = res.data.data || {};
      const fresh = {
        jazzcashNumber:  updated.jazzcashNumber  || '',
        jazzcashName:    updated.jazzcashName    || '',
        easypaisaNumber: updated.easypaisaNumber || '',
        easypaisaName:   updated.easypaisaName   || '',
        bankName:        updated.bankName        || '',
        bankAccount:     updated.bankAccount     || '',
        bankHolder:      updated.bankHolder      || '',
        onlineNote:      updated.onlineNote      || '',
      };
      setForm(fresh);
      localStorage.removeItem('paymentSettingsCache');
      setCached('paymentSettingsCache', fresh);
      toast.success('✅ Saved successfully!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed');
    } finally {
      setSaving(null);
    }
  };

  const clearSection = async (section) => {
    if (!window.confirm(`Clear ${section} account details?`)) return;
    let patch = {};
    if (section === 'JazzCash')   patch = { jazzcashNumber: '',  jazzcashName:  '' };
    if (section === 'EasyPaisa')  patch = { easypaisaNumber: '', easypaisaName: '' };
    if (section === 'Bank')       patch = { bankName: '',         bankAccount: '', bankHolder: '' };
    setForm(prev => ({ ...prev, ...patch }));
    await saveSection(section.toLowerCase(), patch);
    toast.info(`🗑️ ${section} account cleared`);
  };

  const f = (key) => ({
    value: form[key],
    onChange: (e) => setForm(prev => ({ ...prev, [key]: e.target.value })),
  });

  const Btn = ({ label, icon, onClick, color = '#D4A853', busy }) => (
    <button
      onClick={onClick}
      disabled={!!saving}
      style={{
        padding: '9px 20px', borderRadius: 10, fontWeight: 700, fontSize: '0.85rem',
        background: busy ? 'rgba(255,255,255,0.05)' : `${color}18`,
        border: `1.5px solid ${color}55`, color, cursor: saving ? 'wait' : 'pointer',
        display: 'flex', alignItems: 'center', gap: 7, transition: 'all 0.2s',
      }}
    >
      {busy ? <span className="spinner-border spinner-border-sm" style={{ width: 14, height: 14, borderWidth: 2 }} /> : icon}
      {busy ? 'Saving…' : label}
    </button>
  );

  return (
    <div>
      <div className="topbar">
        <h2 className="gradient-heading-sm">💳 Payment Settings</h2>
        <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
          Manage JazzCash, EasyPaisa & Bank accounts shown to customers at checkout
        </div>
      </div>

      <div className="row g-4">

        {/* ── JazzCash ── */}
        <div className="col-lg-6" data-aos="fade-up">
          <div className="glass-card p-4" style={{ border: '1px solid rgba(232,63,140,0.25)', height: '100%' }}>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 22 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{
                  width: 52, height: 52, borderRadius: 12,
                  background: 'linear-gradient(135deg, #E83F8C22, #E83F8C11)',
                  border: '1px solid rgba(232,63,140,0.3)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
                }}>
                  <img src="/jazzcash.png" alt="JazzCash" style={{ width: 44, objectFit: 'cover', borderRadius: 8 }}
                    onError={e => { e.target.style.display = 'none'; e.target.parentElement.innerHTML = '📱'; }} />
                </div>
                <div>
                  <div style={{ fontWeight: 800, color: '#E83F8C', fontSize: '1.05rem', fontFamily: 'var(--font-heading)' }}>JazzCash</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Mobile wallet account</div>
                </div>
              </div>
              {(form.jazzcashNumber || form.jazzcashName) && (
                <button onClick={() => clearSection('JazzCash')} title="Clear JazzCash details"
                  style={{ background: 'rgba(239,83,80,0.1)', border: '1px solid rgba(239,83,80,0.3)', color: '#EF5350',
                    borderRadius: 8, padding: '5px 10px', cursor: 'pointer', fontSize: 12, display: 'flex', alignItems: 'center', gap: 5 }}>
                  <FaTrash size={11} /> Clear
                </button>
              )}
            </div>

            <div className="d-flex flex-column gap-3">
              <div>
                <label className="form-label-gold">Account Number / Phone</label>
                <input className="form-control form-control-dark"
                  placeholder="e.g. 0300-1234567"
                  style={{ fontFamily: 'monospace', letterSpacing: 1.5, fontWeight: 600, fontSize: '1.05rem' }}
                  {...f('jazzcashNumber')} />
              </div>
              <div>
                <label className="form-label-gold">Account Holder Name</label>
                <input className="form-control form-control-dark"
                  placeholder="e.g. BeautifyHub Salon"
                  {...f('jazzcashName')} />
              </div>
            </div>

            {(form.jazzcashNumber || form.jazzcashName) && (
              <div style={{ marginTop: 16, background: 'rgba(232,63,140,0.07)', border: '1px solid rgba(232,63,140,0.25)', borderRadius: 10, padding: '12px 16px' }}>
                <div style={{ fontSize: 10, letterSpacing: 2, textTransform: 'uppercase', color: '#E83F8C', marginBottom: 6, fontWeight: 700 }}>Preview</div>
                <div style={{ fontFamily: 'monospace', fontWeight: 800, color: '#FAF0F5', letterSpacing: 2, fontSize: '1.15rem' }}>{form.jazzcashNumber || '—'}</div>
                {form.jazzcashName && <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>{form.jazzcashName}</div>}
              </div>
            )}

            <div style={{ marginTop: 18 }}>
              <Btn label="Save JazzCash" icon={<FaSave size={13} />}
                color="#E83F8C" busy={saving === 'jazz'}
                onClick={() => saveSection('jazz', { jazzcashNumber: form.jazzcashNumber, jazzcashName: form.jazzcashName })} />
            </div>
          </div>
        </div>

        {/* ── EasyPaisa ── */}
        <div className="col-lg-6" data-aos="fade-up" data-aos-delay="80">
          <div className="glass-card p-4" style={{ border: '1px solid rgba(0,163,136,0.25)', height: '100%' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 22 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{
                  width: 52, height: 52, borderRadius: 12,
                  background: 'linear-gradient(135deg, #00A38822, #00A38811)',
                  border: '1px solid rgba(0,163,136,0.3)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
                }}>
                  <img src="/easypaisa.png" alt="EasyPaisa" style={{ width: 44, objectFit: 'cover', borderRadius: 8 }}
                    onError={e => { e.target.style.display = 'none'; e.target.parentElement.innerHTML = '💚'; }} />
                </div>
                <div>
                  <div style={{ fontWeight: 800, color: '#00A388', fontSize: '1.05rem', fontFamily: 'var(--font-heading)' }}>EasyPaisa</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Mobile wallet account</div>
                </div>
              </div>
              {(form.easypaisaNumber || form.easypaisaName) && (
                <button onClick={() => clearSection('EasyPaisa')} title="Clear EasyPaisa details"
                  style={{ background: 'rgba(239,83,80,0.1)', border: '1px solid rgba(239,83,80,0.3)', color: '#EF5350',
                    borderRadius: 8, padding: '5px 10px', cursor: 'pointer', fontSize: 12, display: 'flex', alignItems: 'center', gap: 5 }}>
                  <FaTrash size={11} /> Clear
                </button>
              )}
            </div>

            <div className="d-flex flex-column gap-3">
              <div>
                <label className="form-label-gold">Account Number / Phone</label>
                <input className="form-control form-control-dark"
                  placeholder="e.g. 0311-9876543"
                  style={{ fontFamily: 'monospace', letterSpacing: 1.5, fontWeight: 600, fontSize: '1.05rem' }}
                  {...f('easypaisaNumber')} />
              </div>
              <div>
                <label className="form-label-gold">Account Holder Name</label>
                <input className="form-control form-control-dark"
                  placeholder="e.g. BeautifyHub Salon"
                  {...f('easypaisaName')} />
              </div>
            </div>

            {(form.easypaisaNumber || form.easypaisaName) && (
              <div style={{ marginTop: 16, background: 'rgba(0,163,136,0.07)', border: '1px solid rgba(0,163,136,0.25)', borderRadius: 10, padding: '12px 16px' }}>
                <div style={{ fontSize: 10, letterSpacing: 2, textTransform: 'uppercase', color: '#00A388', marginBottom: 6, fontWeight: 700 }}>Preview</div>
                <div style={{ fontFamily: 'monospace', fontWeight: 800, color: '#FAF0F5', letterSpacing: 2, fontSize: '1.15rem' }}>{form.easypaisaNumber || '—'}</div>
                {form.easypaisaName && <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>{form.easypaisaName}</div>}
              </div>
            )}

            <div style={{ marginTop: 18 }}>
              <Btn label="Save EasyPaisa" icon={<FaSave size={13} />}
                color="#00A388" busy={saving === 'easy'}
                onClick={() => saveSection('easy', { easypaisaNumber: form.easypaisaNumber, easypaisaName: form.easypaisaName })} />
            </div>
          </div>
        </div>

        {/* ── Bank Transfer ── */}
        <div className="col-12" data-aos="fade-up" data-aos-delay="160">
          <div className="glass-card p-4" style={{ border: '1px solid rgba(100,181,246,0.25)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 22, flexWrap: 'wrap', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{
                  width: 52, height: 52, borderRadius: 12,
                  background: 'linear-gradient(135deg, rgba(100,181,246,0.2), rgba(100,181,246,0.08))',
                  border: '1px solid rgba(100,181,246,0.3)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22,
                }}>🏦</div>
                <div>
                  <div style={{ fontWeight: 800, color: '#64B5F6', fontSize: '1.05rem', fontFamily: 'var(--font-heading)' }}>Bank Transfer</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Direct bank / IBAN account</div>
                </div>
              </div>
              {(form.bankName || form.bankAccount || form.bankHolder) && (
                <button onClick={() => clearSection('Bank')} title="Clear Bank details"
                  style={{ background: 'rgba(239,83,80,0.1)', border: '1px solid rgba(239,83,80,0.3)', color: '#EF5350',
                    borderRadius: 8, padding: '5px 12px', cursor: 'pointer', fontSize: 12, display: 'flex', alignItems: 'center', gap: 5 }}>
                  <FaTrash size={11} /> Clear Bank Account
                </button>
              )}
            </div>

            <div className="row g-3">
              {/* Bank Name Dropdown */}
              <div className="col-md-4">
                <label className="form-label-gold">Bank Name</label>
                <select className="form-select form-select-dark" {...f('bankName')}
                  style={{ fontWeight: 600, color: form.bankName ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                  <option value="">— Select Bank —</option>
                  {PAKISTAN_BANKS.map(b => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </div>

              {/* Account Number */}
              <div className="col-md-4">
                <label className="form-label-gold">Account Number / IBAN</label>
                <input className="form-control form-control-dark"
                  placeholder="e.g. PK00MEZN0001234567890100"
                  style={{ fontFamily: 'monospace', letterSpacing: 1, fontWeight: 600 }}
                  {...f('bankAccount')} />
              </div>

              {/* Account Holder Name */}
              <div className="col-md-4">
                <label className="form-label-gold">Account Holder Name</label>
                <input className="form-control form-control-dark"
                  placeholder="e.g. BeautifyHub Salon"
                  {...f('bankHolder')} />
              </div>
            </div>

            {(form.bankName || form.bankAccount || form.bankHolder) && (
              <div style={{ marginTop: 18, background: 'rgba(100,181,246,0.07)', border: '1px solid rgba(100,181,246,0.25)', borderRadius: 10, padding: '14px 18px' }}>
                <div style={{ fontSize: 10, letterSpacing: 2, textTransform: 'uppercase', color: '#64B5F6', marginBottom: 8, fontWeight: 700 }}>Preview</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px 28px' }}>
                  {form.bankName && (
                    <div>
                      <div style={{ fontSize: 10, color: 'var(--text-muted)', marginBottom: 2 }}>BANK</div>
                      <div style={{ fontWeight: 800, color: '#64B5F6', fontSize: '1rem' }}>{form.bankName}</div>
                    </div>
                  )}
                  {form.bankAccount && (
                    <div>
                      <div style={{ fontSize: 10, color: 'var(--text-muted)', marginBottom: 2 }}>ACCOUNT / IBAN</div>
                      <div style={{ fontFamily: 'monospace', fontWeight: 700, color: '#FAF0F5', fontSize: '0.95rem', letterSpacing: 1.5 }}>{form.bankAccount}</div>
                    </div>
                  )}
                  {form.bankHolder && (
                    <div>
                      <div style={{ fontSize: 10, color: 'var(--text-muted)', marginBottom: 2 }}>HOLDER</div>
                      <div style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>{form.bankHolder}</div>
                    </div>
                  )}
                </div>
              </div>
            )}

            <div style={{ marginTop: 18 }}>
              <Btn label="Save Bank Account" icon={<FaUniversity size={13} />}
                color="#64B5F6" busy={saving === 'bank'}
                onClick={() => saveSection('bank', { bankName: form.bankName, bankAccount: form.bankAccount, bankHolder: form.bankHolder })} />
            </div>
          </div>
        </div>

        {/* ── Instruction Note ── */}
        <div className="col-12" data-aos="fade-up" data-aos-delay="200">
          <div className="glass-card p-4" style={{ border: '1px solid rgba(212,168,83,0.2)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18 }}>
              <div style={{ width: 46, height: 46, borderRadius: 12, background: 'rgba(212,168,83,0.1)', border: '1px solid rgba(212,168,83,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>📌</div>
              <div>
                <div style={{ fontWeight: 700, color: 'var(--accent-gold)', fontSize: '0.95rem', fontFamily: 'var(--font-heading)' }}>Customer Instruction Note</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Shown to customers who pay online (JazzCash / EasyPaisa / Bank)</div>
              </div>
            </div>
            <textarea className="form-control form-control-dark" rows={3}
              placeholder="e.g. Please send payment first, then upload your receipt screenshot to proceed."
              {...f('onlineNote')} />
            {form.onlineNote && (
              <div style={{ marginTop: 12, background: 'rgba(212,168,83,0.07)', border: '1px solid rgba(212,168,83,0.2)', borderRadius: 10, padding: '12px 16px', display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                <span style={{ fontSize: 16, flexShrink: 0 }}>📌</span>
                <div style={{ fontSize: '0.85rem', color: '#D4A853', fontWeight: 600, lineHeight: 1.5 }}>{form.onlineNote}</div>
              </div>
            )}
            <div style={{ marginTop: 14 }}>
              <Btn label="Save Note" icon={<FaSave size={13} />}
                color="#D4A853" busy={saving === 'note'}
                onClick={() => saveSection('note', { onlineNote: form.onlineNote })} />
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
