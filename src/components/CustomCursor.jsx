import { useEffect, useRef } from 'react';
import gsap from 'gsap';

export default function CustomCursor() {
  const dotRef = useRef(null);
  const ringRef = useRef(null);

  useEffect(() => {
    if (window.innerWidth <= 768) return;
    const dot = dotRef.current;
    const ring = ringRef.current;
    if (!dot || !ring) return;

    const moveDot = gsap.quickTo(dot, 'left', { duration: 0.15, ease: 'power4.out' });
    const moveDotY = gsap.quickTo(dot, 'top', { duration: 0.15, ease: 'power4.out' });
    const moveRing = gsap.quickTo(ring, 'left', { duration: 0.25, ease: 'power4.out' });
    const moveRingY = gsap.quickTo(ring, 'top', { duration: 0.25, ease: 'power4.out' });

    const handleMouseMove = (e) => {
      moveDot(e.clientX - 4);
      moveDotY(e.clientY - 4);
      moveRing(e.clientX);
      moveRingY(e.clientY);
    };

    const handleMouseEnter = () => ring?.classList.add('hovering');
    const handleMouseLeave = () => ring?.classList.remove('hovering');

    window.addEventListener('mousemove', handleMouseMove);
    document.querySelectorAll('a,button,.service-card,.deal-card').forEach(el => {
      el.addEventListener('mouseenter', handleMouseEnter);
      el.addEventListener('mouseleave', handleMouseLeave);
    });

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      document.querySelectorAll('a,button,.service-card,.deal-card').forEach(el => {
        el.removeEventListener('mouseenter', handleMouseEnter);
        el.removeEventListener('mouseleave', handleMouseLeave);
      });
    };
  }, []);

  return (
    <>
      <div ref={dotRef} className="custom-cursor-dot" />
      <div ref={ringRef} className="custom-cursor-ring" />
    </>
  );
}
