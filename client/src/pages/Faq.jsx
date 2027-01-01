import { useState } from 'react';
import { useSettings } from '../context/SettingsContext';

const FAQ_GROUPS = [
  {
    title: 'Ordering & Delivery',
    items: [
      {
        q: 'How do I order?',
        a: 'Add items to your cart and check out directly on the site, or message us on WhatsApp if you\'d rather chat first. Both work the same way behind the scenes.'
      },
      {
        q: 'Can I pay after I receive it?',
        a: 'Yes — Cash on Delivery is available nationwide. If you pay via bKash or Nagad instead, send the payment and add your transaction ID at checkout.'
      },
      {
        q: 'What does delivery cost?',
        a: 'A flat ৳{fee} delivery fee applies, and it\'s free on orders of ৳{free} or more.'
      },
      {
        q: 'How long does delivery take?',
        a: 'Dhaka orders typically arrive within 1–2 days. Outside Dhaka, expect 3–5 days depending on the courier\'s reach in your district.'
      },
      {
        q: 'What does this site record when I visit?',
        a: 'We count which pages are opened, for how long, the type of device and the site you came from, so we can improve the shop. We do not save your IP address and we use no advertising trackers. If you place an order, that visit is linked to your order. Visit records are deleted after 180 days.'
      }
    ]
  },
  {
    title: 'Products & Authenticity',
    items: [
      {
        q: 'Is this perfume oil, or an alcohol-based spray?',
        a: 'We sell both. Everything under Perfume Sprays is an Eau de Parfum spray and contains alcohol. All our other perfumes are oil-based with no alcohol, and the scent opens over a minute or two as the oil warms on your skin.'
      },
      {
        q: 'Why are some scents priced higher than others?',
        a: 'Oud and rose concentrates cost significantly more to source than musk or citrus bases, so the per-ml price reflects that real difference in raw material cost, not an arbitrary markup.'
      },
      {
        q: 'Do bottles have manufacture and expiry dates?',
        a: 'Yes — every bottle is dated and batch-labelled, the same way the original shop counter this brand grew out of has always done it.'
      },
      {
        q: 'Can I try a scent before committing to a full bottle?',
        a: 'That\'s exactly what the 3ml Traveler size is for. Try it, and if you love it, the 6ml or 12ml sizes work out cheaper per millilitre.'
      }
    ]
  },
  {
    title: 'Using Your Perfume',
    items: [
      {
        q: 'How do I apply it?',
        a: 'Dab — don\'t rub — a small amount onto pulse points: wrists, neck, behind the ears. Rubbing wrists together can actually break down the top notes faster.'
      },
      {
        q: 'How long does the scent last?',
        a: 'Oil-based perfume generally lasts longer on skin than alcohol sprays since it evaporates more slowly. Exact longevity still varies by blend — ouds and muskier notes tend to last longest.'
      },
      {
        q: 'How should I store it?',
        a: 'Keep the bottle away from direct sunlight and heat. Like any concentrated oil, it holds up best somewhere cool and dark.'
      }
    ]
  }
];

function FaqItem({ q, a }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="faq-item">
      <button className="faq-question" onClick={() => setOpen((v) => !v)}>
        {q}
        <span className="faq-icon">{open ? '−' : '+'}</span>
      </button>
      {open && <div className="faq-answer">{a}</div>}
    </div>
  );
}

export default function Faq() {
  const { settings } = useSettings();
  const fill = (text) => text.replace('{fee}', settings.delivery_fee).replace('{free}', settings.free_delivery_over);
  return (
    <div className="page container" style={{ maxWidth: 760 }}>
      <div className="section-head">
        <span className="eyebrow">FAQ</span>
        <h2>Questions People Ask Us</h2>
        <p>If yours isn't here, message us on WhatsApp and we'll answer properly.</p>
      </div>

      {FAQ_GROUPS.map((group) => (
        <div className="faq-group" key={group.title}>
          <h3>{group.title}</h3>
          {group.items.map((item) => (
            <FaqItem key={item.q} q={item.q} a={fill(item.a)} />
          ))}
        </div>
      ))}
    </div>
  );
}
