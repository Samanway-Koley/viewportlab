import React, { memo, useState, useEffect, useRef, useMemo } from 'react';
import { RotateCw, ExternalLink, Trash2, MoreVertical, ArrowLeftRight, Maximize2, Copy, Pause, Play, Edit3, Undo2, HelpCircle, Check, AppWindow, ShieldOff, Lock, X } from '../icons';
import { getEmbeddingRestrictionNotice, isMixedContentBlocked, SANDBOX_POLICIES } from '../services/urlValidation';
import { openViewportToolsWindow, openViewportWindow } from '../services/popout';
import { Popover } from './Popover';
import { analyzeTargetUrl, getYouTubeEmbedUrl, deviceChassis } from '../services/preflight';
import { getMockupFrame, getMockupGeometry, getMockupFrameUrl, MOCKUP_FRAMES, getMockupCategoryLabel } from '../services/mockupFrames';

export const PreviewCard = memo(function PreviewCard({
  item, targetUrl, targetInfo, sandboxMode = 'standard', layout, scaleMode, zoom, pauseOffscreen,
  globalReloadNonce, onReload, onRemove, onRotate, onRestoreOriginal, onUpdateDimensions,
  onDuplicate, onTogglePause, onFocusCard, onUpdateMockup, framesOn = true, notify
}) {
  const cardRef = useRef(null);
  const stageRef = useRef(null);
  const menuButtonRef = useRef(null);
  const iframeRef = useRef(null);
  const loadTimerRef = useRef(null);
  const [containerWidth, setContainerWidth] = useState(420);
  const [hasEnteredView, setHasEnteredView] = useState(false);
  const [isNearViewport, setIsNearViewport] = useState(true);
  const [isLoading, setIsLoading] = useState(Boolean(targetUrl));
  const [loadState, setLoadState] = useState('loading');
  const [menuOpen, setMenuOpen] = useState(false);
  const [mockupPickerOpen, setMockupPickerOpen] = useState(false);
  const [editingDims, setEditingDims] = useState(false);
  const [draftW, setDraftW] = useState(String(item.width));
  const [draftH, setDraftH] = useState(String(item.height));
  const [showHelp, setShowHelp] = useState(false);
  const [forceLoad, setForceLoad] = useState(false);
  const [frameUrlOverride, setFrameUrlOverride] = useState('');
  const [overflowAlert, setOverflowAlert] = useState(false);
  const frameOn = framesOn !== false;

  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    let raf = 0;
    const ro = new ResizeObserver(([entry]) => {
      if (!entry) return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => setContainerWidth(Math.max(180, Math.floor(entry.contentRect.width))));
    });
    ro.observe(el);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [layout]);

  useEffect(() => {
    const el = cardRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') { setHasEnteredView(true); setIsNearViewport(true); return undefined; }
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry) return;
      if (entry.isIntersecting) { setHasEnteredView(true); setIsNearViewport(true); }
      else setIsNearViewport(false);
    }, { rootMargin: '420px 250px' });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    setIsLoading(Boolean(targetUrl));
    setLoadState(targetUrl ? 'loading' : 'blocked');
    setOverflowAlert(false);
    if (loadTimerRef.current) clearTimeout(loadTimerRef.current);
    return () => { if (loadTimerRef.current) clearTimeout(loadTimerRef.current); };
  }, [targetUrl, item.reloadNonce, globalReloadNonce, forceLoad, sandboxMode]);
  useEffect(() => { setForceLoad(false); setFrameUrlOverride(''); setShowHelp(false); }, [targetUrl]);
  useEffect(() => { setDraftW(String(item.width)); setDraftH(String(item.height)); }, [item.width, item.height]);

  const mixedBlocked = useMemo(() => isMixedContentBlocked(targetInfo), [targetUrl]);
  const knownRefusal = useMemo(() => getEmbeddingRestrictionNotice(targetInfo), [targetUrl]);
  const analysis = useMemo(() => analyzeTargetUrl(targetInfo), [targetUrl]);
  const embedUrl = useMemo(() => getYouTubeEmbedUrl(targetUrl), [targetUrl]);
  const chassis = useMemo(() => deviceChassis(item), [item]);
  const mockup = useMemo(() => getMockupFrame(item), [item]);
  const activeMockup = frameOn ? mockup : null;
  const mockupGeometry = activeMockup ? getMockupGeometry(activeMockup, item) : null;
  const baseBezel = frameOn && !activeMockup ? chassis.bezelWidth : 0;
  const outerEquivalentWidth = mockupGeometry
    ? mockupGeometry.width * item.width / Math.max(1, mockupGeometry.screen.width)
    : item.width + baseBezel * 2;
  const blockedReason = mixedBlocked && !forceLoad ? 'mixed' : knownRefusal && !forceLoad ? 'refuses' : null;
  const isOffscreenPaused = pauseOffscreen && hasEnteredView && !isNearViewport && layout !== 'focus';
  const shouldRenderIframe = Boolean(targetUrl) && hasEnteredView && !item.paused && !isOffscreenPaused && !blockedReason;

  let computedScale = 1;
  if (scaleMode === 'manual') computedScale = zoom;
  else if (layout === 'compact') computedScale = Math.min(1, 240 / outerEquivalentWidth);
  else if (layout === 'strip') computedScale = Math.min(1, Math.min(440, Math.max(250, Math.round(outerEquivalentWidth * 0.55))) / outerEquivalentWidth);
  else computedScale = Math.min(1, containerWidth / outerEquivalentWidth);
  computedScale = Math.max(0.01, Number(computedScale.toFixed(4)));
  const scaledBoxWidth = Math.max(1, Math.round(item.width * computedScale));
  const scaledBoxHeight = Math.max(1, Math.round(item.height * computedScale));
  const deviceBezelPx = frameOn && !activeMockup ? Math.round(chassis.bezelWidth * computedScale) : 0;
  const orientationLabel = item.width > item.height ? 'Landscape' : 'Portrait';
  const dimensionsModified = item.width !== item.originalWidth || item.height !== item.originalHeight;
  const timedOut = loadState === 'timeout' || loadState === 'blocked';

  useEffect(() => {
    if (!shouldRenderIframe || !isLoading) return undefined;
    if (loadTimerRef.current) clearTimeout(loadTimerRef.current);
    loadTimerRef.current = setTimeout(() => { setIsLoading(false); setLoadState((state) => state === 'loaded' ? state : 'timeout'); }, 15000);
    return () => { if (loadTimerRef.current) clearTimeout(loadTimerRef.current); };
  }, [shouldRenderIframe, isLoading, targetUrl, item.reloadNonce, globalReloadNonce, forceLoad, sandboxMode]);

  const handleFrameLoad = () => {
    setIsLoading(false);
    if (loadTimerRef.current) clearTimeout(loadTimerRef.current);
    try {
      const doc = iframeRef.current?.contentDocument;
      if (!doc) { setLoadState('loaded'); return; }
      if (doc.location.origin === window.location.origin && !doc.body?.children.length && !(doc.body?.textContent || '').trim()) {
        setLoadState('blocked'); return;
      }
      const root = doc.documentElement;
      setOverflowAlert(Math.max(root.scrollWidth, doc.body?.scrollWidth || 0) > root.clientWidth + 2);
    } catch { setOverflowAlert(false); }
    setLoadState('loaded');
  };

  const handlePopOut = () => {
    if (!targetUrl) { notify('Enter a website URL first.', 'warning'); return; }
    const res = openViewportToolsWindow(targetUrl, item.width, item.height, item.name, sandboxMode);
    if (!res.ok) { notify('Your browser blocked the viewport-tools popup. Allow pop-ups for this site and try again.', 'error'); return; }
    notify(res.shell
      ? 'Opened the exact-size viewport tools. Use Fit, Exact size, or Rotate.'
      : 'This address uses HTTP or is known to block embedded previews, so it was opened directly in a top-level popup.', 'success');
  };
  const handleDirectPopOut = () => {
    if (!targetUrl) { notify('Enter a website URL first.', 'warning'); return; }
    const res = openViewportWindow(targetUrl, item.width, item.height, item.name);
    if (!res.ok) { notify('Your browser blocked the new window. Allow pop-ups for this site and try again.', 'error'); return; }
    notify('Opened the site directly. Its usable viewport size is approximate because browser chrome and screen limits vary.', 'success');
  };
  const handleTryHttps = () => {
    if (!targetUrl) return;
    const httpsUrl = targetUrl.replace(/^http:/i, 'https:');
    setFrameUrlOverride(httpsUrl);
    setForceLoad(true);
    notify('Trying the HTTPS version in this frame. This works only if the site supports HTTPS.', 'info');
  };
  const handleSaveInlineDims = (e) => {
    e.preventDefault();
    const width = parseInt(draftW, 10); const height = parseInt(draftH, 10);
    if (!Number.isInteger(width) || width < 100 || width > 10000 || !Number.isInteger(height) || height < 100 || height > 10000) {
      notify('Dimensions must be whole numbers between 100 and 10,000 CSS px.', 'error'); return;
    }
    onUpdateDimensions(item.instanceId, { width, height }); setEditingDims(false);
  };
  const handleCopyMediaQuery = async () => {
    try { await navigator.clipboard.writeText(`@media (max-width: ${item.width}px) {\n  /* Styles for ${item.name} */\n}`); notify(`Copied @media (max-width: ${item.width}px) snippet.`, 'success'); }
    catch { notify('Could not write to clipboard.', 'warning'); }
    setMenuOpen(false);
  };
  const closeMenuThen = (fn) => () => { setMenuOpen(false); fn(); };
  const actualFrameUrl = frameUrlOverride || targetUrl;
  const renderIframe = () => {
    const iframe = (scaleX, scaleY) => <iframe ref={iframeRef} key={`${globalReloadNonce}-${item.reloadNonce}-${sandboxMode}-${forceLoad}-${frameUrlOverride}`} src={actualFrameUrl} title={`${item.name} (${item.width}×${item.height} CSS pixels) preview of ${targetUrl}`} className="preview-iframe" sandbox={SANDBOX_POLICIES[sandboxMode] || SANDBOX_POLICIES.standard} referrerPolicy="strict-origin-when-cross-origin" loading="lazy" onLoad={handleFrameLoad} style={{ width: `${item.width}px`, height: `${item.height}px`, transform: `scale(${scaleX}, ${scaleY})`, borderRadius: 'inherit' }} />;
    if (activeMockup && mockupGeometry) {
      const aperture = mockupGeometry.screen;
      const imageScale = scaledBoxWidth / aperture.width;
      const frameWidth = mockupGeometry.width * imageScale;
      const frameHeight = mockupGeometry.height * imageScale;
      const screenWidth = aperture.width * imageScale;
      const screenHeight = aperture.height * imageScale;
      const screenRadius = aperture.radius * imageScale;
      // Fit the requested CSS viewport exactly to the transparent screen opening.
      // The independent axes fill small hardware/viewport ratio differences without
      // cropping the page or leaving blank bands beside the bezel.
      const pageScaleX = screenWidth / item.width;
      const pageScaleY = screenHeight / item.height;
      const artWidth = activeMockup.width * imageScale;
      const artHeight = activeMockup.height * imageScale;
      return <div className="device-mockup-shell" style={{ width: frameWidth, height: frameHeight, position: 'relative', flex: '0 0 auto' }}>
        <div className="preview-scaled-box device-mockup-screen" style={{ position: 'absolute', left: aperture.x * imageScale, top: aperture.y * imageScale, width: screenWidth, height: screenHeight, boxSizing: 'border-box', border: 'none', borderRadius: screenRadius, overflow: 'hidden', clipPath: `inset(0 round ${screenRadius}px)`, background: '#090b10', zIndex: 1 }}>
          <div style={{ position: 'absolute', inset: 0, width: screenWidth, height: screenHeight, overflow: 'hidden' }}>
            {isLoading && <div className="frame-loading">Loading…</div>}
            {iframe(pageScaleX, pageScaleY)}
          </div>
        </div>
        <div className="device-mockup-artwork" style={{ position: 'absolute', left: frameWidth / 2, top: frameHeight / 2, width: artWidth, height: artHeight, transform: `translate(-50%, -50%) rotate(${mockupGeometry.rotation}deg)`, transformOrigin: 'center', zIndex: 2, pointerEvents: 'none' }}>
          <img className="device-mockup-frame" src={getMockupFrameUrl(activeMockup)} alt="" loading="lazy" decoding="async" draggable="false" aria-hidden="true" style={{ display: 'block', width: '100%', height: '100%' }} />
        </div>
      </div>;
    }
    const screenRadius = frameOn ? Math.max(3, chassis.innerRadius * computedScale) : 0;
    const foldClass = chassis.chassisCategory === 'foldable' ? (chassis.foldOpen ? 'fold-open' : 'fold-cover') : '';
    return <div className={frameOn ? `device-chassis chassis-${chassis.chassisCategory} finish-${chassis.finish} orientation-${orientationLabel.toLowerCase()} ${foldClass}` : 'device-flat'} style={{ width: `${scaledBoxWidth + deviceBezelPx * 2}px`, height: `${scaledBoxHeight + deviceBezelPx * 2}px`, padding: `${deviceBezelPx}px`, borderRadius: frameOn ? Math.max(7, chassis.outerRadius * computedScale) : 0, boxSizing: 'border-box', position: 'relative', flex: '0 0 auto', background: frameOn ? 'linear-gradient(145deg,#5a626e,#171b22 48%,#39414c)' : 'transparent', boxShadow: frameOn ? '0 6px 18px rgba(0,0,0,.20), inset 0 0 0 1px rgba(255,255,255,.28)' : 'none' }}>
      {frameOn && chassis.cutout !== 'none' && <span className={`device-cutout cutout-${chassis.cutout}`} aria-hidden="true" />}
      {frameOn && chassis.sideButtons && <span className="device-side-button" aria-hidden="true" />}
      {frameOn && chassis.hasCrown && <span className="device-crown" aria-hidden="true" />}
      <div className="preview-scaled-box" style={{ width: `${scaledBoxWidth}px`, height: `${scaledBoxHeight}px`, borderRadius: screenRadius, overflow: 'hidden', clipPath: frameOn ? `inset(0 round ${screenRadius}px)` : undefined }}>
        {isLoading && <div className="frame-loading">Loading…</div>}
        {iframe(computedScale, computedScale)}
        {frameOn && chassis.chassisCategory === 'foldable' && chassis.foldOpen && <span className="device-fold-crease" aria-hidden="true" />}
      </div>
      {frameOn && chassis.chinOrStand && <span className={`device-stand stand-${chassis.chassisCategory}`} aria-hidden="true" />}
    </div>;
  };

  let stageBody;
  if (!targetUrl) stageBody = <div className="frame-state" style={{ width: scaledBoxWidth, minHeight: scaledBoxHeight }}><span>Enter a website URL above to load this {item.width}×{item.height} viewport.</span></div>;
  else if (blockedReason) stageBody = <div className="frame-state frame-state-blocked" style={{ width: Math.max(scaledBoxWidth, 240) }}>
    <div className="frame-state-icon">{blockedReason === 'mixed' ? <Lock size={18} /> : <ShieldOff size={18} />}</div>
    <strong>{blockedReason === 'mixed' ? 'Browser blocks HTTP inside HTTPS' : `${knownRefusal.host} refuses embedding`}</strong>
    <span>{blockedReason === 'mixed' ? 'Browsers block an HTTP page inside this HTTPS app; a webpage cannot override this security rule. Use the site’s HTTPS address if available, or open the HTTP URL directly in its own tab/window.' : 'This site restricts third-party frames. Try its supported embed URL or open it directly.'}</span>
    <div className="frame-state-actions"><button type="button" className="btn btn-primary btn-sm" onClick={handleDirectPopOut}><ExternalLink size={13} /> Open directly</button><button type="button" className="btn btn-sm" onClick={handlePopOut}><AppWindow size={13} /> Viewport tools</button>{blockedReason === 'mixed' ? <><button type="button" className="btn btn-sm" onClick={handleTryHttps}>Try HTTPS</button><button type="button" className="btn btn-sm" onClick={() => setForceLoad(true)} title="The browser may still block mixed content unless you allow insecure content for this app">Try iframe anyway</button></> : <button type="button" className="btn btn-sm" onClick={() => setForceLoad(true)}>Try Frame Anyway</button>}{embedUrl && <button type="button" className="btn btn-sm" onClick={() => { setFrameUrlOverride(embedUrl); setForceLoad(true); }}>Load YouTube Embed</button>}</div>
  </div>;
  else if (timedOut && !forceLoad) stageBody = <div className="frame-state frame-state-blocked" style={{ width: Math.max(scaledBoxWidth, 240) }}><div className="frame-state-icon"><ShieldOff size={18} /></div><strong>{analysis?.reason || (loadState === 'blocked' ? 'Blocked or blank frame' : 'Connection Timeout')}</strong><span>{analysis?.message || 'The frame did not finish loading within 15 seconds. For cross-origin pages, browser security prevents confirming the exact cause.'}</span><div className="frame-state-actions"><button type="button" className="btn btn-primary btn-sm" onClick={handleDirectPopOut}><ExternalLink size={13} /> Open directly</button><button type="button" className="btn btn-sm" onClick={handlePopOut}><AppWindow size={13} /> Viewport tools</button><button type="button" className="btn btn-sm" onClick={() => onReload(item.instanceId)}><RotateCw size={13} /> Retry</button></div></div>;
  else if (item.paused) stageBody = <div className="frame-state" style={{ width: scaledBoxWidth, minHeight: scaledBoxHeight }}><span>Frame paused to save memory</span><button type="button" className="btn btn-sm btn-primary" onClick={() => onTogglePause(item.instanceId)}><Play size={13} /> Resume</button></div>;
  else if (!shouldRenderIframe) stageBody = <div className="frame-state" style={{ width: scaledBoxWidth, minHeight: scaledBoxHeight }}><span>Offscreen — loads when scrolled into view</span></div>;
  else stageBody = <>{renderIframe()}{overflowAlert && <span className="diagnostic-badge" title="Same-origin document content exceeds its viewport width">Overflow Alert</span>}</>;

  return <article ref={cardRef} className="preview-card" data-viewport-instance-id={item.instanceId} aria-label={`${item.name} viewport preview (${item.width} by ${item.height} CSS pixels)`}>
    <div className="preview-card-header"><div className="preview-card-meta"><span className="preview-card-title" title={item.name}>{item.name}</span><span className="badge badge-accent mono" style={{ whiteSpace: 'nowrap', flexShrink: 0, fontVariantNumeric: 'tabular-nums' }} title="Exact CSS viewport size">{item.width} × {item.height}</span>{item.dpr && <span className="badge mono" title="Reference DPR; iframe display DPR cannot be changed">{item.dpr}x DPR</span>}</div>
      <div className="preview-card-actions"><button type="button" className="btn btn-ghost btn-icon" onClick={() => onRotate(item.instanceId)} title={`Rotate orientation (currently ${orientationLabel})`} aria-label={`Rotate ${item.name} orientation`}><ArrowLeftRight size={14} /></button><button type="button" className="btn btn-ghost btn-icon" onClick={() => onReload(item.instanceId)} title="Reload this preview" aria-label={`Reload ${item.name}`}><RotateCw size={14} /></button><button type="button" className="btn btn-ghost btn-icon" onClick={handlePopOut} title={`Open ${item.name} at its exact CSS viewport size with popup tools`} aria-label={`Open ${item.name} in an exact-size popup with tools`}><AppWindow size={14} /></button><button type="button" className="btn btn-ghost btn-icon" onClick={handleDirectPopOut} title={`Open ${item.name} directly in a popup window`} aria-label={`Open ${item.name} directly in a popup window`}><ExternalLink size={14} /></button><button ref={menuButtonRef} type="button" className="btn btn-ghost btn-icon" onClick={() => setMenuOpen((open) => !open)} aria-expanded={menuOpen} aria-haspopup="menu" aria-label={`More actions for ${item.name}`} title="More actions"><MoreVertical size={14} /></button>
        <Popover open={menuOpen} anchorRef={menuButtonRef} onClose={() => { setMenuOpen(false); setMockupPickerOpen(false); }} width={320} label={`Actions for ${item.name}`}>
          <button type="button" role="menuitem" className="dropdown-item" onClick={closeMenuThen(() => setEditingDims((value) => !value))}><Edit3 size={14} /> Edit dimensions…</button>
          {dimensionsModified && <button type="button" role="menuitem" className="dropdown-item" onClick={closeMenuThen(() => onRestoreOriginal(item.instanceId))}><Undo2 size={14} /> Restore {item.originalWidth}×{item.originalHeight}</button>}
          <button type="button" role="menuitem" className="dropdown-item" onClick={closeMenuThen(() => onTogglePause(item.instanceId))}>{item.paused ? <Play size={14} /> : <Pause size={14} />}{item.paused ? 'Resume live frame' : 'Pause / unload frame'}</button>
          {layout !== 'focus' && <button type="button" role="menuitem" className="dropdown-item" onClick={closeMenuThen(() => onFocusCard(item.instanceId))}><Maximize2 size={14} /> Inspect in Focus layout</button>}
          <button type="button" role="menuitem" className="dropdown-item" onClick={closeMenuThen(handlePopOut)}><AppWindow size={14} /> Open responsive popup tools…</button>
          <button type="button" role="menuitem" className="dropdown-item" onClick={() => setMockupPickerOpen((open) => !open)}><AppWindow size={14} /> {mockupPickerOpen ? 'Hide' : 'Choose'} device mockup…</button>
          {mockupPickerOpen && <div style={{ padding: '4px 10px 10px' }}>
            <label htmlFor={`mockup-select-${item.instanceId}`} className="field-desc" style={{ display: 'block', marginBottom: 5 }}>Frame model · auto-matched to this viewport by default</label>
            <select id={`mockup-select-${item.instanceId}`} className="select" style={{ width: '100%', minWidth: 0 }} value={item.mockupId || ''} onChange={(event) => { onUpdateMockup?.(item.instanceId, event.target.value || null); setMockupPickerOpen(false); setMenuOpen(false); }}>
              <option value="">Auto match · {mockup?.title || 'category frame'}</option>
              {['phone', 'foldable', 'tablet', 'laptop', 'desktop', 'watch'].map((category) => <optgroup key={category} label={getMockupCategoryLabel(category)}>{MOCKUP_FRAMES.filter((frame) => frame.category === category).map((frame) => <option key={frame.id} value={frame.id}>{frame.title}</option>)}</optgroup>)}
            </select>
            {activeMockup && Math.abs(activeMockup.aspect / (item.width / item.height) - 1) > 0.08 && <div className="field-desc" style={{ marginTop: 5 }}>This mockup’s screen shape differs from the viewport; content may be fitted slightly.</div>}
            {item.mockupId && <button type="button" className="btn btn-sm" style={{ marginTop: 7 }} onClick={() => { onUpdateMockup?.(item.instanceId, null); setMockupPickerOpen(false); setMenuOpen(false); }}>Reset to automatic frame</button>}
          </div>}
          <button type="button" role="menuitem" className="dropdown-item" onClick={handleCopyMediaQuery}><Copy size={14} /> Copy CSS @media rule</button>
          {targetUrl && <a role="menuitem" className="dropdown-item" href={targetUrl} target="_blank" rel="noopener noreferrer" onClick={() => setMenuOpen(false)} style={{ textDecoration: 'none' }}><ExternalLink size={14} /> Open in new tab</a>}
          <button type="button" role="menuitem" className="dropdown-item" onClick={closeMenuThen(() => setShowHelp(true))}><HelpCircle size={14} /> Preview not loading?</button>
          <button type="button" role="menuitem" className="dropdown-item dropdown-item-danger" onClick={closeMenuThen(() => onRemove(item.instanceId))}><Trash2 size={14} /> Remove card</button>
        </Popover>
      </div>
    </div>
    {editingDims && <form onSubmit={handleSaveInlineDims} className="inline-dims"><span>CSS px</span><input type="number" min={100} max={10000} className="input mono" value={draftW} onChange={(e) => setDraftW(e.target.value)} aria-label="Viewport width in pixels" /><span>×</span><input type="number" min={100} max={10000} className="input mono" value={draftH} onChange={(e) => setDraftH(e.target.value)} aria-label="Viewport height in pixels" /><button type="submit" className="btn btn-sm btn-primary"><Check size={13} /> Apply</button><button type="button" className="btn btn-sm btn-ghost" onClick={() => setEditingDims(false)}>Cancel</button></form>}
    <div ref={stageRef} className="preview-stage">{stageBody}</div>
    <Popover open={showHelp} anchorRef={menuButtonRef} onClose={() => setShowHelp(false)} width={380} role="dialog" label="Why a preview may not load" className="frame-help-popover"><div className="frame-help-head"><strong>Preview not loading?</strong><button type="button" className="btn btn-ghost btn-sm btn-icon" onClick={() => setShowHelp(false)} aria-label="Close help"><X size={14} /></button></div><ul className="checklist"><li>The site may refuse framing through <code className="mono">X-Frame-Options</code> or <code className="mono">frame-ancestors</code>.</li><li>Browsers block HTTP content inside an HTTPS app; use HTTPS or open the address directly.</li><li>Some pages behave differently under iframe sandboxing; try Settings → Frame sandbox → Compatible.</li><li>If this preview is blank or says it refused to connect, open the site directly in a popup. A website can still block both embedding and its own top-level access.</li></ul><div className="frame-state-actions" style={{ justifyContent: 'flex-start' }}><button type="button" className="btn btn-primary btn-sm" onClick={handleDirectPopOut}><ExternalLink size={13} /> Open directly</button><button type="button" className="btn btn-sm" onClick={handlePopOut}><AppWindow size={13} /> Viewport tools</button>{targetUrl && <a className="btn btn-sm" href={targetUrl} target="_blank" rel="noopener noreferrer"><ExternalLink size={13} /> New tab</a>}</div></Popover>
    <div className="preview-card-footer"><span className="mono" style={{ whiteSpace: 'nowrap', flexShrink: 0, fontVariantNumeric: 'tabular-nums' }} title="Actual CSS viewport dimensions inside the frame">{item.width} × {item.height} CSS px</span><span className="mono">{Math.round(computedScale * 100)}% display · {orientationLabel}</span></div>
  </article>;
});
