import React, { memo, useState, useEffect, useRef } from 'react';
import {
  RotateCw,
  ExternalLink,
  Trash2,
  MoreVertical,
  ArrowLeftRight,
  Maximize2,
  Copy,
  Pause,
  Play,
  Edit3,
  Undo2,
  HelpCircle,
  Check,
  AppWindow,
  ShieldOff,
  Lock,
  X
} from '../icons';
import {
  getEmbeddingRestrictionNotice,
  isMixedContentBlocked,
  SANDBOX_POLICIES
} from '../services/urlValidation';
import { openViewportWindow } from '../services/popout';
import { Popover } from './Popover';

export const PreviewCard = memo(function PreviewCard({
  item,
  targetUrl,
  targetInfo,
  sandboxMode = 'standard',
  layout,
  scaleMode,
  zoom,
  pauseOffscreen,
  globalReloadNonce,
  onReload,
  onRemove,
  onRotate,
  onRestoreOriginal,
  onUpdateDimensions,
  onDuplicate,
  onTogglePause,
  onFocusCard,
  notify
}) {
  const cardRef = useRef(null);
  const stageRef = useRef(null);
  const menuButtonRef = useRef(null);

  const [containerWidth, setContainerWidth] = useState(420);
  const [hasEnteredView, setHasEnteredView] = useState(false);
  const [isNearViewport, setIsNearViewport] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [editingDims, setEditingDims] = useState(false);
  const [draftW, setDraftW] = useState(String(item.width));
  const [draftH, setDraftH] = useState(String(item.height));
  const [showHelp, setShowHelp] = useState(false);
  const [forceLoad, setForceLoad] = useState(false);

  // Card stage width → visual scale (never alters the iframe's CSS viewport)
  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    let rafId = null;
    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const inner = Math.max(180, Math.floor(entry.contentRect.width));
        setContainerWidth((prev) => (Math.abs(prev - inner) >= 2 ? inner : prev));
      });
    });
    ro.observe(el);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [layout]);

  // Lazy initial mount + optional offscreen pausing
  useEffect(() => {
    const el = cardRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setHasEnteredView(true);
      setIsNearViewport(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting) {
          setHasEnteredView(true);
          setIsNearViewport(true);
        } else {
          setIsNearViewport(false);
        }
      },
      { rootMargin: '420px 250px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (targetUrl) setIsLoading(true);
  }, [targetUrl, item.reloadNonce, globalReloadNonce]);

  useEffect(() => {
    setForceLoad(false);
    setShowHelp(false);
  }, [targetUrl]);

  useEffect(() => {
    setDraftW(String(item.width));
    setDraftH(String(item.height));
  }, [item.width, item.height]);

  // ---------- Scale ----------
  let computedScale = 1;
  if (scaleMode === 'manual') {
    computedScale = zoom;
  } else if (layout === 'compact') {
    computedScale = Math.min(1, 240 / item.width);
  } else if (layout === 'strip') {
    const targetCardWidth = Math.min(440, Math.max(250, Math.round(item.width * 0.55)));
    computedScale = Math.min(1, targetCardWidth / item.width);
  } else {
    computedScale = Math.min(1, containerWidth / item.width);
  }
  computedScale = Math.max(0.14, Number(computedScale.toFixed(4)));

  const scaledBoxWidth = Math.max(60, Math.round(item.width * computedScale));
  const scaledBoxHeight = Math.max(80, Math.round(item.height * computedScale));

  // ---------- Embedding status (only where it is certain) ----------
  const mixedBlocked = isMixedContentBlocked(targetInfo);
  const knownRefusal = getEmbeddingRestrictionNotice(targetInfo);
  const blockedReason = mixedBlocked ? 'mixed' : knownRefusal && !forceLoad ? 'refuses' : null;

  const isOffscreenPaused = pauseOffscreen && hasEnteredView && !isNearViewport && layout !== 'focus';
  const shouldRenderIframe =
    Boolean(targetUrl) && hasEnteredView && !item.paused && !isOffscreenPaused && !blockedReason;
  const orientationLabel = item.width > item.height ? 'Landscape' : 'Portrait';
  const dimensionsModified =
    item.width !== item.originalWidth || item.height !== item.originalHeight;

  const handlePopOut = () => {
    if (!targetUrl) {
      notify('Enter a website URL first.', 'warning');
      return;
    }
    const res = openViewportWindow(targetUrl, item.width, item.height, item.name);
    if (!res.ok) {
      notify('Your browser blocked the pop-out window. Allow pop-ups for this site and try again.', 'error');
      return;
    }
    notify(
      res.clamped
        ? `Opened at ${res.width}×${res.height} — your screen is smaller than ${item.width}×${item.height}.`
        : `Opened a ${item.width}×${item.height} window. The browser may enforce a minimum window size.`,
      'success'
    );
  };

  const handleTryHttps = () => {
    if (!targetUrl) return;
    const httpsUrl = targetUrl.replace(/^http:/i, 'https:');
    const res = openViewportWindow(httpsUrl, item.width, item.height, `${item.name}-https`);
    if (!res.ok) notify('Your browser blocked the pop-out window. Allow pop-ups and retry.', 'error');
  };

  const handleSaveInlineDims = (e) => {
    e.preventDefault();
    const w = parseInt(draftW, 10);
    const h = parseInt(draftH, 10);
    if (!Number.isInteger(w) || w < 100 || w > 10000 || !Number.isInteger(h) || h < 100 || h > 10000) {
      notify('Dimensions must be whole numbers between 100 and 10,000 CSS px.', 'error');
      return;
    }
    onUpdateDimensions(item.instanceId, { width: w, height: h });
    setEditingDims(false);
    notify(`Updated card to ${w}×${h} CSS px.`, 'success');
  };

  const handleCopyMediaQuery = async () => {
    const rule = `@media (max-width: ${item.width}px) {\n  /* Styles for ${item.name} */\n}`;
    try {
      await navigator.clipboard.writeText(rule);
      notify(`Copied @media (max-width: ${item.width}px) snippet.`, 'success');
    } catch {
      notify('Could not write to clipboard.', 'warning');
    }
    setMenuOpen(false);
  };

  const closeMenuThen = (fn) => () => {
    setMenuOpen(false);
    fn();
  };

  // ---------- Stage body ----------
  let stageBody;
  if (!targetUrl) {
    stageBody = (
      <div className="frame-state" style={{ width: scaledBoxWidth, minHeight: scaledBoxHeight }}>
        <span>Enter a website URL above to load this {item.width}×{item.height} viewport.</span>
      </div>
    );
  } else if (blockedReason) {
    stageBody = (
      <div className="frame-state frame-state-blocked" style={{ width: Math.max(scaledBoxWidth, 240) }}>
        <div className="frame-state-icon">
          {blockedReason === 'mixed' ? <Lock size={18} /> : <ShieldOff size={18} />}
        </div>
        <strong>
          {blockedReason === 'mixed'
            ? 'Browser blocks HTTP inside HTTPS'
            : `${knownRefusal.host} refuses embedding`}
        </strong>
        <span>
          {blockedReason === 'mixed'
            ? 'This page is http:// only. Browsers never show insecure frames inside a secure page.'
            : 'The site sends X-Frame-Options / frame-ancestors, so frames stay blank.'}{' '}
          A real browser window at this exact size still works.
        </span>
        <div className="frame-state-actions">
          <button type="button" className="btn btn-primary btn-sm" onClick={handlePopOut}>
            <AppWindow size={13} /> Open {item.width}×{item.height} window
          </button>
          {blockedReason === 'mixed' ? (
            <button type="button" className="btn btn-sm" onClick={handleTryHttps}>
              Try HTTPS
            </button>
          ) : (
            <button type="button" className="btn btn-sm" onClick={() => setForceLoad(true)}>
              Load anyway
            </button>
          )}
        </div>
      </div>
    );
  } else if (item.paused) {
    stageBody = (
      <div className="frame-state" style={{ width: scaledBoxWidth, minHeight: scaledBoxHeight }}>
        <span>Frame paused to save memory</span>
        <button type="button" className="btn btn-sm btn-primary" onClick={() => onTogglePause(item.instanceId)}>
          <Play size={13} /> Resume
        </button>
      </div>
    );
  } else if (!shouldRenderIframe) {
    stageBody = (
      <div className="frame-state" style={{ width: scaledBoxWidth, minHeight: scaledBoxHeight }}>
        <span>Offscreen — loads when scrolled into view</span>
      </div>
    );
  } else {
    stageBody = (
      <div
        className="preview-scaled-box"
        style={{ width: `${scaledBoxWidth}px`, height: `${scaledBoxHeight}px` }}
      >
        {isLoading && <div className="frame-loading">Loading…</div>}
        <iframe
          key={`${globalReloadNonce}-${item.reloadNonce}-${sandboxMode}-${forceLoad}`}
          src={targetUrl}
          title={`${item.name} (${item.width}x${item.height} CSS pixels) preview of ${targetUrl}`}
          className="preview-iframe"
          sandbox={SANDBOX_POLICIES[sandboxMode] || SANDBOX_POLICIES.standard}
          referrerPolicy="strict-origin-when-cross-origin"
          loading="lazy"
          onLoad={() => setIsLoading(false)}
          style={{
            width: `${item.width}px`,
            height: `${item.height}px`,
            transform: `scale(${computedScale})`
          }}
        />
      </div>
    );
  }

  return (
    <article
      ref={cardRef}
      className="preview-card"
      aria-label={`${item.name} viewport preview (${item.width} by ${item.height} CSS pixels)`}
    >
      <div className="preview-card-header">
        <div className="preview-card-meta">
          <span className="preview-card-title" title={item.name}>
            {item.name}
          </span>
          <span className="badge badge-accent mono" title="True CSS viewport dimensions inside the frame">
            {item.width} × {item.height}
          </span>
          {item.dpr && (
            <span
              className="badge mono"
              title="Reference metadata only: a normal iframe cannot change the physical display DPR"
            >
              {item.dpr}x DPR
            </span>
          )}
        </div>

        <div className="preview-card-actions">
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={() => onRotate(item.instanceId)}
            title={`Rotate orientation (currently ${orientationLabel})`}
            aria-label={`Rotate ${item.name} orientation`}
          >
            <ArrowLeftRight size={14} />
          </button>

          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={() => onReload(item.instanceId)}
            title="Reload this preview"
            aria-label={`Reload ${item.name}`}
          >
            <RotateCw size={14} />
          </button>

          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={handlePopOut}
            title={`Open in a real ${item.width}×${item.height} browser window (works for sites that block frames)`}
            aria-label={`Open ${item.name} in a ${item.width} by ${item.height} window`}
          >
            <AppWindow size={14} />
          </button>

          <button
            ref={menuButtonRef}
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={() => setMenuOpen((o) => !o)}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            aria-label={`More actions for ${item.name}`}
            title="More actions"
          >
            <MoreVertical size={14} />
          </button>

          <Popover
            open={menuOpen}
            anchorRef={menuButtonRef}
            onClose={() => setMenuOpen(false)}
            width={260}
            label={`Actions for ${item.name}`}
          >
              <button type="button" role="menuitem" className="dropdown-item" onClick={closeMenuThen(() => setEditingDims((v) => !v))}>
                <Edit3 size={14} /> Edit dimensions…
              </button>
              {dimensionsModified && (
                <button type="button" role="menuitem" className="dropdown-item" onClick={closeMenuThen(() => onRestoreOriginal(item.instanceId))}>
                  <Undo2 size={14} /> Restore {item.originalWidth}×{item.originalHeight}
                </button>
              )}
              <button type="button" role="menuitem" className="dropdown-item" onClick={closeMenuThen(() => onTogglePause(item.instanceId))}>
                {item.paused ? <Play size={14} /> : <Pause size={14} />}
                {item.paused ? 'Resume live frame' : 'Pause / unload frame'}
              </button>
              {layout !== 'focus' && (
                <button type="button" role="menuitem" className="dropdown-item" onClick={closeMenuThen(() => onFocusCard(item.instanceId))}>
                  <Maximize2 size={14} /> Inspect in Focus layout
                </button>
              )}
              <button type="button" role="menuitem" className="dropdown-item" onClick={closeMenuThen(() => onDuplicate(item.instanceId))}>
                <Copy size={14} /> Duplicate card
              </button>
              <button type="button" role="menuitem" className="dropdown-item" onClick={handleCopyMediaQuery}>
                <Copy size={14} /> Copy CSS @media rule
              </button>
              {targetUrl && (
                <a
                  role="menuitem"
                  className="dropdown-item"
                  href={targetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMenuOpen(false)}
                  style={{ textDecoration: 'none' }}
                >
                  <ExternalLink size={14} /> Open in new tab
                </a>
              )}
              <button type="button" role="menuitem" className="dropdown-item" onClick={closeMenuThen(() => setShowHelp(true))}>
                <HelpCircle size={14} /> Preview not loading?
              </button>
              <button type="button" role="menuitem" className="dropdown-item dropdown-item-danger" onClick={closeMenuThen(() => onRemove(item.instanceId))}>
                <Trash2 size={14} /> Remove card
              </button>
          </Popover>
        </div>
      </div>

      {editingDims && (
        <form onSubmit={handleSaveInlineDims} className="inline-dims">
          <span>CSS px</span>
          <input
            type="number"
            min={100}
            max={10000}
            className="input mono"
            value={draftW}
            onChange={(e) => setDraftW(e.target.value)}
            aria-label="Viewport width in pixels"
          />
          <span>×</span>
          <input
            type="number"
            min={100}
            max={10000}
            className="input mono"
            value={draftH}
            onChange={(e) => setDraftH(e.target.value)}
            aria-label="Viewport height in pixels"
          />
          <button type="submit" className="btn btn-sm btn-primary">
            <Check size={13} /> Apply
          </button>
          <button type="button" className="btn btn-sm btn-ghost" onClick={() => setEditingDims(false)}>
            Cancel
          </button>
        </form>
      )}

      <div ref={stageRef} className="preview-stage">
        {stageBody}
      </div>

        <Popover
          open={showHelp}
          anchorRef={menuButtonRef}
          onClose={() => setShowHelp(false)}
          width={380}
          role="dialog"
          label="Why a preview may not load"
          className="frame-help-popover"
        >
            <div className="frame-help-head">
              <strong>Preview not loading?</strong>
              <button
                type="button"
                className="btn btn-ghost btn-sm btn-icon"
                onClick={() => setShowHelp(false)}
                aria-label="Close help"
              >
                <X size={14} />
              </button>
            </div>
            <ul className="checklist">
              <li>
                The site may send <code className="mono">X-Frame-Options</code> or{' '}
                <code className="mono">frame-ancestors</code>. Browsers then refuse to show it in any
                frame — that is the site&apos;s choice, not a bug here.
              </li>
              <li>
                <code className="mono">http://</code> pages are always blocked inside an{' '}
                <code className="mono">https://</code> app.
              </li>
              <li>Some sites break under sandboxing — try Settings → Frame sandbox → Compatible.</li>
              <li>The browser does not let this app read why a cross-origin frame failed.</li>
            </ul>
            <div className="frame-state-actions" style={{ justifyContent: 'flex-start' }}>
              <button type="button" className="btn btn-primary btn-sm" onClick={handlePopOut}>
                <AppWindow size={13} /> Open {item.width}×{item.height} window
              </button>
              {targetUrl && (
                <a className="btn btn-sm" href={targetUrl} target="_blank" rel="noopener noreferrer">
                  <ExternalLink size={13} /> New tab
                </a>
              )}
            </div>
        </Popover>

      <div className="preview-card-footer">
        <span className="mono" title="Actual CSS viewport dimensions inside the frame">
          {item.width} × {item.height} CSS px
        </span>
        <span className="mono">
          {Math.round(computedScale * 100)}% display · {orientationLabel}
        </span>
      </div>
    </article>
  );
});
