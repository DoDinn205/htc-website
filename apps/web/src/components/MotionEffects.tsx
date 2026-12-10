'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

// Hiệu ứng chuyển động cho website công khai, không cần thư viện:
//  - hiện dần (scroll-reveal) các khối khi cuộn tới; chỉ ẩn các khối đang nằm dưới màn hình lúc tải,
//    nên nếu JS lỗi hoặc người dùng chọn "giảm chuyển động" thì nội dung vẫn hiện bình thường;
//  - đếm số ở khối thống kê; thanh tiến độ cuộn; header đổ bóng khi cuộn;
//  - parallax ảnh hero, nghiêng nhẹ thẻ dự án khi rê chuột, gợn sóng khi bấm nút, nút "lên đầu trang".
const REVEAL = [
  '.section-heading', '.page-title', '.about__text', '.about__media', '.about__highlights li',
  '.cards > li', '.stats__item', '.cta__inner', '.cta-box', '.project-detail__cover',
  '.project-detail__text', '.facts', '.gallery > *', '.timeline > *', '.contact-info', '.contact-form',
].join(',');

const COUNT = /^([^\d-]*)(\d[\d.,]*)(.*)$/;

function countUp(element: HTMLElement) {
  const original = element.textContent ?? '';
  const match = COUNT.exec(original.trim());

  if (!match) return;

  const [, prefix, rawNumber, suffix] = match;
  const digits = rawNumber.replace(/[.,]/g, '');
  const target = Number(digits);

  // Chỉ đếm với số nguyên đơn giản (ví dụ 250, 1.200, 15+); số thập phân giữ nguyên để không sai lệch
  if (!Number.isFinite(target) || /[.,]\d{1,2}$/.test(rawNumber) || target === 0) return;

  const separator = rawNumber.includes('.') ? '.' : rawNumber.includes(',') ? ',' : '';
  const format = (value: number) => (separator ? value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, separator) : String(value));
  const duration = 1400;
  const start = performance.now();

  const tick = (now: number) => {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);

    element.textContent = `${prefix}${format(Math.round(target * eased))}${suffix}`;

    if (progress < 1) requestAnimationFrame(tick);
    else element.textContent = original;
  };

  element.textContent = `${prefix}${format(0)}${suffix}`;
  requestAnimationFrame(tick);
}

export function MotionEffects() {
  const pathname = usePathname();
  const bar = useRef<HTMLDivElement>(null);
  const [showTop, setShowTop] = useState(false);
  const english = pathname?.split('/')[1] === 'en';

  useEffect(() => {
    const header = document.querySelector<HTMLElement>('.site-header');
    const hero = document.querySelector<HTMLElement>('.hero');
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame = 0;

    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const y = window.scrollY;

      header?.classList.toggle('is-scrolled', y > 8);
      setShowTop(y > 700);

      // Parallax: ảnh nền hero trôi chậm hơn nội dung (giới hạn để không lộ mép ảnh)
      if (hero && !calm) {
        const limit = hero.offsetHeight * 0.12;
        hero.style.setProperty('--py', String(Math.min(y * 0.18, limit)));
      }

      if (bar.current) bar.current.style.transform = `scaleX(${max > 0 ? Math.min(y / max, 1) : 0})`;
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [pathname]);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;

          const element = entry.target as HTMLElement;

          element.classList.add('is-in');
          observer.unobserve(element);

          if (element.matches('.stats__item')) {
            const value = element.querySelector<HTMLElement>('dd');
            if (value) countUp(value);
          }
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -6% 0px' },
    );

    const tagged: HTMLElement[] = [];

    document.querySelectorAll<HTMLElement>(REVEAL).forEach((element) => {
      // Khối đã nằm trong màn hình lúc tải: để nguyên, không ẩn (tránh nháy)
      if (element.getBoundingClientRect().top < window.innerHeight * 0.9) return;

      const siblings = element.parentElement ? Array.from(element.parentElement.children) : [];
      const index = Math.min(siblings.indexOf(element), 5);

      element.setAttribute('data-reveal', element.matches('.about__text') ? 'left' : element.matches('.about__media') ? 'media' : 'up');
      element.style.setProperty('--i', String(index));
      tagged.push(element);
      observer.observe(element);
    });

    return () => {
      observer.disconnect();
      tagged.forEach((element) => {
        element.removeAttribute('data-reveal');
        element.classList.remove('is-in');
        element.style.removeProperty('--i');
      });
    };
  }, [pathname]);

  // Hiệu ứng theo con trỏ (thiết bị chuột): nghiêng thẻ dự án; gợn sóng khi bấm nút
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    const onMove = (event: PointerEvent) => {
      const card = (event.target as Element | null)?.closest<HTMLElement>('.project-card');

      if (!card) return;

      const box = card.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width - 0.5;
      const y = (event.clientY - box.top) / box.height - 0.5;

      card.style.setProperty('--ry', `${(x * 6).toFixed(2)}deg`);
      card.style.setProperty('--rx', `${(-y * 6).toFixed(2)}deg`);
    };

    const onLeave = (event: PointerEvent) => {
      const card = (event.target as Element | null)?.closest<HTMLElement>('.project-card');

      card?.style.removeProperty('--rx');
      card?.style.removeProperty('--ry');
    };

    const onClick = (event: MouseEvent) => {
      const button = (event.target as Element | null)?.closest<HTMLElement>('.btn');

      if (!button || (button as HTMLButtonElement).disabled) return;

      const box = button.getBoundingClientRect();
      const size = Math.max(box.width, box.height) * 2;
      const ripple = document.createElement('span');

      ripple.className = 'ripple';
      ripple.style.width = ripple.style.height = `${size}px`;
      ripple.style.left = `${event.clientX - box.left - size / 2}px`;
      ripple.style.top = `${event.clientY - box.top - size / 2}px`;
      ripple.addEventListener('animationend', () => ripple.remove());
      button.appendChild(ripple);
    };

    if (fine) {
      document.addEventListener('pointermove', onMove, { passive: true });
      document.addEventListener('pointerout', onLeave, { passive: true });
    }

    document.addEventListener('click', onClick);

    return () => {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerout', onLeave);
      document.removeEventListener('click', onClick);
    };
  }, []);

  const toTop = () => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
  };

  return (
    <>
      <div ref={bar} className="scroll-progress" aria-hidden="true" />
      <button
        type="button"
        className={`to-top${showTop ? ' is-visible' : ''}`}
        onClick={toTop}
        aria-label={english ? 'Back to top' : 'Lên đầu trang'}
        tabIndex={showTop ? 0 : -1}
      >
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
    </>
  );
}
