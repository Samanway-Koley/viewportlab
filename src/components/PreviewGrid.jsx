import React, { useRef } from 'react';
import { PreviewCard } from './PreviewCard';
import { useSlidingIndicator } from '../hooks/useSlidingIndicator';

export function PreviewGrid(props) {
  const { viewports, layout, focusedInstanceId, onSelectFocus } = props;
  const focusStripRef = useRef(null);
  const focusIndicatorStyle = useSlidingIndicator(focusStripRef, `${focusedInstanceId}-${layout}-${viewports.length}`);
  const card = (item, cardLayout = layout) => <PreviewCard key={item.instanceId} item={item} {...props} layout={cardLayout} pauseOffscreen={cardLayout === 'focus' ? false : props.pauseOffscreen} onFocusCard={props.onSwitchToFocusCard} />;
  const selectedId = (viewports.find((v) => v.instanceId === focusedInstanceId) || viewports[0])?.instanceId;
  const cls = layout === 'focus' ? 'preview-focus-cards' : layout === 'strip' ? 'preview-strip' : layout === 'compact' ? 'preview-compact' : 'preview-grid';
  return <div className="preview-canvas">
    {layout === 'focus' && <div className="focus-selector-strip has-indicator" role="tablist" aria-label="Select focused viewport" ref={focusStripRef}><span className="slide-indicator" style={focusIndicatorStyle} aria-hidden="true" />{viewports.map((vp) => { const selected = selectedId === vp.instanceId; return <button key={vp.instanceId} role="tab" aria-selected={selected} data-slide-active={selected ? 'true' : 'false'} type="button" className={`segmented-item ${selected ? 'active' : ''}`} onClick={() => onSelectFocus(vp.instanceId)}><span>{vp.name}</span><span className="mono" style={{ opacity: .7, fontSize: 11 }}>{vp.width}×{vp.height}</span></button>; })}</div>}
    <div className={cls}>{viewports.map((item) => <div key={item.instanceId} className="preview-card-slot" style={layout === 'focus' ? { display: item.instanceId === selectedId ? 'block' : 'none' } : undefined}>{card(item, layout)}</div>)}</div>
  </div>;
}
