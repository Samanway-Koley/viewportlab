import React, { useState, useEffect, useMemo } from 'react';
import { X, Sliders, Plus, FolderPlus, Layers } from '../icons';
import { GENERIC_VIEWPORT_WIDTHS } from '../data/genericViewports';
import { generateWidthSweep, generateBreakpointBoundaries } from '../services/deviceData';
import { ErrorNotice } from './ErrorNotice';

export function BreakpointToolsModal({
  open,
  initialTab = 'sweep',
  onClose,
  onAddViewports,
  onSaveCollection,
  notify
}) {
  const [tab, setTab] = useState(initialTab);

  // Generic widths tab state
  const [genericHeight, setGenericHeight] = useState('840');
  const [checkedWidths, setCheckedWidths] = useState([320, 375, 768, 1024, 1440]);

  // Sweep tab state
  const [startWidth, setStartWidth] = useState('320');
  const [endWidth, setEndWidth] = useState('1200');
  const [stepSize, setStepSize] = useState('110');
  const [sweepHeight, setSweepHeight] = useState('820');
  const [collectionName, setCollectionName] = useState('Sweep 320–1200px');

  // Boundary tab state
  const [rawBreakpoints, setRawBreakpoints] = useState('640, 768, 1024, 1280');
  const [boundaryHeight, setBoundaryHeight] = useState('840');
  const [replaceExisting, setReplaceExisting] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    setTab(initialTab);
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, initialTab, onClose]);

  const sweepPreview = useMemo(
    () =>
      generateWidthSweep({
        startWidth,
        endWidth,
        stepSize,
        fixedHeight: sweepHeight,
        maxPresets: 100
      }),
    [startWidth, endWidth, stepSize, sweepHeight]
  );

  const boundaryPreview = useMemo(
    () => generateBreakpointBoundaries(rawBreakpoints, boundaryHeight),
    [rawBreakpoints, boundaryHeight]
  );

  if (!open) return null;

  const toggleGenericWidth = (w) => {
    setCheckedWidths((prev) =>
      prev.includes(w) ? prev.filter((item) => item !== w) : [...prev, w]
    );
  };

  const handleAddGenericWidths = () => {
    const h = Math.max(120, Math.min(8000, parseInt(genericHeight, 10) || 840));
    const items = GENERIC_VIEWPORT_WIDTHS.filter((g) => checkedWidths.includes(g.width)).map(
      (g) => ({
        presetId: `generic-w-${g.width}`,
        name: g.label,
        width: g.width,
        height: h,
        isGenericPreset: true
      })
    );
    if (items.length === 0) {
      notify('Select at least one generic CSS viewport width first.', 'warning');
      return;
    }
    onAddViewports(items, replaceExisting);
    notify(`Added ${items.length} generic CSS viewports.`, 'success');
    onClose();
  };

  const handleApplySweep = () => {
    if (!sweepPreview.ok) return;
    onAddViewports(sweepPreview.items, replaceExisting);
    notify(`Added ${sweepPreview.items.length} width-sweep viewports to workspace.`, 'success');
    onClose();
  };

  const handleSaveSweepAsCollection = () => {
    if (!sweepPreview.ok) return;
    const saved = onSaveCollection(
      collectionName.trim() || `Sweep ${startWidth}–${endWidth}px`,
      sweepPreview.items,
      `Generated width sweep (${startWidth}–${endWidth}px, step ${stepSize}px)`
    );
    notify(`Saved "${saved.name}" (${sweepPreview.items.length} viewports) to Device Collections.`, 'success');
  };

  const handleApplyBoundaries = () => {
    if (!boundaryPreview.ok) return;
    onAddViewports(boundaryPreview.items, replaceExisting);
    notify(`Added ${boundaryPreview.items.length} breakpoint boundary viewports.`, 'success');
    onClose();
  };

  return (
    <div
      className="modal-backdrop"
    >
      <div
        className="modal-panel modal-panel-wide"
        style={{ maxWidth: 680 }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="bp-tools-title"
      >
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Sliders size={18} style={{ color: 'var(--accent-primary)' }} />
            <h2 id="bp-tools-title" style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>
              Breakpoint & Viewport Generators
            </h2>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={onClose}
            aria-label="Close breakpoint generator dialog"
          >
            <X size={16} />
          </button>
        </div>

        <div
          role="tablist"
          aria-label="Breakpoint generator tools"
          style={{
            display: 'flex',
            gap: 6,
            padding: '8px 18px',
            borderBottom: '1px solid var(--border-subtle)',
            background: 'var(--bg-surface-elevated)',
            overflowX: 'auto'
          }}
        >
          <button
            role="tab"
            type="button"
            aria-selected={tab === 'sweep'}
            className={`btn btn-sm ${tab === 'sweep' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setTab('sweep')}
          >
            Width Sweep
          </button>
          <button
            role="tab"
            type="button"
            aria-selected={tab === 'boundaries'}
            className={`btn btn-sm ${tab === 'boundaries' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setTab('boundaries')}
          >
            Boundary Audit (bp ± 1px)
          </button>
          <button
            role="tab"
            type="button"
            aria-selected={tab === 'generic'}
            className={`btn btn-sm ${tab === 'generic' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setTab('generic')}
          >
            Common CSS Widths (320–3440px)
          </button>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {tab === 'sweep' && (
            <>
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 13 }}>
                Step systematically across a CSS width range to catch awkward intermediate widths where layouts wrap or overflow.
              </p>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(125px, 1fr))',
                  gap: 10
                }}
              >
                <div>
                  <label className="field-label" htmlFor="sweep-start">
                    Start Width (px)
                  </label>
                  <input
                    id="sweep-start"
                    className="input mono"
                    type="text"
                    inputMode="numeric"
                    value={startWidth}
                    onChange={(e) => setStartWidth(e.target.value)}
                  />
                </div>
                <div>
                  <label className="field-label" htmlFor="sweep-end">
                    End Width (px)
                  </label>
                  <input
                    id="sweep-end"
                    className="input mono"
                    type="text"
                    inputMode="numeric"
                    value={endWidth}
                    onChange={(e) => setEndWidth(e.target.value)}
                  />
                </div>
                <div>
                  <label className="field-label" htmlFor="sweep-step">
                    Step Size (px)
                  </label>
                  <input
                    id="sweep-step"
                    className="input mono"
                    type="text"
                    inputMode="numeric"
                    value={stepSize}
                    onChange={(e) => setStepSize(e.target.value)}
                  />
                </div>
                <div>
                  <label className="field-label" htmlFor="sweep-height">
                    Fixed Height (px)
                  </label>
                  <input
                    id="sweep-height"
                    className="input mono"
                    type="text"
                    inputMode="numeric"
                    value={sweepHeight}
                    onChange={(e) => setSweepHeight(e.target.value)}
                  />
                </div>
              </div>

              {!sweepPreview.ok ? (
                <ErrorNotice variant="error">{sweepPreview.error}</ErrorNotice>
              ) : (
                <>
                  {sweepPreview.heavyWarning && (
                    <ErrorNotice variant="warning">{sweepPreview.heavyWarning}</ErrorNotice>
                  )}

                  <div
                    style={{
                      padding: 12,
                      borderRadius: 'var(--radius-md)',
                      background: 'var(--bg-surface-elevated)',
                      border: '1px solid var(--border-subtle)'
                    }}
                  >
                    <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 8 }}>
                      Generated Preview ({sweepPreview.items.length} viewports):
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: 6,
                        maxHeight: 135,
                        overflowY: 'auto'
                      }}
                    >
                      {sweepPreview.items.map((item) => (
                        <span key={item.presetId} className="badge mono">
                          {item.width}×{item.height}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 8, alignItems: 'end', flexWrap: 'wrap' }}>
                    <div style={{ flex: '1 1 220px' }}>
                      <label className="field-label" htmlFor="sweep-col-name">
                        Optional: Save Sweep as Reusable Device Collection
                      </label>
                      <input
                        id="sweep-col-name"
                        className="input"
                        type="text"
                        value={collectionName}
                        onChange={(e) => setCollectionName(e.target.value)}
                      />
                    </div>
                    <button
                      type="button"
                      className="btn"
                      onClick={handleSaveSweepAsCollection}
                    >
                      <FolderPlus size={15} /> Save Collection
                    </button>
                  </div>
                </>
              )}
            </>
          )}

          {tab === 'boundaries' && (
            <>
              <ErrorNotice variant="info">
                Viewport Lab cannot read external cross-origin stylesheets automatically. Enter your CSS framework or custom media query breakpoints below to test exact{' '}
                <code className="mono">bp - 1px</code>, <code className="mono">bp</code>, and{' '}
                <code className="mono">bp + 1px</code> off-by-one boundaries.
              </ErrorNotice>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 150px', gap: 10 }}>
                <div>
                  <label className="field-label" htmlFor="bp-list-input">
                    Target Breakpoints (comma or space separated px)
                  </label>
                  <input
                    id="bp-list-input"
                    className="input mono"
                    type="text"
                    value={rawBreakpoints}
                    onChange={(e) => setRawBreakpoints(e.target.value)}
                    placeholder="e.g., 640, 768, 1024, 1280"
                  />
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
                    <button
                      type="button"
                      className="btn btn-sm btn-ghost"
                      onClick={() => setRawBreakpoints('640, 768, 1024, 1280, 1536')}
                    >
                      Tailwind Preset
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-ghost"
                      onClick={() => setRawBreakpoints('576, 768, 992, 1200, 1400')}
                    >
                      Bootstrap Preset
                    </button>
                  </div>
                </div>

                <div>
                  <label className="field-label" htmlFor="bp-height-input">
                    Viewport Height (px)
                  </label>
                  <input
                    id="bp-height-input"
                    className="input mono"
                    type="text"
                    inputMode="numeric"
                    value={boundaryHeight}
                    onChange={(e) => setBoundaryHeight(e.target.value)}
                  />
                </div>
              </div>

              {!boundaryPreview.ok ? (
                <ErrorNotice variant="error">{boundaryPreview.error}</ErrorNotice>
              ) : (
                <>
                  {boundaryPreview.heavyWarning && (
                    <ErrorNotice variant="warning">{boundaryPreview.heavyWarning}</ErrorNotice>
                  )}
                  <div
                    style={{
                      padding: 12,
                      borderRadius: 'var(--radius-md)',
                      background: 'var(--bg-surface-elevated)',
                      border: '1px solid var(--border-subtle)'
                    }}
                  >
                    <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 8 }}>
                      Boundary Test Triplets ({boundaryPreview.items.length} viewports):
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {boundaryPreview.items.map((item) => (
                        <span
                          key={item.presetId}
                          className={`badge mono ${item.name.includes('exact') ? 'badge-accent' : ''}`}
                        >
                          {item.name}
                        </span>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </>
          )}

          {tab === 'generic' && (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'end', gap: 12, flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: 200 }}>
                  <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>
                    Generic CSS viewport test widths from 320px to 3440px (not tied to a single physical device model).
                  </p>
                </div>
                <div style={{ width: 150 }}>
                  <label className="field-label" htmlFor="generic-shared-height">
                    Default Height (px)
                  </label>
                  <input
                    id="generic-shared-height"
                    className="input mono"
                    type="number"
                    min={120}
                    max={8000}
                    value={genericHeight}
                    onChange={(e) => setGenericHeight(e.target.value)}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => setCheckedWidths(GENERIC_VIEWPORT_WIDTHS.map((g) => g.width))}
                >
                  Select All ({GENERIC_VIEWPORT_WIDTHS.length})
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => setCheckedWidths([320, 375, 768, 1024, 1440])}
                >
                  Select Core 5
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-ghost"
                  onClick={() => setCheckedWidths([])}
                >
                  Clear
                </button>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
                  gap: 8,
                  maxHeight: 240,
                  overflowY: 'auto',
                  padding: 4
                }}
              >
                {GENERIC_VIEWPORT_WIDTHS.map((item) => {
                  const checked = checkedWidths.includes(item.width);
                  return (
                    <label
                      key={item.width}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '8px 10px',
                        borderRadius: 'var(--radius-sm)',
                        border: `1px solid ${checked ? 'var(--accent-primary)' : 'var(--border-subtle)'}`,
                        background: checked ? 'var(--accent-primary-soft)' : 'var(--bg-surface-elevated)',
                        cursor: 'pointer',
                        fontSize: 12.5
                      }}
                    >
                      <input
                        type="checkbox" className="check"
                        checked={checked}
                        onChange={() => toggleGenericWidth(item.width)}
                      />
                      <span className="mono" style={{ fontWeight: 600, whiteSpace: 'nowrap', flexShrink: 0, fontVariantNumeric: 'tabular-nums' }}>
                        {item.width}px
                      </span>
                      <span style={{ color: 'var(--text-secondary)', fontSize: 11.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {item.label.split('—')[1]}
                      </span>
                    </label>
                  );
                })}
              </div>
            </>
          )}

          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              fontSize: 12.5,
              color: 'var(--text-secondary)',
              cursor: 'pointer'
            }}
          >
            <input
              type="checkbox" className="check"
              checked={replaceExisting}
              onChange={(e) => setReplaceExisting(e.target.checked)}
            />
            Replace existing workspace cards instead of appending
          </label>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          {tab === 'sweep' && (
            <button
              type="button"
              className="btn btn-primary"
              disabled={!sweepPreview.ok}
              onClick={handleApplySweep}
            >
              <Plus size={15} /> Add {sweepPreview.ok ? sweepPreview.items.length : ''} Sweep Viewports
            </button>
          )}
          {tab === 'boundaries' && (
            <button
              type="button"
              className="btn btn-primary"
              disabled={!boundaryPreview.ok}
              onClick={handleApplyBoundaries}
            >
              <Layers size={15} /> Add {boundaryPreview.ok ? boundaryPreview.items.length : ''} Boundary Viewports
            </button>
          )}
          {tab === 'generic' && (
            <button
              type="button"
              className="btn btn-primary"
              disabled={checkedWidths.length === 0}
              onClick={handleAddGenericWidths}
            >
              <Plus size={15} /> Add {checkedWidths.length} Generic Widths
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
