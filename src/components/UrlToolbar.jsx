import React, { useState, useRef } from 'react';
import {
  Menu,
  Globe,
  ArrowRight,
  RotateCw,
  Plus,
  Save,
  Share2,
  ExternalLink,
  ChevronDown
} from '../icons';
import { ErrorNotice } from './ErrorNotice';
import { Popover } from './Popover';

export function UrlToolbar({
  pageTitle,
  pageSubtitle,
  urlInput,
  onUrlInputChange,
  activeUrlInfo,
  urlError,
  onClearUrlError,
  onSubmitUrl,
  onQuickSelectUrl,
  recentUrls = [],
  onReloadAll,
  onOpenAddViewport,
  onOpenSaveDialog,
  onOpenShareDialog,
  onOpenMobileMenu
}) {
  const [samplesOpen, setSamplesOpen] = useState(false);
  const historyButtonRef = useRef(null);

  const handleFormSubmit = (e) => {
    e.preventDefault();
    onSubmitUrl(urlInput);
  };


  return (
    <header className="app-topbar">
      {/* Row 1 — page identity + global actions */}
      <div className="topbar-head">
        <button
          type="button"
          className="btn btn-ghost btn-icon navigation-menu-toggle"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          aria-controls="primary-sidebar"
          title="Open navigation menu"
        >
          <Menu size={17} />
        </button>

        <div className="page-heading">
          <h1>{pageTitle}</h1>
          <p>{pageSubtitle}</p>
        </div>

        <div className="topbar-actions desktop-only">
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={onReloadAll}
            title="Reload all active preview frames"
            aria-label="Reload all preview frames"
          >
            <RotateCw size={16} />
          </button>

          {activeUrlInfo?.url && (
            <a
              href={activeUrlInfo.url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-ghost btn-icon"
              title="Open target URL in a new tab"
              aria-label="Open target URL in a new tab"
            >
              <ExternalLink size={16} />
            </a>
          )}

          <div className="topbar-divider" />

          <button
            type="button"
            className="btn"
            onClick={onOpenSaveDialog}
            title="Save workspace locally"
          >
            <Save size={14} /> Save
          </button>

          <button type="button" className="btn btn-primary" onClick={onOpenShareDialog}>
            <Share2 size={14} /> Share
          </button>
        </div>
      </div>

      {/* Row 2 — target URL + the one primary action */}
      <div className="topbar-controls">
        <form className="url-form" onSubmit={handleFormSubmit} noValidate>
          <div className="url-input-group">
            <Globe size={15} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
            <label htmlFor="workspace-target-url" className="sr-only">
              Target Website URL
            </label>
            <input
              id="workspace-target-url"
              className="url-input-field"
              type="url"
              value={urlInput}
              onChange={(e) => onUrlInputChange(e.target.value)}
              placeholder="https://example.com  or  http://localhost:3000"
              spellCheck={false}
              autoComplete="off"
              aria-invalid={Boolean(urlError)}
            />

            <div style={{ position: 'relative', flexShrink: 0 }}>
              <button
                ref={historyButtonRef}
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setSamplesOpen((o) => !o)}
                aria-expanded={samplesOpen}
                aria-haspopup="menu"
                title="Sites you have tested (local history)"
              >
                History <ChevronDown size={13} />
              </button>

              <Popover
                  open={samplesOpen}
                  anchorRef={historyButtonRef}
                  onClose={() => setSamplesOpen(false)}
                  width={340}
                  label="Recently tested sites"
                  className="history-popover"
              >
                  <div className="popover-heading">
                    Recently tested
                  </div>
                  {recentUrls.length === 0 ? (
                    <div
                      className="popover-empty"
                      aria-disabled="true"
                    >
                      No sites checked yet — test a URL to build your history.
                    </div>
                  ) : (
                    recentUrls.map((u) => (
                      <button
                        key={u}
                        type="button"
                        role="menuitem"
                        className="dropdown-item history-item mono"
                        title={u}
                        style={{ fontSize: 11.5 }}
                        onClick={() => {
                          setSamplesOpen(false);
                          onQuickSelectUrl(u);
                        }}
                      >
                        <span>
                          {u}
                        </span>
                      </button>
                    ))
                  )}
              </Popover>
            </div>
          </div>

          <button type="submit" className="btn btn-primary">
            Test <ArrowRight size={14} />
          </button>
        </form>

        <button type="button" className="btn" onClick={onOpenAddViewport}>
          <Plus size={14} /> Add viewport
        </button>
      </div>

      {/* Only the blocking validation error stays inline. Advisories are toasts. */}
      {urlError && (
        <div className="topbar-notices">
          <ErrorNotice variant="error" title="Invalid target URL" onDismiss={onClearUrlError}>
            {urlError}
          </ErrorNotice>
        </div>
      )}
    </header>
  );
}
