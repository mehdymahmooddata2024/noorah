import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

const PRESSABLE = 'a, button, select, summary, label, [role="button"], .size-option, .payment-option';
const REVEAL = '.section-head, .card, .step-card, .compare-card, .reel, .trust-item, .about-photo, .about-gallery img, .navy-frame, .faq-item';
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Cursor circle, tap sparkle and scroll animations for the shop pages.
// It only decorates: nothing here catches clicks, and the page works the same without it.
export default function Effects() {
  const ring = useRef(null);
  const glow = useRef(null);
  const inAdmin = useLocation().pathname.startsWith('/admin');

  // The gradient circle that follows the mouse and grows over anything you can press
  useEffect(() => {
    if (inAdmin || calm() || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return undefined;
    const to = { x: 0, y: 0 };
    const at = [{ el: ring.current, x: 0, y: 0, speed: 0.28 }, { el: glow.current, x: 0, y: 0, speed: 0.12 }];
    let frame = 0;
    let seen = false;

    function draw() {
      let moving = false;
      for (const c of at) {
        c.x += (to.x - c.x) * c.speed;
        c.y += (to.y - c.y) * c.speed;
        if (Math.abs(to.x - c.x) + Math.abs(to.y - c.y) > 0.3) moving = true;
        c.el.style.transform = `translate3d(${c.x}px, ${c.y}px, 0)`;
      }
      frame = moving ? requestAnimationFrame(draw) : 0;
    }
    function move(e) {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      to.x = e.clientX;
      to.y = e.clientY;
      if (!seen) {
        seen = true;
        for (const c of at) { c.x = to.x; c.y = to.y; c.el.dataset.show = 'yes'; }
      }
      const press = Boolean(e.target.closest?.(PRESSABLE));
      for (const c of at) c.el.dataset.press = press ? 'yes' : 'no';
      if (!frame) frame = requestAnimationFrame(draw);
    }
    function hide() {
      seen = false;
      for (const c of at) c.el.dataset.show = 'no';
    }
    const down = () => { ring.current.dataset.down = 'yes'; };
    const up = () => { ring.current.dataset.down = 'no'; };

    document.addEventListener('pointermove', move, { passive: true });
    document.documentElement.addEventListener('mouseleave', hide);
    document.addEventListener('pointerdown', down);
    document.addEventListener('pointerup', up);
    return () => {
      cancelAnimationFrame(frame);
      hide();
      document.removeEventListener('pointermove', move);
      document.documentElement.removeEventListener('mouseleave', hide);
      document.removeEventListener('pointerdown', down);
      document.removeEventListener('pointerup', up);
    };
  }, [inAdmin]);

  // A burst of gold where a button or link is pressed, on phones too
  useEffect(() => {
    if (inAdmin || calm()) return undefined;
    function burst(e) {
      if (!e.target.closest?.(PRESSABLE) || (e.clientX === 0 && e.clientY === 0)) return;
      const box = document.createElement('span');
      box.className = 'burst';
      box.setAttribute('aria-hidden', 'true');
      box.style.left = `${e.clientX}px`;
      box.style.top = `${e.clientY}px`;
      for (let i = 0; i < 8; i += 1) {
        const dot = document.createElement('i');
        dot.style.setProperty('--turn', `${i * 45}deg`);
        box.append(dot);
      }
      document.body.append(box);
      setTimeout(() => box.remove(), 700);
    }
    document.addEventListener('click', burst);
    return () => document.removeEventListener('click', burst);
  }, [inAdmin]);

  // Cards and headings rise into view. Only things still below the screen are hidden first.
  useEffect(() => {
    if (inAdmin || calm() || !('IntersectionObserver' in window)) return undefined;
    const known = new WeakSet();
    const show = (el) => {
      el.dataset.reveal = 'in';
      setTimeout(() => { delete el.dataset.reveal; el.style.removeProperty('--wait'); }, 1300);
    };
    const watcher = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        watcher.unobserve(entry.target);
        show(entry.target);
      }
    }, { rootMargin: '0px 120px -6% 120px' });

    function scan() {
      for (const el of document.querySelectorAll(REVEAL)) {
        if (known.has(el)) continue;
        known.add(el);
        if (el.getBoundingClientRect().top < window.innerHeight || el.closest('.reel-strip, .checkout-layout')) continue;
        el.style.setProperty('--wait', `${([...el.parentElement.children].indexOf(el) % 4) * 90}ms`);
        el.dataset.reveal = 'wait';
        watcher.observe(el);
      }
    }
    let queued = 0;
    const changes = new MutationObserver(() => {
      if (!queued) queued = requestAnimationFrame(() => { queued = 0; scan(); });
    });
    scan();
    changes.observe(document.getElementById('root'), { childList: true, subtree: true });
    return () => {
      cancelAnimationFrame(queued);
      changes.disconnect();
      watcher.disconnect();
      for (const el of document.querySelectorAll('[data-reveal]')) delete el.dataset.reveal;
    };
  }, [inAdmin]);

  if (inAdmin) return <><span ref={glow} hidden /><span ref={ring} hidden /></>;
  return (
    <>
      <span ref={glow} className="cursor-glow" aria-hidden="true"><i /></span>
      <span ref={ring} className="cursor-ring" aria-hidden="true"><i /></span>
    </>
  );
}
