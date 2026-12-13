import React, { useEffect, useMemo, useState } from 'react';
import { MonitorSmartphone, Plus, Trash2, Play, ShieldAlert } from '../icons';
import { LayoutSwitcher } from '../components/LayoutSwitcher';
import { PreviewGrid } from '../components/PreviewGrid';
import { EmptyState } from '../components/EmptyState';
import { analyzeTargetUrl } from '../services/preflight';

export function WorkspacePage({ targetUrl, targetInfo, previewManager, collections, preferences, onOpenAddViewport, onOpenCustomModal, onClearAllConfirm, notify }) {
  const { viewports, layout, setLayout, scaleMode, setScaleMode, zoom, setZoom, focusedInstanceId, setFocusedInstanceId, globalReloadNonce, addViewports, removeViewport, rotateViewport, restoreOriginalDimensions, updateViewportDimensions, updateViewportMockup, duplicateViewportCard, togglePauseViewport, pauseExcessViewports, resumeAllViewports, reloadSingleViewport } = previewManager;
  const framesOn = preferences.deviceFramesEnabled !== false;
  const [alertDismissedFor, setAlertDismissedFor] = useState('');
  const analysis = useMemo(() => analyzeTargetUrl(targetInfo), [targetUrl]);
  useEffect(() => { setAlertDismissedFor(''); }, [targetUrl]);

  const unpausedCount = viewports.filter((v) => !v.paused).length;
  const pausedCount = viewports.length - unpausedCount;
  const warnThreshold = preferences.performanceWarningThreshold || 8;
  const showHeavyFrameWarning = unpausedCount > warnThreshold && layout !== 'focus';
  const handleApplyCollection = (collection) => { addViewports(collection.items, true); notify(`Loaded collection "${collection.name}" (${collection.items.length} viewports).`, 'success'); };
  const handleSwitchToFocusCard = (id) => { setFocusedInstanceId(id); setLayout('focus'); };
  const switcherProps = { layout, onChangeLayout: setLayout, scaleMode, onChangeScaleMode: setScaleMode, zoom, onChangeZoom: setZoom, collections, onApplyCollection: handleApplyCollection };

  return <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
    <div className="desktop-only" style={{ width: '100%' }}><LayoutSwitcher {...switcherProps} /></div>
    {analysis?.reason && alertDismissedFor !== targetUrl && <div className="info-bar" role="status" style={{ alignItems: 'flex-start' }}><ShieldAlert size={16} style={{ color: 'var(--status-warning)', flexShrink: 0, marginTop: 2 }} /><div style={{ flex: 1 }}><strong>{analysis.reason}</strong><div>{analysis.message}</div></div><button type="button" className="btn btn-sm" onClick={() => setAlertDismissedFor(targetUrl)}>Dismiss</button></div>}
    {showHeavyFrameWarning && <div className="info-bar"><ShieldAlert size={15} style={{ color: 'var(--status-warning)' }} /><strong style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{unpausedCount} live frames</strong><span style={{ flex: 1, minWidth: 180 }}>Many simultaneous iframes can use heavy CPU and memory.</span><button type="button" className="btn btn-sm" onClick={() => { pauseExcessViewports(6); notify('Paused frames beyond the first 6 — nothing was removed.', 'info'); }}>Keep first 6 live</button><button type="button" className="btn btn-sm" onClick={() => setLayout('focus')}>Focus layout</button></div>}
    {pausedCount > 0 && <div className="info-bar"><span style={{ flex: 1, minWidth: 180 }}><strong style={{ color: 'var(--text-primary)' }}>{pausedCount}</strong> card{pausedCount === 1 ? '' : 's'} paused to save memory.</span><button type="button" className="btn btn-sm" onClick={resumeAllViewports}><Play size={13} /> Resume all</button></div>}
    {viewports.length === 0 ? <EmptyState icon={MonitorSmartphone} title="No viewport cards yet" description="Add curated device presets or custom CSS viewports to compare your page at real responsive widths." actions={<><button type="button" className="btn btn-primary" onClick={onOpenAddViewport}><Plus size={15} /> Choose presets</button><button type="button" className="btn" onClick={onOpenCustomModal}>Custom CSS viewport</button></>} /> : <>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: -4 }}><button type="button" className="btn btn-sm btn-ghost" onClick={onClearAllConfirm} title="Remove every card from the workspace"><Trash2 size={13} /> Clear cards</button></div>
      <PreviewGrid viewports={viewports} targetUrl={targetUrl} targetInfo={targetInfo} sandboxMode={preferences.sandboxMode || 'standard'} layout={layout} scaleMode={scaleMode} zoom={zoom} pauseOffscreen={Boolean(preferences.pauseOffscreenPreviews)} focusedInstanceId={focusedInstanceId} onSelectFocus={setFocusedInstanceId} globalReloadNonce={globalReloadNonce} onReload={reloadSingleViewport} onRemove={removeViewport} onRotate={rotateViewport} onRestoreOriginal={restoreOriginalDimensions} onUpdateDimensions={updateViewportDimensions} onUpdateMockup={updateViewportMockup} onDuplicate={duplicateViewportCard} onTogglePause={togglePauseViewport} onSwitchToFocusCard={handleSwitchToFocusCard} notify={notify} framesOn={framesOn} />
    </>}
  </div>;
}
