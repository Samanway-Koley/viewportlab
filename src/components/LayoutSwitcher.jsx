import React, { useId } from 'react';
import { LayoutGrid, Columns3, Maximize2, Minimize2, FolderOpen } from '../icons';
import { Segmented } from './Segmented';

const LAYOUT_OPTIONS = [
  { id: 'grid', label: 'Grid', icon: LayoutGrid, title: 'Responsive multi-column grid' },
  { id: 'strip', label: 'Strip', icon: Columns3, title: 'Side-by-side horizontal strip' },
  { id: 'focus', label: 'Focus', icon: Maximize2, title: 'One large preview with a viewport switcher' },
  { id: 'compact', label: 'Compact', icon: Minimize2, title: 'Compact overview cards' }
];

const SCALE_OPTIONS = [
  { id: 'fit', label: 'Auto-fit', title: 'Fit each preview to its card (CSS viewport stays exact)' },
  { id: 'manual', label: 'Manual', title: 'Set a fixed visual display scale' }
];

export function LayoutSwitcher({
  layout,
  onChangeLayout,
  scaleMode,
  onChangeScaleMode,
  zoom,
  onChangeZoom,
  collections = [],
  onApplyCollection,
  stacked = false
}) {
  const collectionId = useId();
  const zoomId = useId();
  return (
    <div
      className={stacked ? 'stacked-workspace-tools' : 'workspace-toolbar'}
      style={stacked ? { display: 'flex', flexDirection: 'column', gap: 10, width: '100%' } : undefined}
    >
      <div
        className="toolbar-group"
        style={stacked ? { flexDirection: 'column', alignItems: 'stretch', gap: 8 } : undefined}
      >
        {!stacked && <span className="toolbar-label">Layout</span>}
        <Segmented
          options={LAYOUT_OPTIONS}
          value={layout}
          onChange={onChangeLayout}
          ariaLabel="Preview layout mode"
          className={stacked ? 'layout-segments-stacked' : ''}
        />

        <label htmlFor={collectionId} className="sr-only">
          Load a saved device collection
        </label>
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            width: stacked ? '100%' : undefined
          }}
        >
          <FolderOpen size={14} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
          <select
            id={collectionId}
            aria-label="Load a saved device collection"
            className="select"
            style={{
              width: stacked ? '100%' : 'auto',
              height: 32,
              fontSize: 12.5
            }}
            value=""
            onChange={(e) => {
              const found = collections.find((c) => c.id === e.target.value);
              if (found) onApplyCollection(found);
            }}
          >
            <option value="">Load collection…</option>
            {collections.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.items.length})
              </option>
            ))}
          </select>
        </div>
      </div>

      <div
        className="toolbar-group"
        style={stacked ? { flexDirection: 'column', alignItems: 'stretch', gap: 8 } : undefined}
      >
        {!stacked && <span className="toolbar-label">Scale</span>}
        <Segmented
          options={SCALE_OPTIONS}
          value={scaleMode}
          onChange={onChangeScaleMode}
          ariaLabel="Preview scaling mode"
        />

        {scaleMode === 'manual' && (
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              width: stacked ? '100%' : undefined
            }}
          >
            <label htmlFor={zoomId} className="sr-only">
              Visual preview scale percentage
            </label>
            <input
              id={zoomId}
              type="range"
              className="range"
              min="0.25"
              max="1"
              step="0.05"
              value={zoom}
              onChange={(e) => onChangeZoom(Number(e.target.value))}
              style={{ width: stacked ? '100%' : 92, minWidth: 0 }}
            />
            <span className="badge mono" style={{ minWidth: 44, justifyContent: 'center' }}>
              {Math.round(zoom * 100)}%
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
