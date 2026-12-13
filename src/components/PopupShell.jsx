import React, { useEffect, useMemo, useRef, useState } from 'react';
import { openViewportWindow } from '../services/popout';
import { SANDBOX_POLICIES } from '../services/urlValidation';

const buttonStyle = (active = false) => ({
  border: `1px solid ${active ? '#7b9cff' : '#424958'}`,
  background: active ? '#293753' : '#222834',
  color: '#f5f6fa',
  borderRadius: 7,
  padding: '7px 10px',
  cursor: 'pointer',
  fontSize: 12,
  fontWeight: 600,
  whiteSpace: 'nowrap'
});

export function PopupShell() {
  const params = useMemo(() => new URLSearchParams(window.location.search), []);
  const url = params.get('url') || '';
  const label = params.get('label') || 'Viewport Lab';
  const sandboxMode = params.get('sandbox') === 'compatible' ? 'compatible' : 'standard';
  const [size, setSize] = useState({ w: Math.max(100, Number(params.get('w')) || 390), h: Math.max(100, Number(params.get('h')) || 844) });
  const [mode, setMode] = useState('exact');
  const [box, setBox] = useState({ w: window.innerWidth, h: window.innerHeight - 62 });
  const [scale, setScale] = useState(1);
  const hostRef = useRef(null);

  useEffect(() => {
    const el = hostRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(([entry]) => {
      if (entry) setBox({ w: entry.contentRect.width, h: entry.contentRect.height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const onResize = () => setBox({ w: window.innerWidth, h: Math.max(1, window.innerHeight - 62) });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const fittedScale = Math.max(0.01, Math.min(box.w / size.w, box.h / size.h, 1));
  useEffect(() => setScale(mode === 'fit' ? fittedScale : 1), [mode, fittedScale]);

  const fitPopup = () => {
    setMode('fit');
    try {
      const chromeW = Math.max(0, window.outerWidth - window.innerWidth);
      const chromeH = Math.max(0, window.outerHeight - window.innerHeight);
      window.resizeTo(Math.min(size.w + chromeW, screen.availWidth), Math.min(size.h + chromeH + 62, screen.availHeight));
    } catch { /* Some browsers disallow script-controlled popup resizing. */ }
  };

  const rotate = () => {
    setSize((current) => ({ w: current.h, h: current.w }));
    setMode('fit');
  };

  const directOpen = () => {
    const result = openViewportWindow(url, size.w, size.h, `${label} direct`);
    if (!result.ok) setStatus('The browser blocked the new window. Allow pop-ups for this site and try again.');
    else setStatus('Opened the target as a top-level page. Its usable CSS viewport is approximate because browser chrome varies.');
  };

  const [status, setStatus] = useState('');
  const scaledW = Math.round(size.w * scale);
  const scaledH = Math.round(size.h * scale);

  return <main style={{ width: '100vw', height: '100dvh', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', background: '#10131a', color: '#f4f6fb', font: '13px system-ui, sans-serif', overflow: 'hidden' }}>
    <header style={{ minHeight: 58, boxSizing: 'border-box', padding: '7px 10px', display: 'flex', gap: 7, alignItems: 'center', flexWrap: 'wrap', borderBottom: '1px solid #333a48', background: '#191e28' }}>
      <strong style={{ minWidth: 0, maxWidth: '100%', marginRight: 3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={`${label} · ${size.w} × ${size.h} CSS px`}>{label} · {size.w} × {size.h}</strong>
      <button type="button" onClick={fitPopup} style={buttonStyle(mode === 'fit')}>Fit to popup</button>
      <button type="button" onClick={() => setMode('exact')} style={buttonStyle(mode === 'exact')}>Exact size</button>
      <button type="button" onClick={rotate} style={buttonStyle(false)} title="Swap viewport width and height">Rotate</button>
      <button type="button" onClick={directOpen} style={{ ...buttonStyle(false), borderColor: '#4c9a72' }}>Open site directly</button>
      <span style={{ flex: '1 1 100%', minWidth: 0, opacity: .72, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 11 }} title={url}>{url || 'No target URL was supplied.'}</span>
    </header>
    {status && <div role="status" style={{ padding: '6px 10px', color: '#cbd5e1', background: '#202633', fontSize: 11 }}>{status}</div>}
    <section ref={hostRef} style={{ flex: 1, minHeight: 0, overflow: mode === 'exact' ? 'auto' : 'hidden', display: mode === 'fit' ? 'grid' : 'block', placeItems: 'center', background: '#0b0e13' }}>
      {!url ? <div style={{ padding: 24, textAlign: 'center', color: '#cbd5e1' }}>No target URL was supplied. Close this window and launch the viewport popup from a preview card.</div> : mode === 'exact' ? <iframe key={`${size.w}x${size.h}-${sandboxMode}`} title={`Exact ${size.w} by ${size.h} CSS pixel viewport`} src={url} style={{ display: 'block', width: size.w, height: size.h, border: 0, flexShrink: 0, background: 'white' }} sandbox={SANDBOX_POLICIES[sandboxMode]} referrerPolicy="strict-origin-when-cross-origin" /> : <div style={{ width: scaledW, height: scaledH, position: 'relative', overflow: 'hidden', flexShrink: 0, background: 'white' }}><iframe key={`${size.w}x${size.h}-${sandboxMode}`} title={`Fitted ${size.w} by ${size.h} CSS pixel viewport`} src={url} style={{ position: 'absolute', left: 0, top: 0, width: size.w, height: size.h, border: 0, transform: `scale(${scale})`, transformOrigin: 'top left', background: 'white' }} sandbox={SANDBOX_POLICIES[sandboxMode]} referrerPolicy="strict-origin-when-cross-origin" /></div>}
    </section>
    <footer style={{ padding: '5px 10px', borderTop: '1px solid #333a48', color: '#9ca3af', background: '#191e28', fontSize: 10, lineHeight: 1.35 }}>
      Fit scales the page to this window; Exact size uses the requested CSS dimensions and may scroll. Browser chrome and screen limits affect visible size. Sites may refuse iframe embedding; sandbox changes cannot override X-Frame-Options or CSP frame-ancestors. Use “Open site directly” when embedding is refused.
    </footer>
  </main>;
}
