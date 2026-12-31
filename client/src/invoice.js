import { dateTime, money } from './format';

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function printInvoice(o) {
  const win = window.open('', '_blank', 'width=760,height=900');
  if (!win) {
    window.alert('Your browser blocked the invoice window. Please allow pop-ups for this site.');
    return;
  }
  const rows = o.items
    .map((i) => `<tr><td>${esc(i.product_name)}</td><td>${esc(i.size_ml)}ml</td><td>${esc(i.quantity)}</td><td>${money(i.unit_price)}</td><td>${money(i.line_total)}</td></tr>`)
    .join('');
  const pay = { cod: 'Cash on delivery', bkash: 'bKash', nagad: 'Nagad' }[o.payment_method];
  win.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(o.order_number)}</title><style>
    body{font:15px/1.5 system-ui,sans-serif;color:#1b2740;margin:40px}h1{font:600 30px Georgia,serif;color:#14305c;margin:0}
    .top{display:flex;justify-content:space-between;border-bottom:2px solid #14305c;padding-bottom:16px;margin-bottom:20px}
    .top div:last-child{text-align:right}table{width:100%;border-collapse:collapse;margin:20px 0}
    td,th{padding:9px 6px;border-bottom:1px solid #d3deed;text-align:left}td:last-child,th:last-child{text-align:right}
    .sum{margin-left:auto;width:250px}.sum p{display:flex;justify-content:space-between;margin:6px 0}.sum .t{font-weight:700;font-size:18px}
  </style></head><body>
    <div class="top"><div><h1>Noorah</h1>Perfume of Light</div><div><strong>Invoice ${esc(o.order_number)}</strong><br>${dateTime(o.created_at)}</div></div>
    <p><strong>${esc(o.customer_name)}</strong><br>${esc(o.address)}, ${esc(o.city)}<br>${esc(o.phone)}</p>
    <table><tr><th>Item</th><th>Size</th><th>Qty</th><th>Price</th><th>Total</th></tr>${rows}</table>
    <div class="sum"><p><span>Subtotal</span><span>${money(o.subtotal)}</span></p><p><span>Delivery</span><span>${o.delivery_fee > 0 ? money(o.delivery_fee) : 'Free'}</span></p><p class="t"><span>Total</span><span>${money(o.total)}</span></p></div>
    <p>Payment: ${pay}</p><p>Thank you for choosing Noorah.</p></body></html>`);
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 300);
}
