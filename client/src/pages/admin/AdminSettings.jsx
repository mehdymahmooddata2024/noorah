import { useEffect, useState } from 'react';
import AdminLayout from '../../components/AdminLayout';
import { useSettings } from '../../context/SettingsContext';
import api from '../../api';

const PAYMENT = [
  ['bkash', 'bKash number', 'Customers can choose bKash only when this is filled in.'],
  ['nagad', 'Nagad number', 'Customers can choose Nagad only when this is filled in.']
];
const CONTACT = [
  ['whatsapp', 'WhatsApp number', 'Adds a WhatsApp chat link to the shop.'],
  ['phone', 'Phone number for calls', 'Shown at the bottom of every page and on the Contact page.']
];

export default function AdminSettings() {
  const { setSettings } = useSettings();
  const [form, setForm] = useState(null);
  const [status, setStatus] = useState(null);
  const [pw, setPw] = useState({ current: '', next: '', again: '' });
  const [pwStatus, setPwStatus] = useState(null);

  useEffect(() => {
    api.get('/settings').then((res) => setForm(res.data)).catch(() => setStatus({ bad: true, text: 'Could not load the settings. Please refresh the page.' }));
  }, []);

  const set = (name) => (e) => setForm({ ...form, [name]: e.target.value });

  async function save(e) {
    e.preventDefault();
    try {
      const { data } = await api.put('/settings', form);
      setForm(data);
      setSettings(data);
      setStatus({ text: 'Saved. The shop shows it right away.' });
    } catch (err) {
      setStatus({ bad: true, text: err.response?.data?.error || 'Could not save. Please try again.' });
    }
    window.scrollTo(0, 0);
  }

  async function changePassword(e) {
    e.preventDefault();
    if (pw.next !== pw.again) return setPwStatus({ bad: true, text: 'The two new passwords are not the same.' });
    try {
      await api.post('/auth/password', { current: pw.current, next: pw.next });
      setPw({ current: '', next: '', again: '' });
      setPwStatus({ text: 'Password changed. Use the new one next time you log in.' });
    } catch (err) {
      setPwStatus({ bad: true, text: err.response?.data?.error || 'Could not change the password.' });
    }
  }

  const note = (s) => s && <div className={`alert ${s.bad ? 'alert-error' : 'alert-success'}`} role="status">{s.text}</div>;
  const phoneField = ([name, label, help]) => (
    <div className="field" key={name}>
      <label htmlFor={name}>{label}</label>
      <input id={name} inputMode="tel" placeholder="01XXXXXXXXX" value={form[name]} onChange={set(name)} />
      <small>{help}</small>
    </div>
  );

  return (
    <AdminLayout title="Settings">
      {note(status)}
      {form && (
        <form onSubmit={save}>
          <section className="card admin-card">
            <h3>Payment numbers</h3>
            <div className="form-grid">{PAYMENT.map(phoneField)}</div>
          </section>
          <section className="card admin-card">
            <h3>Contact</h3>
            <div className="form-grid">{CONTACT.map(phoneField)}</div>
            <div className="field">
              <label htmlFor="facebook">Facebook page link</label>
              <input id="facebook" type="url" placeholder="https://facebook.com/yourpage" value={form.facebook} onChange={set('facebook')} />
            </div>
          </section>
          <section className="card admin-card">
            <h3>Delivery</h3>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="fee">Delivery fee (৳)</label>
                <input id="fee" type="number" min="0" required value={form.delivery_fee} onChange={set('delivery_fee')} />
              </div>
              <div className="field">
                <label htmlFor="free">Free delivery from (৳)</label>
                <input id="free" type="number" min="0" required value={form.free_delivery_over} onChange={set('free_delivery_over')} />
              </div>
            </div>
          </section>
          <section className="card admin-card">
            <h3>Stock</h3>
            <div className="field">
              <label htmlFor="low">Running low at (bottles)</label>
              <input id="low" type="number" min="0" required value={form.low_stock_at} onChange={set('low_stock_at')} />
              <small>At this number or below, the admin panel warns you and the shop shows "Only 3 left".</small>
            </div>
          </section>
          <section className="card admin-card">
            <h3>Announcement</h3>
            <div className="field">
              <label htmlFor="notice">Message at the top of every shop page</label>
              <input id="notice" maxLength={150} placeholder="e.g. Free delivery this week" value={form.notice} onChange={set('notice')} />
              <small>Leave it empty to hide the bar.</small>
            </div>
          </section>
          <button className="btn btn-solid" type="submit">Save settings</button>
        </form>
      )}

      <form className="card admin-card" style={{ marginTop: 40 }} onSubmit={changePassword}>
        <h3>Change admin password</h3>
        {note(pwStatus)}
        <div className="field">
          <label htmlFor="pw-now">Current password</label>
          <input id="pw-now" type="password" autoComplete="current-password" required value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} />
        </div>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="pw-new">New password (10 characters or more)</label>
            <input id="pw-new" type="password" autoComplete="new-password" minLength={10} required value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="pw-again">New password again</label>
            <input id="pw-again" type="password" autoComplete="new-password" required value={pw.again} onChange={(e) => setPw({ ...pw, again: e.target.value })} />
          </div>
        </div>
        <button className="btn btn-ghost" type="submit">Change password</button>
      </form>
    </AdminLayout>
  );
}
