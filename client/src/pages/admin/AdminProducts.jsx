import { useEffect, useState } from 'react';
import AdminLayout from '../../components/AdminLayout';
import api from '../../api';

const emptyForm = { category_id: '', name: '', tagline: '', description: '', notes: '', price_per_ml: '' };

export default function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [mode, setMode] = useState('closed'); // 'closed' | 'create' | 'edit'
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');

  function load() {
    api.get('/products/admin/all').then((res) => setProducts(res.data));
  }

  useEffect(() => {
    load();
    api.get('/categories').then((res) => {
      setCategories(res.data);
      setForm((f) => ({ ...f, category_id: res.data[0]?.id || '' }));
    });
  }, []);

  async function toggleActive(p) {
    await api.put(`/products/${p.id}`, { is_active: p.is_active ? 0 : 1 });
    load();
  }

  async function handleDelete(p) {
    if (!confirm(`Delete "${p.name}"? This cannot be undone.`)) return;
    await api.delete(`/products/${p.id}`);
    load();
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
      price_per_ml: p.price_per_ml
    });
    setEditingId(p.id);
    setError('');
    setMode('edit');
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
      const payload = { ...form, price_per_ml: Number(form.price_per_ml) };
      if (mode === 'edit') {
        await api.put(`/products/${editingId}`, payload);
      } else {
        await api.post('/products', payload);
      }
      closeForm();
      load();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not save product.');
    }
  }

  return (
    <AdminLayout>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2>Products</h2>
        <button className="btn btn-solid btn-small" onClick={() => (mode === 'closed' ? openCreate() : closeForm())}>
          {mode === 'closed' ? '+ New Product' : 'Cancel'}
        </button>
      </div>

      {mode !== 'closed' && (
        <form className="card" style={{ padding: 24, marginBottom: 28 }} onSubmit={handleSubmit}>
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
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
          </div>
          <div className="form-grid">
            <div className="field">
              <label>Price per ml (BDT)</label>
              <input required type="number" min="1" value={form.price_per_ml} onChange={(e) => setForm({ ...form, price_per_ml: e.target.value })} />
            </div>
            <div className="field">
              <label>Notes (comma-separated)</label>
              <input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Oud, Amber, Musk" />
            </div>
          </div>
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

      <table className="admin-table">
        <thead>
          <tr><th>Name</th><th>Category</th><th>Price / ml</th><th>Active</th><th colSpan={2}></th></tr>
        </thead>
        <tbody>
          {products.map((p) => (
            <tr key={p.id}>
              <td>{p.name}</td>
              <td>{p.category_name}</td>
              <td>৳{p.price_per_ml}</td>
              <td>
                <button className={`btn btn-small ${p.is_active ? 'btn-solid' : 'btn-ghost'}`} onClick={() => toggleActive(p)}>
                  {p.is_active ? 'Active' : 'Hidden'}
                </button>
              </td>
              <td>
                <button className="btn btn-ghost btn-small" onClick={() => openEdit(p)}>Edit</button>
              </td>
              <td>
                <button className="btn btn-danger btn-small" onClick={() => handleDelete(p)}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </AdminLayout>
  );
}
