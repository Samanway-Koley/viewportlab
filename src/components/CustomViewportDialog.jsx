import React, { useState, useEffect } from 'react';
import { X, ArrowLeftRight } from '../icons';
import { validateCustomViewportInput } from '../services/deviceData';
import { ErrorNotice } from './ErrorNotice';

export function CustomViewportDialog({
  open,
  initialPreset = null,
  onClose,
  onSave,
  allowAddDirectly = true
}) {
  const [name, setName] = useState('');
  const [width, setWidth] = useState('390');
  const [height, setHeight] = useState('844');
  const [dpr, setDpr] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!open) return undefined;
    if (initialPreset) {
      setName(initialPreset.name || '');
      setWidth(String(initialPreset.viewportWidth ?? initialPreset.width ?? 390));
      setHeight(String(initialPreset.viewportHeight ?? initialPreset.height ?? 844));
      setDpr(
        initialPreset.devicePixelRatio !== null && initialPreset.devicePixelRatio !== undefined
          ? String(initialPreset.devicePixelRatio)
          : ''
      );
      setNotes(initialPreset.notes || '');
    } else {
      setName('Custom Breakpoint');
      setWidth('425');
      setHeight('860');
      setDpr('');
      setNotes('');
    }
    setError(null);

    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, initialPreset, onClose]);

  if (!open) return null;

  const liveCheck = validateCustomViewportInput({ name, width, height, dpr, notes });

  const handleSwap = () => {
    setWidth(height);
    setHeight(width);
  };

  const handleSubmit = (addToWorkspaceNow) => {
    const res = validateCustomViewportInput({ name, width, height, dpr, notes });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setError(null);
    onSave({ name, width, height, dpr, notes }, addToWorkspaceNow);
  };

  return (
    <div
      className="modal-backdrop"
    >
      <div
        className="modal-panel"
        style={{ maxWidth: 480 }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="custom-vp-title"
      >
        <div className="modal-header">
          <h2 id="custom-vp-title" style={{ margin: 0, fontSize: 15.5, fontWeight: 700 }}>
            {initialPreset ? 'Edit Custom Viewport Preset' : 'Create Custom Viewport'}
          </h2>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={onClose}
            aria-label="Close custom viewport dialog"
          >
            <X size={16} />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSubmit(allowAddDirectly && !initialPreset);
          }}
        >
          <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
            {error && <ErrorNotice variant="error">{error}</ErrorNotice>}
            {liveCheck.ok && liveCheck.warning && (
              <ErrorNotice variant="warning">{liveCheck.warning}</ErrorNotice>
            )}

            <div>
              <label className="field-label" htmlFor="cvp-name">
                Preset Name
              </label>
              <input
                id="cvp-name"
                className="input"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Figma Mobile Frame 425px"
                required
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: 8, alignItems: 'end' }}>
              <div>
                <label className="field-label" htmlFor="cvp-width">
                  Width (CSS px)
                </label>
                <input
                  id="cvp-width"
                  className="input mono"
                  type="text"
                  inputMode="numeric"
                  value={width}
                  onChange={(e) => setWidth(e.target.value)}
                  required
                />
              </div>
              <button
                type="button"
                className="btn btn-icon"
                onClick={handleSwap}
                title="Swap width and height (rotate orientation)"
                aria-label="Swap width and height"
              >
                <ArrowLeftRight size={15} />
              </button>
              <div>
                <label className="field-label" htmlFor="cvp-height">
                  Height (CSS px)
                </label>
                <input
                  id="cvp-height"
                  className="input mono"
                  type="text"
                  inputMode="numeric"
                  value={height}
                  onChange={(e) => setHeight(e.target.value)}
                  required
                />
              </div>
            </div>

            <div>
              <label className="field-label" htmlFor="cvp-dpr">
                Device Pixel Ratio Metadata (Optional — Reference Only)
              </label>
              <input
                id="cvp-dpr"
                className="input mono"
                type="text"
                inputMode="decimal"
                value={dpr}
                onChange={(e) => setDpr(e.target.value)}
                placeholder="e.g., 2 or 3 (leave blank if N/A)"
              />
              <div className="field-hint">
                Displayed as reference metadata on cards; browser iframes use the host OS display DPR.
              </div>
            </div>

            <div>
              <label className="field-label" htmlFor="cvp-notes">
                Notes (Optional)
              </label>
              <textarea
                id="cvp-notes"
                className="textarea"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g., Header nav collapses below 890px"
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
            {allowAddDirectly && !initialPreset && (
              <button
                type="button"
                className="btn"
                onClick={() => handleSubmit(false)}
              >
                Save Preset Only
              </button>
            )}
            <button type="submit" className="btn btn-primary">
              {initialPreset
                ? 'Save Changes'
                : allowAddDirectly
                  ? 'Save & Add to Workspace'
                  : 'Create Preset'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
