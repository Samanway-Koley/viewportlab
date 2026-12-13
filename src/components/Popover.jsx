import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

/** Render above clipping containers, flip vertically, and stay within the visible viewport. */
export function Popover({
  open,
  anchorRef,
  onClose,
  children,
  width = 280,
  align = 'end',
  boundaryRef,
  className = '',
  role = 'menu',
  label,
  id
}) {
  const panelRef = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const [position, setPosition] = useState({ visibility: 'hidden' });

  useLayoutEffect(() => {
    if (!open) return undefined;
    let frame = 0;
    const place = () => {
      const anchor = anchorRef.current;
      const panel = panelRef.current;
      if (!anchor || !panel) return;
      const viewport = window.visualViewport;
      const viewportLeft = viewport?.offsetLeft || 0;
      const viewportTop = viewport?.offsetTop || 0;
      const viewportWidth = viewport?.width || document.documentElement.clientWidth;
      const viewportHeight = viewport?.height || window.innerHeight;
      const margin = 8;
      const gap = 6;
      const anchorBounds = anchor.getBoundingClientRect();
      // Keep popovers attached to a narrow container inside that container's width.
      const boundary = boundaryRef?.current?.getBoundingClientRect();
      const minLeft = Math.max(viewportLeft + margin, boundary ? boundary.left + margin : 0);
      const maxRight = Math.min(
        viewportLeft + viewportWidth - margin,
        boundary ? boundary.right - margin : viewportLeft + viewportWidth - margin
      );
      const availableWidth = Math.max(160, maxRight - minLeft);
      const panelWidth = Math.min(width, availableWidth);
      const left = Math.max(minLeft, Math.min(
        align === 'start' ? anchorBounds.left : anchorBounds.right - panelWidth,
        maxRight - panelWidth
      ));
      const below = viewportTop + viewportHeight - anchorBounds.bottom - gap - margin;
      const above = anchorBounds.top - viewportTop - gap - margin;
      const desiredHeight = panel.scrollHeight + 2;
      const placeBelow = below >= Math.min(desiredHeight, 240) || below >= above;
      const maxHeight = Math.max(0, Math.min(
        placeBelow ? below : above,
        viewportHeight - margin * 2
      ));
      const height = Math.min(desiredHeight, maxHeight);
      const top = Math.max(viewportTop + margin, Math.min(
        placeBelow ? anchorBounds.bottom + gap : anchorBounds.top - gap - height,
        viewportTop + viewportHeight - height - margin
      ));
      const next = { left, top, width: panelWidth, maxHeight, visibility: 'visible' };
      setPosition((previous) => Object.keys(next).every((key) => previous[key] === next[key]) ? previous : next);
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(place);
    };
    place();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(schedule);
    if (panelRef.current) observer?.observe(panelRef.current);
    if (anchorRef.current) observer?.observe(anchorRef.current);
    const handleScroll = (event) => {
      if (!panelRef.current?.contains(event.target)) schedule();
    };
    window.addEventListener('scroll', handleScroll, true);
    window.addEventListener('resize', schedule);
    window.visualViewport?.addEventListener('resize', schedule);
    window.visualViewport?.addEventListener('scroll', schedule);
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('resize', schedule);
      window.visualViewport?.removeEventListener('resize', schedule);
      window.visualViewport?.removeEventListener('scroll', schedule);
    };
  }, [open, anchorRef, align, width, boundaryRef]);

  useEffect(() => {
    if (!open) return undefined;
    const dismissOutside = (event) => {
      if (!panelRef.current?.contains(event.target) && !anchorRef.current?.contains(event.target)) {
        closeRef.current();
      }
    };
    const escape = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeRef.current();
        anchorRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', dismissOutside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', dismissOutside);
      document.removeEventListener('keydown', escape);
    };
  }, [open, anchorRef]);

  if (!open) return null;

  return createPortal(
    <div
      id={id}
      ref={panelRef}
      role={role}
      aria-label={label}
      className={`floating-popover ${className}`}
      style={position}
      onKeyDown={(event) => {
        if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
        if (/INPUT|TEXTAREA|SELECT/.test(event.target.tagName)) return;
        const controls = [...panelRef.current.querySelectorAll('button:not(:disabled), a[href]')];
        if (!controls.length) return;
        event.preventDefault();
        const current = controls.indexOf(document.activeElement);
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? controls.length - 1
          : (current + (event.key === 'ArrowUp' ? -1 : 1) + controls.length) % controls.length;
        controls[next].focus();
      }}
    >
      {children}
    </div>,
    document.body
  );
}