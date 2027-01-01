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

// The size to show first: the usual one, or the first that is still in stock
export function bestSize(sizes = []) {
  const usual = sizes.find((s) => s.is_default) || sizes[0];
  return usual?.sold_out ? sizes.find((s) => !s.sold_out) || usual : usual;
}

// The picture to show for a perfume: its own photo from the admin panel first, then a bottle
// with its name on the label, and for the others the same bottle with no name on it.
const NAMED_BOTTLES = ['shahi-oud', 'musk-al-kaaba', 'white-oudh'];
export const photoOf = (product) =>
  product.image_url || `/images/oils/${NAMED_BOTTLES.includes(product.slug) ? product.slug : 'bottle'}.jpg`;

export const cartItem = (product, size, quantity = 1) => ({
  product_id: product.id, size_id: size.id, product_name: product.name, ml: size.ml,
  label: size.label, unit_price: Number(size.price), quantity, image: photoOf(product), slug: product.slug
});
