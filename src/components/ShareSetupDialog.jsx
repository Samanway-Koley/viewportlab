import React, { useEffect } from 'react';
import { X, Copy, Download, Share2 } from '../icons';
import { buildCleanConfigPayload, createShareLink } from '../services/shareConfig';
import { triggerFileDownload } from '../services/exportImport';
import { ErrorNotice } from './ErrorNotice';

export function ShareSetupDialog({
  open,
  onClose,
  targetUrl,
  viewports,
  layout,
  scaleMode,
  zoom,
  notify
}) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const shareResult = createShareLink({ targetUrl, viewports, layout, scaleMode, zoom });
  const jsonPayload = buildCleanConfigPayload({ targetUrl, viewports, layout, scaleMode, zoom });
  const jsonString = JSON.stringify(jsonPayload, null, 2);

  const handleCopyLink = async () => {
    if (!shareResult.ok) return;
    try {
      await navigator.clipboard.writeText(shareResult.url);
      notify('Shareable workspace link copied to clipboard.', 'success');
    } catch {
      notify('Could not access clipboard automatically — select and copy the URL below.', 'warning');
    }
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(jsonString);
      notify('Configuration JSON copied to clipboard.', 'success');
    } catch {
      notify('Clipboard copy failed — use Download JSON instead.', 'warning');
    }
  };

  const handleDownloadJson = () => {
    triggerFileDownload(
      `viewport-lab-setup-${new Date().toISOString().slice(0, 10)}.json`,
      jsonString
    );
    notify('Downloaded configuration JSON.', 'success');
  };

  return (
    <div
      className="modal-backdrop"
    >
      <div
        className="modal-panel"
        style={{ maxWidth: 580 }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-dialog-title"
      >
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Share2 size={17} style={{ color: 'var(--accent-primary)' }} />
            <h2 id="share-dialog-title" style={{ margin: 0, fontSize: 15.5, fontWeight: 700 }}>
              Share Workspace Configuration
            </h2>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={onClose}
            aria-label="Close share dialog"
          >
            <X size={16} />
          </button>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <ErrorNotice variant="warning" title="Privacy & History Notice">
            Anyone who receives this link can read the target URL and viewport sizes inside the hash, and
            it may remain in browser history. Cookies, credentials, and your saved content are{' '}
            <strong>never</strong> included.
          </ErrorNotice>

          {shareResult.ok ? (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                <label className="field-label" htmlFor="share-link-output" style={{ marginBottom: 0 }}>
                  Compact Configuration URL ({viewports.length} viewports)
                </label>
                <span className="badge mono">
                  {shareResult.length} / {shareResult.maxLength} chars
                </span>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <input
                  id="share-link-output"
                  className="input mono"
                  type="text"
                  readOnly
                  value={shareResult.url}
                  onFocus={(e) => e.target.select()}
                />
                <button type="button" className="btn btn-primary" onClick={handleCopyLink}>
                  <Copy size={14} /> Copy Link
                </button>
              </div>
            </div>
          ) : (
            <ErrorNotice
              variant="error"
              title="Share Link Exceeds URL Length Limit"
              actions={
                <button type="button" className="btn btn-sm btn-primary" onClick={handleDownloadJson}>
                  <Download size={13} /> Download JSON File Instead
                </button>
              }
            >
              {shareResult.error}
            </ErrorNotice>
          )}

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
              <label className="field-label" htmlFor="share-json-output" style={{ marginBottom: 0 }}>
                Portable Configuration JSON
              </label>
              <div style={{ display: 'flex', gap: 6 }}>
                <button type="button" className="btn btn-sm" onClick={handleCopyJson}>
                  <Copy size={13} /> Copy JSON
                </button>
                <button type="button" className="btn btn-sm" onClick={handleDownloadJson}>
                  <Download size={13} /> Export File
                </button>
              </div>
            </div>
            <textarea
              id="share-json-output"
              className="textarea mono"
              rows={6}
              readOnly
              value={jsonString}
              style={{ fontSize: 11.5 }}
            />
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
