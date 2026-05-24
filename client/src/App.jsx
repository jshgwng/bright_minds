import { useState, useEffect } from 'react';
import './App.css';

// ── Helpers ───────────────────────────────────────────────────────────────────

function fmt(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function timeAgo(iso) {
  if (!iso) return '';
  const ms = Date.now() - new Date(iso).getTime();
  if (ms < 60_000)     return 'just now';
  if (ms < 3_600_000)  return `${Math.floor(ms / 60_000)}m ago`;
  return `${Math.floor(ms / 3_600_000)}h ago`;
}

function borderClass(timestamp) {
  if (!timestamp) return 'left-border-gray';
  const ms = Date.now() - new Date(timestamp).getTime();
  if (ms < 2 * 60_000)  return 'left-border-green';
  if (ms < 10 * 60_000) return 'left-border-amber';
  return 'left-border-gray';
}

function orderBadge(status = '') {
  const s = status.toLowerCase();
  if (s.includes('transit'))    return 'bg-primary';
  if (s.includes('delivered'))  return 'bg-success';
  if (s.includes('processing')) return 'bg-warning text-dark';
  if (s.includes('cancelled'))  return 'bg-danger';
  if (s.includes('pickup'))     return 'bg-info text-dark';
  return 'bg-secondary';
}

function sentimentBadge(s) {
  if (s === 'positive')   return 'bg-success';
  if (s === 'frustrated') return 'bg-danger';
  return 'bg-secondary';
}

// ── Navbar ────────────────────────────────────────────────────────────────────

function Navbar() {
  const [time, setTime] = useState('');
  useEffect(() => {
    const tick = () => setTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <nav className="navbar bg-white border-bottom px-4 py-2" style={{ borderColor: '#dee2e6' }}>
      <div className="d-flex align-items-center gap-2">
        <div className="d-flex align-items-center justify-content-center bg-primary rounded" style={{ width: 32, height: 32, flexShrink: 0 }}>
          <span className="text-white fw-bold" style={{ fontSize: '0.9rem' }}>B</span>
        </div>
        <span className="fw-semibold text-dark">Bright Minds</span>
        <span className="text-muted small">| Customer Service Platform</span>
      </div>
      <div className="d-flex align-items-center gap-3 ms-auto">
        <span className="text-success small">● Live</span>
        <span className="text-muted small font-monospace">{time}</span>
      </div>
    </nav>
  );
}

// ── StatBar ───────────────────────────────────────────────────────────────────

function StatCard({ icon, value, label, last }) {
  return (
    <div className={`flex-fill bg-white py-3 px-4 d-flex align-items-center gap-3 stat-card${last ? '' : ' border-end'}`}>
      <i className={`bi ${icon} fs-3 text-primary`} />
      <div>
        <div className="fs-3 fw-bold text-dark lh-1">{value}</div>
        <div className="text-muted small mt-1">{label}</div>
      </div>
    </div>
  );
}

function StatBar({ convCount, complaintCount, transitCount, callCount }) {
  return (
    <div className="d-flex border-bottom bg-white" style={{ borderColor: '#dee2e6' }}>
      <StatCard icon="bi-chat-dots"          value={convCount}      label="Active Conversations" />
      <StatCard icon="bi-exclamation-circle" value={complaintCount} label="Open Complaints" />
      <StatCard icon="bi-box-seam"           value={transitCount}   label="Orders In Transit" />
      <StatCard icon="bi-telephone"          value={callCount}      label="Call Requests Today" last />
    </div>
  );
}

// ── TabNav ────────────────────────────────────────────────────────────────────

function TabNav({ active, setActive }) {
  const tabs = [
    { id: 'conversations', icon: 'bi-chat-left-text', label: 'Conversations' },
    { id: 'complaints',    icon: 'bi-exclamation-triangle', label: 'Complaints' },
    { id: 'simulate',      icon: 'bi-phone', label: 'Simulate' },
    { id: 'customers',     icon: 'bi-people', label: 'Customers' },
  ];
  return (
    <div className="bg-white border-bottom px-4 py-2" style={{ borderColor: '#dee2e6' }}>
      <ul className="nav nav-pills gap-1">
        {tabs.map((t) => (
          <li key={t.id} className="nav-item">
            <button
              className={`nav-link py-1 px-3 small ${active === t.id ? 'active' : 'text-muted'}`}
              onClick={() => setActive(t.id)}
            >
              <i className={`bi ${t.icon} me-1`} />{t.label}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ── ConversationsCard ─────────────────────────────────────────────────────────

function ConversationsCard({ data }) {
  const entries = Object.entries(data);
  const [expanded, setExpanded] = useState({});
  const toggle = (phone) => setExpanded((prev) => ({ ...prev, [phone]: !prev[phone] }));

  return (
    <div className="card border rounded-0" style={{ boxShadow: 'none' }}>
      <div className="card-header bg-white d-flex align-items-center justify-content-between py-2 px-3">
        <div className="d-flex align-items-center gap-2">
          <i className="bi bi-chat-left-text text-primary" />
          <span className="fw-semibold small">Conversations</span>
        </div>
        <span className="badge bg-light text-dark">{entries.length}</span>
      </div>
      <div className="panel-scroll p-0">
        {entries.length === 0 ? (
          <p className="text-muted text-center py-4 small">No active sessions</p>
        ) : (
          <ul className="list-group list-group-flush">
            {entries.map(([phone, history]) => {
              const last = history[history.length - 1];
              return (
                <li key={phone} className={`list-group-item p-0 ${borderClass(last?.timestamp)}`}>
                  <div className="px-3 py-2 list-group-item-action" role="button" onClick={() => toggle(phone)} style={{ cursor: 'pointer' }}>
                    <div className="d-flex justify-content-between align-items-center">
                      <span className="fw-semibold font-monospace small">{phone}</span>
                      <span className="text-muted" style={{ fontSize: '0.7rem' }}>{timeAgo(last?.timestamp)}</span>
                    </div>
                    <div className="text-muted small text-truncate">{(last?.content ?? '—').slice(0, 60)}</div>
                  </div>
                  {expanded[phone] && (
                    <div className="px-3 pb-2 pt-1 bg-light border-top">
                      {history.map((msg, i) => (
                        <div key={i} className={`d-flex my-1 ${msg.role === 'user' ? 'justify-content-end' : 'justify-content-start'}`}>
                          <div className={`px-2 py-1 rounded small ${msg.role === 'user' ? 'chat-bubble-user bg-primary text-white' : 'chat-bubble-agent bg-white border'}`}>
                            {msg.content}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

// ── ComplaintsCard ────────────────────────────────────────────────────────────

function ComplaintRow({ complaint }) {
  const [isNew, setIsNew] = useState(true);
  useEffect(() => { const t = setTimeout(() => setIsNew(false), 5000); return () => clearTimeout(t); }, []);
  const compId = 'COMP' + String(new Date(complaint.receivedAt).getTime() % 1_000_000).padStart(6, '0').slice(-6);

  return (
    <li className={`list-group-item fade-highlight${isNew ? ' bg-warning bg-opacity-10' : ''}`}>
      <div className="d-flex align-items-center gap-2 mb-1">
        <span className="badge bg-warning text-dark font-monospace small">{compId}</span>
        <span className="small text-muted">{complaint.phoneNumber || 'Anonymous'}</span>
      </div>
      <div className="small" style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
        {complaint.text}
      </div>
      <div className="d-flex align-items-center justify-content-between mt-1">
        <span className="text-muted" style={{ fontSize: '0.7rem' }}>{fmt(complaint.receivedAt)}</span>
        <span className="badge bg-success">Notified</span>
      </div>
    </li>
  );
}

function ComplaintsCard({ data }) {
  return (
    <div className="card border rounded-0" style={{ boxShadow: 'none' }}>
      <div className="card-header bg-white d-flex align-items-center justify-content-between py-2 px-3">
        <div className="d-flex align-items-center gap-2">
          <i className="bi bi-exclamation-triangle text-primary" />
          <span className="fw-semibold small">Complaints</span>
        </div>
        <span className="badge bg-light text-dark">{data.length}</span>
      </div>
      <div className="panel-scroll p-0">
        {data.length === 0 ? (
          <p className="text-muted text-center py-4 small">No complaints yet</p>
        ) : (
          <ul className="list-group list-group-flush">
            {[...data].reverse().map((c) => <ComplaintRow key={c.receivedAt} complaint={c} />)}
          </ul>
        )}
      </div>
    </div>
  );
}

// ── SimulatePanel ─────────────────────────────────────────────────────────────

function SimulatePanel({ onSent, orders }) {
  const [phone, setPhone]     = useState('+256700000001');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [reply, setReply]     = useState(null);
  const [error, setError]     = useState(null);

  async function handleSend(e) {
    e.preventDefault();
    if (!phone.trim() || !message.trim() || loading) return;
    setLoading(true); setReply(null); setError(null);
    try {
      const res  = await fetch('/dev/simulate-sms', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ phoneNumber: phone.trim(), text: message.trim() }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Request failed');
      setReply(data.reply); setMessage(''); onSent();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card border rounded-0" style={{ boxShadow: 'none' }}>
      <div className="card-header bg-white d-flex align-items-center py-2 px-3">
        <div className="d-flex align-items-center gap-2">
          <i className="bi bi-phone text-primary" />
          <span className="fw-semibold small">Simulate SMS</span>
        </div>
      </div>
      <div className="panel-scroll p-3">
        <form onSubmit={handleSend} className="mb-3">
          <div className="mb-2">
            <input className="form-control form-control-sm" type="text" placeholder="Phone number" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <div className="mb-2">
            <textarea className="form-control form-control-sm" rows={3} placeholder="Type a message…" value={message} onChange={(e) => setMessage(e.target.value)} />
          </div>
          <div className="d-flex gap-2 mb-2 flex-wrap">
            <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => setMessage('Check order ORD001')}>Check order</button>
            <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => setMessage('My item arrived damaged')}>File complaint</button>
            <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => setMessage('I need to speak to someone')}>Request call</button>
          </div>
          <button type="submit" className="btn btn-primary btn-sm w-100" disabled={loading}>{loading ? 'Sending…' : 'Send'}</button>
        </form>
        {reply && (
          <div className="alert alert-info small mb-3 py-2">
            {reply}
            <div className="text-muted mt-1" style={{ fontSize: '0.7rem' }}>Sent via SMS ✓</div>
          </div>
        )}
        {error && <div className="alert alert-danger small mb-3 py-2">{error}</div>}
        <p className="text-uppercase text-muted fw-semibold mb-2" style={{ fontSize: '0.7rem', letterSpacing: '0.05em' }}>Orders Reference</p>
        <div className="table-responsive">
          <table className="table table-sm table-hover table-bordered mb-0">
            <thead className="table-light">
              <tr><th className="small">ID</th><th className="small">Customer</th><th className="small">Item</th><th className="small">Status</th><th className="small">ETA</th></tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td className="font-monospace small">{o.id}</td>
                  <td className="small">{o.customer}</td>
                  <td className="small">{o.item}</td>
                  <td><span className={`badge ${orderBadge(o.status)}`}>{o.status}</span></td>
                  <td className="small">{o.eta || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ── Customers tab ─────────────────────────────────────────────────────────────

function SendSmsModal({ customer, onClose }) {
  const [msg, setMsg]       = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  async function handleSend() {
    if (!msg.trim() || loading) return;
    setLoading(true);
    try {
      const res  = await fetch('/dev/simulate-sms', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ phoneNumber: customer.phoneNumber, text: msg.trim() }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed');
      setResult({ ok: true, reply: data.reply });
    } catch (err) {
      setResult({ ok: false, error: err.message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="modal d-block" style={{ backgroundColor: 'rgba(0,0,0,0.45)', zIndex: 1050 }} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-dialog modal-sm">
        <div className="modal-content rounded-0">
          <div className="modal-header py-2 px-3 border-bottom">
            <h6 className="modal-title small fw-semibold mb-0">Send to {customer.phoneNumber}</h6>
            <button type="button" className="btn-close btn-sm" onClick={onClose} />
          </div>
          <div className="modal-body p-3">
            <textarea className="form-control form-control-sm mb-2" rows={3} placeholder="Message…" value={msg} onChange={(e) => setMsg(e.target.value)} />
            {result && (
              <div className={`alert ${result.ok ? 'alert-info' : 'alert-danger'} small py-2 mb-0`}>
                {result.ok ? result.reply : result.error}
              </div>
            )}
          </div>
          <div className="modal-footer py-2 px-3 border-top">
            <button className="btn btn-secondary btn-sm" onClick={onClose}>Close</button>
            <button className="btn btn-primary btn-sm" onClick={handleSend} disabled={loading || !msg.trim()}>
              {loading ? 'Sending…' : 'Send'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function CampaignPanel({ recentCampaigns, onRefresh }) {
  const SEGMENTS = [
    { value: 'all',           label: 'All customers' },
    { value: 'vip',           label: 'VIP only' },
    { value: 'frustrated',    label: 'Frustrated' },
    { value: 'inactive',      label: 'Inactive (3+ days)' },
    { value: 'repeat_buyers', label: 'Repeat buyers' },
  ];

  const [segment, setSegment]     = useState('all');
  const [message, setMessage]     = useState('');
  const [preview, setPreview]     = useState([]);
  const [loading, setLoading]     = useState(false);
  const [toast, setToast]         = useState(null);

  useEffect(() => {
    const url = segment === 'all' ? '/api/customers' : `/api/customers?tag=${segment}`;
    fetch(url).then((r) => r.json()).then(setPreview).catch(() => {});
  }, [segment]);

  function showToast(msg, ok = true) {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  }

  async function handleSend() {
    if (!message.trim() || preview.length === 0 || loading) return;
    if (!window.confirm(`Send to ${preview.length} customer${preview.length !== 1 ? 's' : ''}?`)) return;
    setLoading(true);
    try {
      const res  = await fetch('/api/customers/campaign', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ segment, message: message.trim() }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed');
      showToast(`✓ Campaign sent to ${data.sent} customers`);
      setMessage('');
      onRefresh();
    } catch (err) {
      showToast(`✗ ${err.message}`, false);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <div className="card border rounded-0" style={{ boxShadow: 'none' }}>
        <div className="card-header bg-white d-flex align-items-center py-2 px-3">
          <div className="d-flex align-items-center gap-2">
            <i className="bi bi-megaphone text-primary" />
            <span className="fw-semibold small">Send Campaign</span>
          </div>
        </div>
        <div className="card-body p-3" style={{ maxHeight: 'calc(100vh - 380px)', overflowY: 'auto' }}>
          <div className="mb-2">
            <select className="form-select form-select-sm" value={segment} onChange={(e) => setSegment(e.target.value)}>
              {SEGMENTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </div>
          <div className="mb-1">
            <textarea
              className={`form-control form-control-sm ${message.length > 160 ? 'border-warning' : ''}`}
              rows={3}
              placeholder="Campaign message…"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          </div>
          <div className={`text-end mb-2 small ${message.length > 160 ? 'text-warning fw-semibold' : 'text-muted'}`}>
            {message.length} / 160{message.length > 160 && ' — will split into 2 SMS'}
          </div>

          <div className="bg-light rounded p-2 small mb-2">
            <div className="text-muted mb-1">Sending to ~{preview.length} customers</div>
            {preview.slice(0, 3).map((c) => (
              <div key={c.phoneNumber} className="font-monospace text-muted" style={{ fontSize: '0.7rem' }}>{c.phoneNumber}</div>
            ))}
            {preview.length > 3 && <div className="text-muted" style={{ fontSize: '0.7rem' }}>…and {preview.length - 3} more</div>}
          </div>

          <button className="btn btn-primary btn-sm w-100 mb-3" disabled={loading || !message.trim() || preview.length === 0} onClick={handleSend}>
            {loading ? 'Sending…' : 'Send Campaign'}
          </button>

          {recentCampaigns.length > 0 && (
            <>
              <p className="text-uppercase text-muted fw-semibold mb-2" style={{ fontSize: '0.68rem', letterSpacing: '0.05em' }}>Recent Campaigns</p>
              {recentCampaigns.map((c, i) => (
                <div key={i} className="border-bottom pb-2 mb-2">
                  <div className="small text-truncate">{c.message}</div>
                  <div className="text-muted" style={{ fontSize: '0.68rem' }}>{c.segment} · {c.count} sent · {fmt(c.timestamp)}</div>
                </div>
              ))}
            </>
          )}
        </div>
      </div>

      {toast && (
        <div className={`toast show position-fixed bottom-0 end-0 m-3 ${toast.ok ? 'bg-success' : 'bg-danger'} text-white`} style={{ zIndex: 9999, minWidth: 240 }}>
          <div className="toast-body small fw-semibold">{toast.msg}</div>
        </div>
      )}
    </>
  );
}

function CustomersTab() {
  const [stats, setStats]         = useState(null);
  const [customers, setCustomers] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [filter, setFilter]       = useState('all');
  const [modal, setModal]         = useState(null);

  const FILTERS = [
    { id: 'all',            label: 'All' },
    { id: 'vip',            label: 'VIP' },
    { id: 'frustrated',     label: 'Frustrated' },
    { id: 'inactive',       label: 'Inactive' },
    { id: 'repeat_buyer',   label: 'Repeat buyers' },
    { id: 'new_customer',   label: 'New customers' },
  ];

  function fetchStats()     { fetch('/api/customers/stats').then((r) => r.json()).then(setStats).catch(() => {}); }
  function fetchCampaigns() { fetch('/api/customers/campaigns').then((r) => r.json()).then(setCampaigns).catch(() => {}); }

  function fetchCustomers() {
    if (filter === 'inactive') {
      fetch('/api/customers').then((r) => r.json()).then((data) => {
        const threeDays = 3 * 24 * 60 * 60 * 1000;
        setCustomers(data.filter((c) => Date.now() - new Date(c.lastSeen).getTime() > threeDays));
      }).catch(() => {});
    } else {
      const url = filter === 'all' ? '/api/customers' : `/api/customers?tag=${filter}`;
      fetch(url).then((r) => r.json()).then(setCustomers).catch(() => {});
    }
  }

  useEffect(() => { fetchStats(); fetchCampaigns(); }, []);
  useEffect(() => { fetchCustomers(); }, [filter]);

  function handleRefresh() { fetchCustomers(); fetchStats(); fetchCampaigns(); }

  const miniStats = [
    { icon: 'bi-people',      value: stats?.total ?? 0,                     label: 'Total Customers',  color: 'text-primary' },
    { icon: 'bi-bar-chart',   value: stats?.avgEngagementScore ?? 0,         label: 'Avg Engagement',   color: 'text-success' },
    { icon: 'bi-emoji-angry', value: stats?.bySentiment?.frustrated ?? 0,   label: 'Frustrated',       color: 'text-danger'  },
    { icon: 'bi-star',        value: stats?.byTag?.vip ?? 0,                 label: 'VIP Customers',    color: 'text-warning' },
  ];

  return (
    <div className="container-fluid px-4 py-3">
      {/* Mini stat row */}
      <div className="row g-2 mb-3">
        {miniStats.map((s) => (
          <div key={s.label} className="col-3">
            <div className="card border rounded-0 p-3 d-flex flex-row align-items-center gap-3" style={{ boxShadow: 'none' }}>
              <i className={`bi ${s.icon} fs-4 ${s.color}`} />
              <div>
                <div className="fw-bold fs-5 lh-1">{s.value}</div>
                <div className="text-muted small">{s.label}</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="row g-3">
        {/* Customer table — col-8 */}
        <div className="col-8">
          <div className="card border rounded-0" style={{ boxShadow: 'none' }}>
            <div className="card-header bg-white py-2 px-3">
              <div className="d-flex gap-1 flex-wrap">
                {FILTERS.map((f) => (
                  <button key={f.id} className={`btn btn-sm ${filter === f.id ? 'btn-primary' : 'btn-outline-secondary'}`} onClick={() => setFilter(f.id)}>
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="card-body p-0" style={{ maxHeight: 'calc(100vh - 430px)', overflowY: 'auto' }}>
              {customers.length === 0 ? (
                <p className="text-muted text-center py-4 small">No customers match this filter</p>
              ) : (
                <div className="table-responsive">
                  <table className="table table-sm table-hover table-bordered align-middle mb-0">
                    <thead className="table-light" style={{ position: 'sticky', top: 0, zIndex: 1 }}>
                      <tr>
                        <th className="small">Phone</th>
                        <th className="small">Last Seen</th>
                        <th className="small">Msgs</th>
                        <th className="small">Orders</th>
                        <th className="small" style={{ minWidth: 90 }}>Score</th>
                        <th className="small">Sentiment</th>
                        <th className="small">Tags</th>
                        <th className="small">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {customers.map((c) => (
                        <tr key={c.phoneNumber}>
                          <td className="font-monospace small">{c.phoneNumber}</td>
                          <td className="small text-muted">{timeAgo(c.lastSeen)}</td>
                          <td className="small">{c.messageCount}</td>
                          <td className="small">{c.orders.length}</td>
                          <td>
                            <div className="d-flex align-items-center gap-1">
                              <div className="progress" style={{ flex: 1, height: 6 }}>
                                <div
                                  className={`progress-bar ${c.engagementScore >= 70 ? 'bg-success' : c.engagementScore >= 40 ? 'bg-warning' : 'bg-danger'}`}
                                  style={{ width: `${c.engagementScore}%` }}
                                />
                              </div>
                              <span className="small text-muted" style={{ minWidth: 20, textAlign: 'right' }}>{c.engagementScore}</span>
                            </div>
                          </td>
                          <td>
                            <span className={`badge ${sentimentBadge(c.sentiment)}`}>
                              {c.sentiment === 'frustrated' && '⚠ '}{c.sentiment}
                            </span>
                          </td>
                          <td style={{ maxWidth: 160 }}>
                            {c.tags.map((tag) => (
                              <span key={tag} className="badge bg-light text-dark border me-1" style={{ fontSize: '0.62rem' }}>
                                {tag.replace(/_/g, ' ')}
                              </span>
                            ))}
                          </td>
                          <td>
                            <button className="btn btn-sm btn-outline-primary py-0 px-1" title="Send SMS" onClick={() => setModal(c)}>
                              <i className="bi bi-send" style={{ fontSize: '0.75rem' }} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Campaign panel — col-4 */}
        <div className="col-4">
          <CampaignPanel recentCampaigns={campaigns} onRefresh={handleRefresh} />
        </div>
      </div>

      {modal && <SendSmsModal customer={modal} onClose={() => setModal(null)} />}
    </div>
  );
}

// ── Footer ────────────────────────────────────────────────────────────────────

function Footer({ healthy }) {
  return (
    <footer className="bg-white border-top d-flex align-items-center justify-content-between px-4 py-2" style={{ fontSize: '0.78rem', borderColor: '#dee2e6', flexShrink: 0 }}>
      <span className="text-muted">Bright Minds © 2026 — Powered by Africa's Talking + DeepSeek</span>
      <div className="d-flex align-items-center gap-2">
        <span className="text-muted">Server: localhost:3000</span>
        <span style={{ color: healthy ? '#198754' : '#dc3545' }}>●</span>
      </div>
    </footer>
  );
}

// ── App ───────────────────────────────────────────────────────────────────────

export default function App() {
  const [conversations, setConversations] = useState({});
  const [complaints, setComplaints]       = useState([]);
  const [orders, setOrders]               = useState([]);
  const [callRequests, setCallRequests]   = useState([]);
  const [healthy, setHealthy]             = useState(true);
  const [activeTab, setActiveTab]         = useState('conversations');

  function fetchConversations() {
    fetch('/api/conversations').then((r) => r.json()).then(setConversations).catch(() => {});
  }

  useEffect(() => {
    fetchConversations();
    const id = setInterval(fetchConversations, 3000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    function fetchStats() {
      fetch('/api/complaints').then((r) => r.json()).then(setComplaints).catch(() => {});
      fetch('/api/call-requests').then((r) => r.json()).then(setCallRequests).catch(() => {});
    }
    fetchStats();
    const id = setInterval(fetchStats, 5000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    fetch('/api/orders').then((r) => r.json()).then(setOrders).catch(console.error);
  }, []);

  useEffect(() => {
    function checkHealth() {
      fetch('/health').then((r) => setHealthy(r.ok)).catch(() => setHealthy(false));
    }
    const id = setInterval(checkHealth, 10_000);
    return () => clearInterval(id);
  }, []);

  const today          = new Date().toDateString();
  const convCount      = Object.keys(conversations).length;
  const complaintCount = complaints.length;
  const transitCount   = orders.filter((o) => o.status === 'In transit').length;
  const callCount      = callRequests.filter((r) => new Date(r.timestamp).toDateString() === today).length;

  return (
    <div className="d-flex flex-column" style={{ height: '100vh', background: '#f8f9fa' }}>
      <Navbar />
      <StatBar convCount={convCount} complaintCount={complaintCount} transitCount={transitCount} callCount={callCount} />
      <TabNav active={activeTab} setActive={setActiveTab} />
      <div style={{ flex: 1, minHeight: 0, overflowY: 'auto' }}>
        {activeTab === 'conversations' && (
          <div className="container-fluid px-4 py-3">
            <div className="row justify-content-center"><div className="col-10"><ConversationsCard data={conversations} /></div></div>
          </div>
        )}
        {activeTab === 'complaints' && (
          <div className="container-fluid px-4 py-3">
            <div className="row justify-content-center"><div className="col-10"><ComplaintsCard data={complaints} /></div></div>
          </div>
        )}
        {activeTab === 'simulate' && (
          <div className="container-fluid px-4 py-3">
            <div className="row justify-content-center"><div className="col-8"><SimulatePanel onSent={fetchConversations} orders={orders} /></div></div>
          </div>
        )}
        {activeTab === 'customers' && <CustomersTab />}
      </div>
      <Footer healthy={healthy} />
    </div>
  );
}
