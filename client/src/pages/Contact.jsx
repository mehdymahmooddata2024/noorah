import { useState } from 'react';
import api from '../api';
import { useSettings } from '../context/SettingsContext';
import { waLink } from '../format';

export default function Contact() {
  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '' });
  const [status, setStatus] = useState('idle');
  const { settings } = useSettings();

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setStatus('sending');
    try {
      await api.post('/contact', form);
      setStatus('sent');
      setForm({ name: '', email: '', phone: '', message: '' });
    } catch {
      setStatus('error');
    }
  }

  return (
    <div className="page container" style={{ maxWidth: 640 }}>
      <div className="section-head">
        <span className="eyebrow">Contact</span>
        <h2>Get in Touch</h2>
        <p>Questions about a scent, bulk orders, or anything else — send us a note.</p>
        {(settings.whatsapp || settings.phone) && (
          <div className="hero-actions" style={{ marginTop: 18 }}>
            {settings.whatsapp && <a className="btn btn-solid btn-small" href={waLink(settings.whatsapp)} target="_blank" rel="noreferrer">WhatsApp us</a>}
            {settings.phone && <a className="btn btn-ghost btn-small" href={`tel:${settings.phone}`}>Call {settings.phone}</a>}
          </div>
        )}
      </div>

      {status === 'sent' && <div className="alert alert-success">Thanks — we'll get back to you shortly.</div>}
      {status === 'error' && <div className="alert alert-error">Something went wrong. Please try again.</div>}

      <form onSubmit={handleSubmit}>
        <div className="form-grid">
          <div className="field">
            <label>Name</label>
            <input required value={form.name} onChange={(e) => update('name', e.target.value)} />
          </div>
          <div className="field">
            <label>Phone (so we can reply)</label>
            <input required value={form.phone} onChange={(e) => update('phone', e.target.value)} />
          </div>
        </div>
        <div className="field">
          <label>Email</label>
          <input type="email" value={form.email} onChange={(e) => update('email', e.target.value)} />
        </div>
        <div className="field">
          <label>Message</label>
          <textarea required rows={5} value={form.message} onChange={(e) => update('message', e.target.value)} />
        </div>
        <button className="btn btn-solid" type="submit" disabled={status === 'sending'}>
          {status === 'sending' ? 'Sending…' : 'Send Message'}
        </button>
      </form>
    </div>
  );
}
