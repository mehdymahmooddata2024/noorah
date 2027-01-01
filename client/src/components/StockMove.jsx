import { useState } from 'react';
import { ACTIONS } from '../stock';

const TEXT = {
  add: { title: 'Stock in', why: 'Why is it coming in?', note: 'Supplier or invoice number (optional)', save: 'Save stock in', done: 'added to stock' },
  remove: { title: 'Issue stock', why: 'Why is it going out?', note: 'Given to, or a note (optional)', save: 'Save issue', done: 'issued from stock' }
};
const emptyLine = (key) => ({ key, size_id: '', amount: '' });

// Bottles coming in or going out, several perfumes at once. It saves all lines or none.
export default function StockMove({ kind, rows, saving, onSave, onClose }) {
  const text = TEXT[kind];
  const reasons = ACTIONS.filter((a) => a.action === kind);
  const [reason, setReason] = useState(reasons[0].id);
  const [note, setNote] = useState('');
  const [lines, setLines] = useState([emptyLine(1)]);

  const choices = kind === 'add' ? rows : rows.filter((r) => r.stock > 0);
  const groups = [...new Set(choices.map((r) => r.category_name))];
  const sizeOf = (line) => rows.find((r) => r.id === Number(line.size_id));
  const bottles = lines.reduce((sum, l) => sum + (Number(l.amount) || 0), 0);
  const change = (key, values) => setLines(lines.map((l) => (l.key === key ? { ...l, ...values } : l)));

  function submit(e) {
    e.preventDefault();
    onSave(
      lines.map((l) => ({ size_id: Number(l.size_id), action: kind, reason, amount: Number(l.amount), note })),
      `${bottles} bottle${bottles === 1 ? '' : 's'} ${text.done}.`
    );
  }

  return (
    <section className="card admin-card">
      <div className="card-head"><h3>{text.title}</h3><button type="button" className="btn btn-small btn-ghost" onClick={onClose}>Close</button></div>
      {choices.length === 0 ? <p>There are no counted bottles to issue. Add stock or count it first.</p> : (
        <form onSubmit={submit}>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="move-why">{text.why}</label>
              <select id="move-why" value={reason} onChange={(e) => setReason(e.target.value)}>
                {reasons.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="move-note">{text.note}</label>
              <input id="move-note" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} />
            </div>
          </div>
          {lines.map((l, i) => {
            const size = sizeOf(l);
            return (
              <div key={l.key} className="move-line">
                <div className="field">
                  <label htmlFor={`move-size-${l.key}`}>Perfume {i + 1}</label>
                  <select id={`move-size-${l.key}`} required value={l.size_id} onChange={(e) => change(l.key, { size_id: e.target.value })}>
                    <option value="">Choose a perfume and size</option>
                    {groups.map((g) => (
                      <optgroup key={g} label={choices.find((r) => r.category_name === g).is_spray ? g : `Attar: ${g}`}>
                        {choices.filter((r) => r.category_name === g).map((r) => (
                          <option key={r.id} value={r.id} disabled={lines.some((o) => o.key !== l.key && Number(o.size_id) === r.id)}>
                            {r.name} {r.ml}ml ({r.stock === null ? 'not counted' : `${r.stock} in stock`})
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor={`move-amount-${l.key}`}>Bottles</label>
                  <input
                    id={`move-amount-${l.key}`} type="number" inputMode="numeric" min="1" max={kind === 'remove' && size ? size.stock : 100000} step="1" required
                    value={l.amount} onChange={(e) => change(l.key, { amount: e.target.value })}
                  />
                </div>
                <button type="button" className="btn btn-small btn-ghost" disabled={lines.length === 1} aria-label={`Remove line ${i + 1}`} onClick={() => setLines(lines.filter((o) => o.key !== l.key))}>Remove</button>
                {size && size.stock === null && <small>Not counted yet: its stock will start at the number you type here. If you already have some, include them.</small>}
              </div>
            );
          })}
          <div className="admin-actions">
            <button type="button" className="btn btn-small btn-ghost" disabled={lines.length >= choices.length} onClick={() => setLines([...lines, emptyLine(Math.max(...lines.map((l) => l.key)) + 1)])}>+ Add another perfume</button>
            <button className="btn btn-small btn-solid" disabled={saving}>{saving ? 'Saving…' : `${text.save}${bottles > 0 ? ` (${bottles})` : ''}`}</button>
          </div>
        </form>
      )}
    </section>
  );
}
