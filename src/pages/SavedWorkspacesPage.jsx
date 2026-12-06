import React, { useState, useRef } from 'react';
import {
  Bookmark,
  Play,
  Edit3,
  Copy,
  Trash2,
  Download,
  Upload,
  Check,
  Save
} from '../icons';
import { EmptyState } from '../components/EmptyState';
import { ErrorNotice } from '../components/ErrorNotice';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { triggerFileDownload, validateImportedWorkspaceJson } from '../services/exportImport';

export function SavedWorkspacesPage({
  savedWorkspaces,
  onLoadWorkspace,
  onSaveCurrentPrompt,
  onRenameWorkspace,
  onDuplicateWorkspace,
  onDeleteWorkspace,
  onImportWorkspaces,
  notify
}) {
  const [renamingId, setRenamingId] = useState(null);
  const [renameText, setRenameText] = useState('');
  const [importError, setImportError] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const fileRef = useRef(null);

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const raw = await file.text();
      const validated = validateImportedWorkspaceJson(raw);
      if (!validated.ok) {
        setImportError(validated.error);
        return;
      }
      setImportError(null);
      if (validated.mode === 'bundle') {
        onImportWorkspaces(validated.workspaces);
        notify(`Imported ${validated.workspaces.length} saved workspaces.`, 'success');
      } else {
        onImportWorkspaces([validated.workspace]);
        notify(`Imported workspace "${validated.workspace.name}".`, 'success');
      }
    } catch {
      setImportError('Unable to read JSON file.');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="page-toolbar" style={{ marginBottom: 0 }}>
        <p className="page-lede">
          Stored strictly in your browser&apos;s <code className="mono">localStorage</code> — never uploaded
          to any external server. Export JSON backups anytime.
        </p>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            style={{ display: 'none' }}
            onChange={handleImportFile}
          />
          <button type="button" className="btn" onClick={() => fileRef.current?.click()}>
            <Upload size={14} /> Import JSON
          </button>

          {savedWorkspaces.length > 0 && (
            <button
              type="button"
              className="btn"
              onClick={() => {
                triggerFileDownload(
                  `viewport-lab-workspaces-${new Date().toISOString().slice(0, 10)}.json`,
                  JSON.stringify({ schemaVersion: 1, workspaces: savedWorkspaces }, null, 2)
                );
                notify('Exported all saved workspaces.', 'success');
              }}
            >
              <Download size={14} /> Export All ({savedWorkspaces.length})
            </button>
          )}

          <button type="button" className="btn btn-primary" onClick={onSaveCurrentPrompt}>
            <Save size={14} /> Save Current Workspace
          </button>
        </div>
      </div>

      {importError && (
        <ErrorNotice variant="error" title="Import Rejected" onDismiss={() => setImportError(null)}>
          {importError}
        </ErrorNotice>
      )}

      {savedWorkspaces.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="No Saved Workspaces Yet"
          description="Save your current target URL, viewport presets, layout mode, and zoom configuration locally, or import an exported JSON configuration."
          actions={
            <>
              <button type="button" className="btn btn-primary" onClick={onSaveCurrentPrompt}>
                <Save size={15} /> Save Active Workspace
              </button>
              <button type="button" className="btn" onClick={() => fileRef.current?.click()}>
                <Upload size={15} /> Import Workspace JSON
              </button>
            </>
          }
        />
      ) : (
        <div className="device-library-grid">
          {savedWorkspaces.map((ws) => {
            const isRenaming = renamingId === ws.id;
            return (
              <article
                key={ws.id}
                style={{
                  padding: 14,
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 12
                }}
              >
                <div>
                  {isRenaming ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (renameText.trim()) {
                          onRenameWorkspace(ws.id, renameText.trim());
                          setRenamingId(null);
                        }
                      }}
                      style={{ display: 'flex', gap: 6 }}
                    >
                      <input
                        className="input"
                        value={renameText}
                        onChange={(e) => setRenameText(e.target.value)}
                        autoFocus
                      />
                      <button type="submit" className="btn btn-sm btn-primary">
                        <Check size={13} />
                      </button>
                    </form>
                  ) : (
                    <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>{ws.name}</h2>
                  )}

                  <div
                    className="mono"
                    style={{
                      fontSize: 12,
                      color: 'var(--accent-primary)',
                      marginTop: 5,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap'
                    }}
                    title={ws.targetUrl}
                  >
                    {ws.targetUrl || '(No URL configured)'}
                  </div>

                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 10 }}>
                    <span className="badge">{ws.viewports?.length || 0} viewports</span>
                    <span className="badge">Layout: {ws.layout || 'grid'}</span>
                  </div>

                  <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginTop: 8 }}>
                    {(ws.viewports || []).slice(0, 5).map((vp, idx) => (
                      <span key={`${ws.id}-vp-${idx}`} className="badge mono">
                        {vp.width}×{vp.height}
                      </span>
                    ))}
                    {(ws.viewports || []).length > 5 && (
                      <span className="badge">+{ws.viewports.length - 5}</span>
                    )}
                  </div>

                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 8 }}>
                    Updated {new Date(ws.updatedAt || ws.createdAt || Date.now()).toLocaleString()}
                  </div>
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 6,
                    paddingTop: 10,
                    borderTop: '1px solid var(--border-subtle)',
                    flexWrap: 'wrap'
                  }}
                >
                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    onClick={() => onLoadWorkspace(ws)}
                  >
                    <Play size={13} /> Open Workspace
                  </button>

                  <div style={{ display: 'flex', gap: 4 }}>
                    <button
                      type="button"
                      className="btn btn-sm btn-ghost"
                      onClick={() => {
                        setRenamingId(ws.id);
                        setRenameText(ws.name);
                      }}
                      title="Rename workspace"
                      aria-label={`Rename ${ws.name}`}
                    >
                      <Edit3 size={13} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-ghost"
                      onClick={() => onDuplicateWorkspace(ws)}
                      title="Duplicate workspace"
                      aria-label={`Duplicate ${ws.name}`}
                    >
                      <Copy size={13} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-ghost"
                      onClick={() => {
                        triggerFileDownload(
                          `${ws.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`,
                          JSON.stringify(ws, null, 2)
                        );
                        notify(`Exported "${ws.name}" JSON.`, 'success');
                      }}
                      title="Download workspace JSON"
                      aria-label={`Download ${ws.name} JSON`}
                    >
                      <Download size={13} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-ghost"
                      onClick={() => setPendingDelete(ws)}
                      title="Delete workspace"
                      aria-label={`Delete ${ws.name}`}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete Saved Workspace?"
        danger
        confirmLabel="Delete Workspace"
        message={
          pendingDelete
            ? `Permanently delete saved workspace "${pendingDelete.name}" from browser storage?`
            : ''
        }
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) {
            onDeleteWorkspace(pendingDelete.id);
            setPendingDelete(null);
          }
        }}
      />
    </div>
  );
}
