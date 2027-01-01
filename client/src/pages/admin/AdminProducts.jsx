import { useEffect, useState } from 'react';
import AdminLayout from '../../components/AdminLayout';
import Segments, { SEGMENTS } from '../../components/Segments';
import { money, photoOf } from '../../format';
import { shrinkPhoto } from '../../photo';
import api from '../../api';

const emptyForm = { category_id: '', name: '', tagline: '', description: '', notes: '', price_per_ml: '', sizes: [] };

// Same rule as the server: 12ml oils get 8% off the per-ml price.
const autoPrice = (perMl, ml) => Math.round(Number(perMl) * ml * (ml === 12 ? 0.92 : 1));

export default function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [mode, setMode] = useState('closed'); // 'closed' | 'create' | 'edit'
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState(null);
  const [notice, setNotice] = useState(null);

  function load() {
    api.get('/products/admin/all').then((res) => setProducts(res.data)).catch(() => setNotice('Could not load the products. Please refresh the page.'));
  }

  useEffect(() => {
    load();
    api.get('/categories').then((res) => {
      setCategories(res.data);
      setForm((f) => ({ ...f, category_id: res.data[0]?.id || '' }));
    });
  }, []);

  async function run(p, action) {
    setNotice(null);
    setBusy(p.id);
    try {
      await action();
    } catch (err) {
      setNotice(err.response?.data?.error || err.message || 'That did not work. Please try again.');
    }
    setBusy(null);
    load();
  }

  const toggle = (p, field) => run(p, () => api.put(`/products/${p.id}`, { [field]: p[field] ? 0 : 1 }));

  function handleDelete(p) {
    if (!window.confirm(`Delete "${p.name}"? This cannot be undone. To take it off the shop for a while, use Hide instead.`)) return;
    run(p, () => api.delete(`/products/${p.id}`));
  }

  function uploadPhoto(p, file) {
    if (!file) return;
    run(p, async () => {
      const photo = await shrinkPhoto(file);
      await api.post(`/products/${p.id}/image`, photo, { headers: { 'Content-Type': photo.type } });
    });
  }

  function openCreate() {
    setForm({ ...emptyForm, category_id: categories[0]?.id || '' });
    setEditingId(null);
    setError('');
    setMode('create');
  }

  function openEdit(p) {
    setForm({
      category_id: p.category_id,
      name: p.name,
      tagline: p.tagline || '',
      description: p.description || '',
      notes: p.notes || '',
      price_per_ml: p.price_per_ml,
      sizes: p.sizes.map((s) => ({ id: s.id, ml: s.ml, price: s.price }))
    });
    setEditingId(p.id);
    setError('');
    setMode('edit');
    window.scrollTo(0, 0);
  }

  // A new per-ml price fills in the size prices, which can then be adjusted.
  function setPerMl(value) {
    setForm({ ...form, price_per_ml: value, sizes: form.sizes.map((s) => ({ ...s, price: autoPrice(value, s.ml) })) });
  }

  function setSizePrice(id, price) {
    setForm({ ...form, sizes: form.sizes.map((s) => (s.id === id ? { ...s, price } : s)) });
  }

  function closeForm() {
    setMode('closed');
    setEditingId(null);
    setError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      const { sizes, ...fields } = form;
      const payload = { ...fields, price_per_ml: Number(form.price_per_ml) };
      if (mode === 'edit') {
        await api.put(`/products/${editingId}`, { ...payload, sizes: sizes.map((s) => ({ id: s.id, price: Number(s.price) })) });
      } else {
        await api.post('/products', payload);
      }
      closeForm();
      load();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not save product.');
    }
  }

  const words = search.trim().toLowerCase();
  const shown = products.filter((p) => `${p.name} ${p.category_name} ${p.notes || ''}`.toLowerCase().includes(words));

  return (
    <AdminLayout
      title="Products"
      actions={(
        <button className="btn btn-solid btn-small" onClick={() => (mode === 'closed' ? openCreate() : closeForm())}>
          {mode === 'closed' ? '+ New product' : 'Cancel'}
        </button>
      )}
    >
      {notice && <div className="alert alert-error">{notice}</div>}
      {mode !== 'closed' && (
        <form className="card admin-card" onSubmit={handleSubmit}>
          <h3 style={{ marginTop: 0 }}>{mode === 'edit' ? `Edit — ${form.name}` : 'New Product'}</h3>
          {error && <div className="alert alert-error">{error}</div>}
          <div className="form-grid">
            <div className="field">
              <label>Name</label>
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="field">
              <label>Category</label>
              <select value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })}>
                {SEGMENTS.map((g) => (
                  <optgroup key={g.id} label={g.title}>
                    {categories.filter(g.test).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </optgroup>
                ))}
              </select>
            </div>
          </div>
          <div className="form-grid">
            <div className="field">
              <label>Price per ml (BDT)</label>
              <input required type="number" min="1" value={form.price_per_ml} onChange={(e) => setPerMl(e.target.value)} />
            </div>
            <div className="field">
              <label>Notes (comma-separated)</label>
              <input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Oud, Amber, Musk" />
            </div>
          </div>
          {form.sizes.length > 0 && (
            <div className="size-prices">
              {form.sizes.map((s) => (
                <div className="field" key={s.id}>
                  <label htmlFor={`size-${s.id}`}>{s.ml}ml price (৳)</label>
                  <input id={`size-${s.id}`} required type="number" min="1" value={s.price} onChange={(e) => setSizePrice(s.id, e.target.value)} />
                </div>
              ))}
              <small>Customers pay these prices. Changing the per-ml price fills them in again.</small>
            </div>
          )}
          <div className="field">
            <label>Tagline</label>
            <input value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} />
          </div>
          <div className="field">
            <label>Description</label>
            <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <button className="btn btn-solid" type="submit">
              {mode === 'edit' ? 'Save Changes' : 'Create Product'}
            </button>
            <button className="btn btn-ghost" type="button" onClick={closeForm}>Cancel</button>
          </div>
        </form>
      )}

      <div className="admin-tools">
        <input type="search" placeholder="Search products" aria-label="Search products" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      <Segments items={shown}>
        {(own) => (
      <div className="product-list">
        {own.map((p) => (
          <article key={p.id} className={`card product-row ${p.is_active ? '' : 'is-hidden'}`}>
            <img src={photoOf(p)} alt="" />
            <div className="product-row-main">
              <h3>{p.name}</h3>
              <small>{p.category_name} · {money(p.price_per_ml)} per ml</small>
              <small>{p.sizes.map((s) => `${s.ml}ml ${money(s.price)}`).join('  ·  ')}</small>
              <div className="tags">
                <span className={`status-badge ${p.is_active ? 'status-confirmed' : 'status-cancelled'}`}>{p.is_active ? 'on sale' : 'hidden'}</span>
                {!!p.is_featured && <span className="status-badge status-pending">on homepage</span>}
                {!p.image_url && <span className="status-badge status-shipped">needs a photo</span>}
              </div>
            </div>
            <div className="admin-actions">
              <button className="btn btn-small btn-solid" onClick={() => openEdit(p)}>Edit</button>
              <label className="btn btn-small btn-ghost photo-btn">
                {busy === p.id ? 'Working…' : p.image_url ? 'Change photo' : 'Add photo'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  aria-label={`Photo for ${p.name}`}
                  disabled={busy === p.id}
                  onChange={(e) => { uploadPhoto(p, e.target.files[0]); e.target.value = ''; }}
                />
              </label>
              {p.image_url && <button className="btn btn-small btn-ghost" onClick={() => window.confirm(`Remove the photo of "${p.name}"? The shop will show a plain bottle instead.`) && run(p, () => api.delete(`/products/${p.id}/image`))}>Remove photo</button>}
              <button className="btn btn-small btn-ghost" onClick={() => toggle(p, 'is_featured')}>{p.is_featured ? 'Take off homepage' : 'Show on homepage'}</button>
              <button className="btn btn-small btn-ghost" onClick={() => toggle(p, 'is_active')}>{p.is_active ? 'Hide' : 'Put on sale'}</button>
              <button className="btn btn-small btn-danger" onClick={() => handleDelete(p)}>Delete</button>
            </div>
          </article>
        ))}
      </div>
        )}
      </Segments>
      {products.length > 0 && shown.length === 0 && <p>No product matches your search.</p>}
    </AdminLayout>
  );
}
