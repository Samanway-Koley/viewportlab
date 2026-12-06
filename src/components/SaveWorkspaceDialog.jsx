import React, { useState, useEffect } from 'react';
import { Save, X } from '../icons';

export function SaveWorkspaceDialog({
  open,
  onClose,
  defaultName = '',
  viewportCount = 0,
  targetUrl = '',
  onSaveWorkspace
}) {
  const [name, setName] = useState(defaultName);

  useEffect(() => {
    if (!open) return undefined;
    setName(defaultName || `QA Audit — ${new Date().toLocaleDateString()}`);
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, defaultName, onClose]);

  if (!open) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSaveWorkspace(name.trim());
    onClose();
  };

  return (
    <div
      className="modal-backdrop"
    >
      <div
        className="modal-panel"
        style={{ maxWidth: 440 }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="save-ws-title"
      >
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Save size={17} style={{ color: 'var(--accent-primary)' }} />
            <h2 id="save-ws-title" style={{ margin: 0, fontSize: 15.5, fontWeight: 700 }}>
              Save Workspace Locally
            </h2>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={onClose}
            aria-label="Close save dialog"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <label className="field-label" htmlFor="ws-save-name">
                Workspace Name
              </label>
              <input
                id="ws-save-name"
                className="input"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={70}
                required
                autoFocus
              />
            </div>

            <div
              style={{
                padding: '10px 12px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--bg-surface-elevated)',
                border: '1px solid var(--border-subtle)',
                fontSize: 12.5,
                color: 'var(--text-secondary)'
              }}
            >
              <div>
                <strong>Target URL:</strong>{' '}
                <span className="mono">{targetUrl || '(None set)'}</span>
              </div>
              <div style={{ marginTop: 4 }}>
                <strong>Viewports saved:</strong> {viewportCount} cards (stored locally in your browser; never uploaded)
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Save Workspace
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
