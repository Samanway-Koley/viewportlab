import React, { useRef } from 'react';
import { PreviewCard } from './PreviewCard';
import { useSlidingIndicator } from '../hooks/useSlidingIndicator';

export function PreviewGrid({
  viewports,
  targetUrl,
  targetInfo,
  sandboxMode,
  layout,
  scaleMode,
  zoom,
  pauseOffscreen,
  focusedInstanceId,
  onSelectFocus,
  globalReloadNonce,
  onReload,
  onRemove,
  onRotate,
  onRestoreOriginal,
  onUpdateDimensions,
  onDuplicate,
  onTogglePause,
  onSwitchToFocusCard,
  notify
}) {
  const focusStripRef = useRef(null);
  const focusIndicatorStyle = useSlidingIndicator(focusStripRef, `${focusedInstanceId}-${layout}-${viewports.length}`);

  if (layout === 'focus') {
    const activeCard =
      viewports.find((v) => v.instanceId === focusedInstanceId) || viewports[0];

    return (
      <div className="preview-focus-shell">
        <div
          className="focus-selector-strip has-indicator"
          role="tablist"
          aria-label="Select focused viewport"
          ref={focusStripRef}
        >
          <span className="slide-indicator" style={focusIndicatorStyle} aria-hidden="true" />
          {viewports.map((vp) => {
            const isSelected = activeCard?.instanceId === vp.instanceId;
            return (
              <button
                key={vp.instanceId}
                role="tab"
                aria-selected={isSelected}
                data-slide-active={isSelected ? 'true' : 'false'}
                type="button"
                className={`segmented-item ${isSelected ? 'active' : ''}`}
                onClick={() => onSelectFocus(vp.instanceId)}
              >
                <span>{vp.name}</span>
                <span className="mono" style={{ opacity: 0.7, fontSize: 11 }}>
                  {vp.width}×{vp.height}
                </span>
              </button>
            );
          })}
        </div>

        {activeCard && (
          <PreviewCard
            key={activeCard.instanceId}
            item={activeCard}
            targetUrl={targetUrl}
            targetInfo={targetInfo}
            sandboxMode={sandboxMode}
            layout="focus"
            scaleMode={scaleMode}
            zoom={zoom}
            pauseOffscreen={false}
            globalReloadNonce={globalReloadNonce}
            onReload={onReload}
            onRemove={onRemove}
            onRotate={onRotate}
            onRestoreOriginal={onRestoreOriginal}
            onUpdateDimensions={onUpdateDimensions}
            onDuplicate={onDuplicate}
            onTogglePause={onTogglePause}
            onFocusCard={onSwitchToFocusCard}
            notify={notify}
          />
        )}
      </div>
    );
  }

  const containerClass =
    layout === 'strip'
      ? 'preview-strip'
      : layout === 'compact'
        ? 'preview-compact'
        : 'preview-grid';

  return (
    <div className={containerClass}>
      {viewports.map((item) => (
        <PreviewCard
          key={item.instanceId}
          item={item}
          targetUrl={targetUrl}
          targetInfo={targetInfo}
          sandboxMode={sandboxMode}
          layout={layout}
          scaleMode={scaleMode}
          zoom={zoom}
          pauseOffscreen={pauseOffscreen}
          globalReloadNonce={globalReloadNonce}
          onReload={onReload}
          onRemove={onRemove}
          onRotate={onRotate}
          onRestoreOriginal={onRestoreOriginal}
          onUpdateDimensions={onUpdateDimensions}
          onDuplicate={onDuplicate}
          onTogglePause={onTogglePause}
          onFocusCard={onSwitchToFocusCard}
          notify={notify}
        />
      ))}
    </div>
  );
}
