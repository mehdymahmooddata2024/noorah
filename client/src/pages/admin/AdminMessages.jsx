import { useEffect, useState } from 'react';
import AdminLayout from '../../components/AdminLayout';
import { dateTime, waLink } from '../../format';
import api from '../../api';

export default function AdminMessages() {
  const [messages, setMessages] = useState(null);
  const [filter, setFilter] = useState('all');
  const [error, setError] = useState('');

  function load() {
    api.get('/contact').then((res) => setMessages(res.data)).catch(() => setError('Could not load the messages. Please refresh the page.'));
  }
  useEffect(load, []);

  async function run(action) {
    setError('');
    try {
      await action();
      load();
      window.dispatchEvent(new Event('admin-changed'));
    } catch {
      setError('That did not work. Please try again.');
    }
  }

  const shown = (messages || []).filter((m) => filter === 'all' || !m.is_read);

  return (
    <AdminLayout title="Messages">
      {error && <div className="alert alert-error">{error}</div>}
      <div className="category-tabs admin-tabs">
        <button className={filter === 'all' ? 'active' : ''} onClick={() => setFilter('all')}>All</button>
        <button className={filter === 'new' ? 'active' : ''} onClick={() => setFilter('new')}>
          New ({(messages || []).filter((m) => !m.is_read).length})
        </button>
      </div>

      {!messages && !error && <p>Loading…</p>}
      {messages && shown.length === 0 && <p>{filter === 'new' ? 'No new messages.' : 'Messages from your Contact page will show here.'}</p>}

      {shown.map((m) => (
        <article key={m.id} className={`card message ${m.is_read ? '' : 'unread'}`}>
          <div className="card-head">
            <h3>{m.name}{!m.is_read && <span className="new-tag">New</span>}</h3>
            <span>{dateTime(m.created_at)}</span>
          </div>
          <p className="message-text">{m.message}</p>
          <p className="message-contact">{[m.phone, m.email].filter(Boolean).join(' · ') || 'No phone or email given'}</p>
          <div className="admin-actions">
            {m.phone && <a className="btn btn-small btn-solid" href={waLink(m.phone, `Hello ${m.name}, this is Noorah. `)} target="_blank" rel="noreferrer">WhatsApp</a>}
            {m.phone && <a className="btn btn-small btn-ghost" href={`tel:${m.phone}`}>Call</a>}
            {m.email && <a className="btn btn-small btn-ghost" href={`mailto:${m.email}?subject=${encodeURIComponent('Your message to Noorah')}`}>Email</a>}
            <button className="btn btn-small btn-ghost" onClick={() => run(() => api.put(`/contact/${m.id}/read`, { is_read: !m.is_read }))}>
              Mark as {m.is_read ? 'new' : 'read'}
            </button>
            <button
              className="btn btn-small btn-danger"
              onClick={() => window.confirm(`Delete the message from ${m.name}? This cannot be undone.`) && run(() => api.delete(`/contact/${m.id}`))}
            >
              Delete
            </button>
          </div>
        </article>
      ))}
    </AdminLayout>
  );
}
