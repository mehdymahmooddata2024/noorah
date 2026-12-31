const TZ = { timeZone: 'Asia/Dhaka' };

export const money = (n) => `৳${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

export const dateTime = (d) =>
  new Date(d).toLocaleString('en-GB', { ...TZ, day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true });

// 01XXXXXXXXX -> WhatsApp chat link
export function waLink(phone, text = '') {
  const digits = String(phone || '').replace(/\D/g, '').replace(/^0/, '880');
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}

export function deliveryFee(subtotal, settings) {
  return subtotal >= settings.free_delivery_over ? 0 : settings.delivery_fee;
}
