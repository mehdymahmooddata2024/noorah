import { useEffect, useState } from 'react';
import AdminLayout from '../../components/AdminLayout';
import { prepareVideo } from '../../video';
import api from '../../api';

const PIECE = 2 * 1024 * 1024;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const message = (err) => err.response?.data?.error || (err.response || err.request ? 'The connection failed. Please try again.' : err.message);

// Tries a piece a few times, so a short break in the connection doesn't stop the upload
async function send(url, body, type) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await api.post(url, body, { headers: { 'Content-Type': type } });
    } catch (err) {
      const status = err.response?.status;
      if (attempt >= 4 || (status && status < 500)) throw err;
      await wait(1500 * attempt);
    }
  }
}

export default function AdminReels() {
  const [reels, setReels] = useState(null);
  const [file, setFile] = useState(null);
  const [title, setTitle] = useState('');
  const [isAi, setIsAi] = useState(false);
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  const [busy, setBusy] = useState(null);

  const load = () => api.get('/reels/admin/all').then((res) => setReels(res.data)).catch((err) => setError(message(err)));
  useEffect(() => { load(); }, []);

  // The page must stay open while a video uploads
  const uploading = progress !== null;
  useEffect(() => {
    if (!uploading) return undefined;
    const stay = (e) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', stay);
    return () => window.removeEventListener('beforeunload', stay);
  }, [uploading]);

  async function upload(e) {
    e.preventDefault();
    const form = e.currentTarget;
    setError('');
    setDone('');
    setProgress(0);
    try {
      const { cover, wide } = await prepareVideo(file);
      const key = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');
      for (let at = 0; at < file.size; at += PIECE) {
        await send(`/reels/upload/${key}/video?offset=${at}`, file.slice(at, at + PIECE), 'application/octet-stream');
        setProgress(Math.min(99, Math.round(((at + PIECE) / file.size) * 100)));
      }
      await send(`/reels/upload/${key}/cover`, cover, 'image/jpeg');
      await api.post('/reels', { key, size: file.size, title, is_wide: wide, is_ai: isAi });
      setDone(`"${title.trim()}" is on your website now.`);
      setFile(null);
      setTitle('');
      setIsAi(false);
      form.reset();
      await load();
    } catch (err) {
      setError(message(err));
    }
    setProgress(null);
  }

  async function run(reel, action) {
    setError('');
    setDone('');
    setBusy(reel.id);
    try {
      await action();
    } catch (err) {
      setError(message(err));
    }
    await load();
    setBusy(null);
  }

  function rename(reel) {
    const next = window.prompt('New title', reel.title);
    if (next !== null && next.trim() && next.trim() !== reel.title) run(reel, () => api.put(`/reels/${reel.id}`, { title: next }));
  }

  function remove(reel) {
    if (!window.confirm(`Delete "${reel.title}"? This cannot be undone. To take it off the site for a while, use Hide instead.`)) return;
    run(reel, () => api.delete(`/reels/${reel.id}`));
  }

  return (
    <AdminLayout title="Reels" actions={<a className="btn btn-small btn-ghost" href="/reels" target="_blank" rel="noreferrer">See on the site ↗</a>}>
      {error && <div className="alert alert-error" role="alert">{error}</div>}
      {done && <div className="alert alert-success" role="status">{done}</div>}

      <form className="card admin-card" onSubmit={upload}>
        <h3 style={{ marginTop: 0 }}>Add a reel</h3>
        <fieldset className="reel-form" disabled={uploading}>
          <div className="field">
            <label htmlFor="reel-file">Video (MP4 or MOV, up to 60 MB)</label>
            <input id="reel-file" type="file" required accept="video/mp4,video/quicktime,.mp4,.mov" onChange={(e) => setFile(e.target.files[0] || null)} />
          </div>
          <div className="field">
            <label htmlFor="reel-title">Title</label>
            <input id="reel-title" required maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Packing your order" />
          </div>
          <label className="reel-ai"><input type="checkbox" checked={isAi} onChange={(e) => setIsAi(e.target.checked)} /> Made with AI or animation</label>
          <button className="btn btn-solid" type="submit">{uploading ? `Uploading ${progress}%` : 'Add to the site'}</button>
        </fieldset>
        {uploading && <div className="free-track" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Upload"><i style={{ width: `${progress}%` }} /></div>}
        <small>{uploading ? 'Keep this page open until it finishes.' : 'The cover picture is made for you, and a new reel goes first in the row.'}</small>
      </form>

      {reels?.length === 0 && <p>No reels yet. The Reels part of the site stays hidden until you add one.</p>}
      <div className="product-list">
        {reels?.map((r, i) => (
          <article key={r.id} className={`card product-row ${r.is_active ? '' : 'is-hidden'}`}>
            <a href={r.video_url} target="_blank" rel="noreferrer" aria-label={`Watch ${r.title}`}><img src={r.cover_url} alt="" loading="lazy" /></a>
            <div className="product-row-main">
              <h3>{r.title}</h3>
              <div className="tags">
                <span className={`status-badge ${r.is_active ? 'status-confirmed' : 'status-cancelled'}`}>{r.is_active ? 'on the site' : 'hidden'}</span>
                {!!r.is_ai && <span className="status-badge status-shipped">made with AI</span>}
              </div>
            </div>
            <div className="admin-actions">
              <button type="button" className="btn btn-small btn-ghost" disabled={busy !== null || i === 0} aria-label={`Move ${r.title} up`} onClick={() => run(r, () => api.post(`/reels/${r.id}/move`, { up: true }))}>↑</button>
              <button type="button" className="btn btn-small btn-ghost" disabled={busy !== null || i === reels.length - 1} aria-label={`Move ${r.title} down`} onClick={() => run(r, () => api.post(`/reels/${r.id}/move`, { up: false }))}>↓</button>
              <button type="button" className="btn btn-small btn-ghost" disabled={busy !== null} onClick={() => rename(r)}>Rename</button>
              <button type="button" className="btn btn-small btn-ghost" disabled={busy !== null} onClick={() => run(r, () => api.put(`/reels/${r.id}`, { is_ai: !r.is_ai }))}>{r.is_ai ? 'Remove AI label' : 'Add AI label'}</button>
              <button type="button" className="btn btn-small btn-ghost" disabled={busy !== null} onClick={() => run(r, () => api.put(`/reels/${r.id}`, { is_active: !r.is_active }))}>{r.is_active ? 'Hide' : 'Show'}</button>
              <button type="button" className="btn btn-small btn-danger" disabled={busy !== null} onClick={() => remove(r)}>Delete</button>
            </div>
          </article>
        ))}
      </div>
    </AdminLayout>
  );
}
