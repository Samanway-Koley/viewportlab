import { useLayoutEffect, useRef, useState } from 'react';

const HIDDEN = { opacity: 0, transform: 'translate3d(0px, 0px, 0)', width: 0, height: 0 };

export function useSlidingIndicator(containerRef, dependency) {
  const [style, setStyle] = useState(HIDDEN);
  const placedContainer = useRef(null);

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;
    let disposed = false;
    let measureFrame = 0;
    let animationFrame = 0;

    const measure = (immediate = false) => {
      if (disposed) return;
      const active = container.querySelector('[data-slide-active="true"]');
      if (!active) {
        setStyle((previous) => previous.opacity ? { ...previous, opacity: 0 } : previous);
        return;
      }
      const bounds = container.getBoundingClientRect();
      const item = active.getBoundingClientRect();
      if (!bounds.width || !item.width || !item.height) return;

      // Absolute children use the padding box; include the container's scroll offset.
      const x = item.left - bounds.left - container.clientLeft + container.scrollLeft;
      const y = item.top - bounds.top - container.clientTop + container.scrollTop;
      const next = {
        opacity: 1,
        transform: `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`,
        width: `${item.width.toFixed(2)}px`,
        height: `${item.height.toFixed(2)}px`
      };

      if (placedContainer.current !== container || immediate) {
        placedContainer.current = container;
        setStyle((previous) =>
          previous.transform === next.transform && previous.width === next.width &&
          previous.height === next.height && previous.opacity === 1 ? previous : { ...next, transition: 'none' }
        );
        cancelAnimationFrame(animationFrame);
        animationFrame = requestAnimationFrame(() => {
          if (!disposed) setStyle((previous) => {
            if (!previous.transition) return previous;
            const { transition, ...rest } = previous;
            return rest;
          });
        });
      } else {
        setStyle((previous) =>
          previous.transform === next.transform && previous.width === next.width &&
          previous.height === next.height && previous.opacity === 1 ? previous : next
        );
      }
    };

    const scheduleMeasure = () => {
      cancelAnimationFrame(measureFrame);
      measureFrame = requestAnimationFrame(() => measure(true));
    };

    measure();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(scheduleMeasure);
    observer?.observe(container);
    container.querySelectorAll('[data-slide-active]').forEach((item) => observer?.observe(item));
    window.addEventListener('resize', scheduleMeasure);
    document.fonts?.ready.then(() => { if (!disposed) scheduleMeasure(); });

    return () => {
      disposed = true;
      observer?.disconnect();
      cancelAnimationFrame(measureFrame);
      cancelAnimationFrame(animationFrame);
      window.removeEventListener('resize', scheduleMeasure);
    };
  }, [containerRef, dependency]);

  return style;
}
