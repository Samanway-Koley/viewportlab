import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  X,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Info,
  Plus,
  RotateCw,
  Save,
  Share2
} from '../icons';
import {
  validateTargetUrl,
  getEmbeddingRestrictionNotice,
  isMixedContentBlocked
} from '../services/urlValidation';
import {
  loadAllStoredState,
  saveWorkspacesList,
  savePreferences,
  saveRecentUrls,
  saveActiveDraft,
  clearAllLocalAppData,
  DEFAULT_PREFERENCES
} from '../services/workspaceStorage';
import { applyResolvedThemeToDocument, normalizeThemeMode } from '../services/theme';
import { parseShareHash } from '../services/shareConfig';
import { DEFAULT_STARTER_COLLECTIONS } from '../data/genericViewports';
import { useDeviceLibrary } from '../hooks/useDeviceLibrary';
import { usePreviewManager } from '../hooks/usePreviewManager';
import { getRouteFromHash } from './routes';

import { AppSidebar } from '../components/AppSidebar';
import { UrlToolbar } from '../components/UrlToolbar';
import { LayoutSwitcher } from '../components/LayoutSwitcher';
import { DevicePicker } from '../components/DevicePicker';
import { CustomViewportDialog } from '../components/CustomViewportDialog';
import { BreakpointToolsModal } from '../components/BreakpointToolsModal';
import { ShareSetupDialog } from '../components/ShareSetupDialog';
import { SaveWorkspaceDialog } from '../components/SaveWorkspaceDialog';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { CommandPaletteModal } from '../components/CommandPaletteModal';
import { PopupShell } from '../components/PopupShell';

import { WorkspacePage } from '../pages/WorkspacePage';
import { DeviceLibraryPage } from '../pages/DeviceLibraryPage';
import { SavedWorkspacesPage } from '../pages/SavedWorkspacesPage';
import { SettingsPage } from '../pages/SettingsPage';

// Link opened by the sidebar GitHub icon. Change to your repository URL.
const GITHUB_URL = 'https://github.com/Samanway-Koley/viewportlab';

const PAGE_META = {
  workspace: {
    title: 'Workspace',
    subtitle: 'Compare one URL across multiple exact CSS viewports'
  },
  devices: {
    title: 'Device Library',
    subtitle: 'Curated viewport presets, custom sizes, and reusable collections'
  },
  saved: {
    title: 'Saved Workspaces',
    subtitle: 'Locally stored configurations with JSON import and export'
  },
  settings: {
    title: 'Settings',
    subtitle: 'Appearance, performance guardrails, privacy, and local data'
  }
};

function WorkspaceApp() {
  const initialStored = useMemo(() => loadAllStoredState(), []);
  const initialShare = useMemo(
    () => (typeof window !== 'undefined' ? parseShareHash(window.location.hash) : null),
    []
  );

  // Toast / aria-live notifications
  const [toasts, setToasts] = useState([]);
  const [liveStatusMessage, setLiveStatusMessage] = useState('');

  const notify = useCallback((message, variant = 'info') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setLiveStatusMessage(message);
    setToasts((prev) => [...prev.slice(-3), { id, message, variant }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  // Route & mobile drawer
  const [activeRoute, setActiveRoute] = useState(() =>
    typeof window !== 'undefined' ? getRouteFromHash(window.location.hash) : 'workspace'
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Preferences & storage state
  const [preferences, setPreferences] = useState(initialStored.preferences);
  const [savedWorkspaces, setSavedWorkspaces] = useState(initialStored.savedWorkspaces);
  const [recentUrls, setRecentUrls] = useState(initialStored.recentUrls);

  // No demo site is loaded by default — the user pastes their own URL.
  const initialTargetUrl =
    initialShare?.ok && initialShare.config.targetUrl
      ? initialShare.config.targetUrl
      : initialStored.activeDraft?.targetUrl || '';

  const [urlInput, setUrlInput] = useState(initialTargetUrl);
  const [activeUrlInfo, setActiveUrlInfo] = useState(() => {
    if (!initialTargetUrl) return null;
    const checked = validateTargetUrl(initialTargetUrl);
    return checked.ok ? checked : null;
  });
  const [urlError, setUrlError] = useState(null);

  // Preview Manager & Device Library Hooks
  const previewManager = usePreviewManager(
    initialShare?.ok ? initialShare.config : initialStored.activeDraft,
    initialStored.preferences
  );

  const deviceLib = useDeviceLibrary({
    initialCustomPresets: initialStored.customPresets,
    initialCollections: initialStored.collections,
    notify
  });

  // Modals state
  const [devicePickerOpen, setDevicePickerOpen] = useState(false);
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [editingCustomPreset, setEditingCustomPreset] = useState(null);
  const [breakpointModalOpen, setBreakpointModalOpen] = useState(false);
  const [shareDialogOpen, setShareDialogOpen] = useState(false);
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [confirmClearCardsOpen, setConfirmClearCardsOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);

  // Sync Light / Dark / System theme & reduced motion onto document root
  useEffect(() => {
    const mode = normalizeThemeMode(preferences.theme);
    applyResolvedThemeToDocument(mode);
    document.documentElement.setAttribute(
      'data-reduced-motion',
      preferences.reducedMotion ? 'true' : 'false'
    );

    if (mode !== 'system' || typeof window === 'undefined' || !window.matchMedia) {
      return undefined;
    }

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleSystemThemeChange = () => applyResolvedThemeToDocument('system');

    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener('change', handleSystemThemeChange);
      return () => mediaQuery.removeEventListener('change', handleSystemThemeChange);
    }
    mediaQuery.addListener(handleSystemThemeChange);
    return () => mediaQuery.removeListener(handleSystemThemeChange);
  }, [preferences.theme, preferences.reducedMotion]);

  // Global ⌘K / Ctrl+K shortcut for search & command palette
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Surface storage or initial share messages once on mount
  useEffect(() => {
    if (initialStored.storageWarning) {
      notify(initialStored.storageWarning, 'warning');
    }
    if (initialShare) {
      if (initialShare.ok) {
        notify(
          `Loaded shared setup (${initialShare.config.viewports.length} viewports).`,
          'success'
        );
        if (initialShare.urlWarning) {
          notify(initialShare.urlWarning, 'warning');
        }
      } else {
        notify(initialShare.error, 'error');
      }
    }
  }, [initialShare, initialStored.storageWarning, notify]);

  // Listen for browser back/forward or pasted #share=... hash changes
  useEffect(() => {
    const handleHashChange = () => {
      const shareParsed = parseShareHash(window.location.hash);
      if (shareParsed) {
        if (shareParsed.ok) {
          previewManager.applyWorkspaceSnapshot(shareParsed.config);
          if (shareParsed.config.targetUrl) {
            setUrlInput(shareParsed.config.targetUrl);
            const checked = validateTargetUrl(shareParsed.config.targetUrl);
            if (checked.ok) setActiveUrlInfo(checked);
          }
          setActiveRoute('workspace');
          notify('Applied shared workspace configuration from URL hash.', 'success');
        } else {
          notify(shareParsed.error, 'error');
        }
        return;
      }
      setActiveRoute(getRouteFromHash(window.location.hash));
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [notify, previewManager]);

  // Auto-save active workspace draft locally
  useEffect(() => {
    saveActiveDraft({
      targetUrl: activeUrlInfo?.url || '',
      layout: previewManager.layout,
      scaleMode: previewManager.scaleMode,
      zoom: previewManager.zoom,
      viewports: previewManager.viewports.map((vp) => ({
        presetId: vp.presetId,
        name: vp.name,
        width: vp.width,
        height: vp.height,
        originalWidth: vp.originalWidth,
        originalHeight: vp.originalHeight,
        dpr: vp.dpr,
        category: vp.category,
        chassisCategory: vp.chassisCategory,
        bezelWidth: vp.bezelWidth,
        outerRadius: vp.outerRadius,
        innerRadius: vp.innerRadius,
        cutout: vp.cutout,
        sideButtons: vp.sideButtons,
        chinOrStand: vp.chinOrStand,
        finish: vp.finish,
        paused: vp.paused
      }))
    });
  }, [
    activeUrlInfo?.url,
    previewManager.layout,
    previewManager.scaleMode,
    previewManager.zoom,
    previewManager.viewports
  ]);

  const navigateTo = useCallback((routeId) => {
    setActiveRoute(routeId);
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', `#${routeId}`);
    }
  }, []);

  const updatePreference = useCallback(
    (key, value) => {
      setPreferences((prev) => {
        const next = { ...prev, [key]: value };
        const res = savePreferences(next);
        if (!res.ok) notify(res.error, 'warning');
        return next;
      });
    },
    [notify]
  );

  const handleSubmitUrl = useCallback(
    (rawCandidate) => {
      const res = validateTargetUrl(rawCandidate);
      if (!res.ok) {
        setUrlError(res.error);
        return;
      }
      setUrlError(null);
      setUrlInput(res.url);
      setActiveUrlInfo((prev) => {
        if (prev?.url === res.url) {
          previewManager.reloadAllViewports();
        }
        return res;
      });

      if (res.normalizedSchemeAdded) {
        notify(`Normalized URL with ${res.normalizedSchemeAdded} (${res.url}).`, 'info');
      }

      // Advisories surface as transient toasts, never as permanent banners.
      const restriction = getEmbeddingRestrictionNotice(res);
      if (isMixedContentBlocked(res)) {
        notify(
          'This is an http:// page. Browsers block it inside this https:// app — use each card’s window button to open it at the exact size.',
          'warning'
        );
      } else if (restriction) {
        notify(
          `${restriction.host} refuses embedding. Use each card’s window button to open it at the exact viewport size.`,
          'warning'
        );
      } else if (res.isLocalhost || res.isPrivateLan) {
        notify('Local target: your dev server must already be running — this app cannot start it.', 'info');
      }

      // History bar: record every tested URL locally (opt-out in Settings).
      if (preferences.rememberRecentUrls !== false) {
        setRecentUrls((prev) => {
          const updated = [res.url, ...prev.filter((u) => u !== res.url)].slice(0, 8);
          saveRecentUrls(updated);
          return updated;
        });
      }

      if (activeRoute !== 'workspace') {
        navigateTo('workspace');
      }
    },
    [activeRoute, navigateTo, notify, preferences.rememberRecentUrls, previewManager]
  );

  // Saved Workspaces CRUD
  const handleSaveWorkspace = useCallback(
    (workspaceName) => {
      const entry = {
        id: `ws-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: workspaceName,
        targetUrl: activeUrlInfo?.url || '',
        layout: previewManager.layout,
        scaleMode: previewManager.scaleMode,
        zoom: previewManager.zoom,
        viewports: previewManager.viewports.map((vp) => ({
          presetId: vp.presetId,
          name: vp.name,
          width: vp.width,
          height: vp.height,
          dpr: vp.dpr
        })),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      const next = [entry, ...savedWorkspaces];
      setSavedWorkspaces(next);
      const saved = saveWorkspacesList(next);
      if (!saved.ok) {
        notify(saved.error, 'error');
      } else {
        notify(`Saved workspace "${workspaceName}".`, 'success');
      }
    },
    [activeUrlInfo?.url, notify, previewManager, savedWorkspaces]
  );

  const handleLoadWorkspace = useCallback(
    (ws) => {
      previewManager.applyWorkspaceSnapshot(ws);
      if (ws.targetUrl) {
        setUrlInput(ws.targetUrl);
        const check = validateTargetUrl(ws.targetUrl);
        if (check.ok) {
          setActiveUrlInfo(check);
          setUrlError(null);
        }
      }
      navigateTo('workspace');
      notify(`Opened workspace "${ws.name}".`, 'success');
    },
    [navigateTo, notify, previewManager]
  );

  const handleRenameWorkspace = useCallback(
    (id, newName) => {
      const next = savedWorkspaces.map((w) =>
        w.id === id ? { ...w, name: newName, updatedAt: new Date().toISOString() } : w
      );
      setSavedWorkspaces(next);
      saveWorkspacesList(next);
      notify('Renamed saved workspace.', 'success');
    },
    [notify, savedWorkspaces]
  );

  const handleDuplicateWorkspace = useCallback(
    (ws) => {
      const copy = {
        ...ws,
        id: `ws-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: `${ws.name} (Copy)`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      const next = [copy, ...savedWorkspaces];
      setSavedWorkspaces(next);
      saveWorkspacesList(next);
      notify(`Duplicated "${ws.name}".`, 'success');
    },
    [notify, savedWorkspaces]
  );

  const handleDeleteWorkspace = useCallback(
    (id) => {
      const next = savedWorkspaces.filter((w) => w.id !== id);
      setSavedWorkspaces(next);
      saveWorkspacesList(next);
      notify('Deleted saved workspace.', 'info');
    },
    [notify, savedWorkspaces]
  );

  const handleImportWorkspaces = useCallback(
    (importedList) => {
      const next = [...importedList, ...savedWorkspaces];
      setSavedWorkspaces(next);
      saveWorkspacesList(next);
    },
    [savedWorkspaces]
  );

  // Custom Preset Save Handler
  const handleSaveCustomModal = (input, addDirectly) => {
    if (editingCustomPreset) {
      const res = deviceLib.updateCustomPreset(editingCustomPreset.id, input);
      if (res.ok) {
        setCustomModalOpen(false);
        setEditingCustomPreset(null);
        notify(`Updated custom preset "${res.preset.name}".`, 'success');
      }
      return;
    }

    const res = deviceLib.createCustomPreset(input);
    if (res.ok) {
      if (addDirectly) {
        previewManager.addViewports([res.preset]);
        notify(`Created and added "${res.preset.name}" (${res.preset.viewportWidth}×${res.preset.viewportHeight}px).`, 'success');
      } else {
        notify(`Saved custom preset "${res.preset.name}" to library.`, 'success');
      }
      setCustomModalOpen(false);
    }
  };

  const handleResetAllLocalData = () => {
    clearAllLocalAppData();
    setSavedWorkspaces([]);
    setRecentUrls([]);
    setPreferences(DEFAULT_PREFERENCES);
    deviceLib.resetAllDeviceData(DEFAULT_STARTER_COLLECTIONS);
    previewManager.applyWorkspaceSnapshot({
      viewports: [],
      layout: 'grid',
      scaleMode: 'fit',
      zoom: 0.55
    });
    setUrlInput('');
    setActiveUrlInfo(null);
    notify('Cleared all local data and restored defaults.', 'info');
  };

  const sidebarTargetOptions = useMemo(() => {
    const seen = new Set();
    const list = [];
    const pushUnique = (label, url) => {
      if (!url || seen.has(url)) return;
      seen.add(url);
      list.push({ label, url });
    };

    if (activeUrlInfo?.url) {
      pushUnique(activeUrlInfo.hostname || activeUrlInfo.url, activeUrlInfo.url);
    }
    savedWorkspaces.forEach((ws) => {
      if (ws.targetUrl) {
        pushUnique(`${ws.name} — ${ws.targetUrl}`, ws.targetUrl);
      }
    });
    recentUrls.forEach((u) => pushUnique(u, u));
    return list;
  }, [activeUrlInfo, recentUrls, savedWorkspaces]);

  const handleFocusUrlInput = useCallback(() => {
    if (activeRoute !== 'workspace') {
      navigateTo('workspace');
    }
    requestAnimationFrame(() => {
      const el = document.getElementById('workspace-target-url');
      if (el) {
        el.focus();
        el.select();
      }
    });
  }, [activeRoute, navigateTo]);

  return (
    <div className="app-shell">
      {/* Accessible screen-reader status announcer */}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {liveStatusMessage}
      </div>

      <div className="app-frame">
      <AppSidebar
        activeRoute={activeRoute}
        onNavigate={navigateTo}
        collapsed={Boolean(preferences.sidebarCollapsed)}
        onToggleCollapse={() =>
          updatePreference('sidebarCollapsed', !preferences.sidebarCollapsed)
        }
        githubUrl={GITHUB_URL}
        mobileOpen={mobileMenuOpen}
        onOpenMobile={() => setMobileMenuOpen(true)}
        onCloseMobile={() => setMobileMenuOpen(false)}
        themeMode={normalizeThemeMode(preferences.theme)}
        onChangeTheme={(mode) => updatePreference('theme', mode)}
        viewportCount={previewManager.viewports.length}
        deviceCount={deviceLib.allDevices.length}
        savedCount={savedWorkspaces.length}
        targetHost={activeUrlInfo?.hostname || ''}
        activeUrl={activeUrlInfo?.url || ''}
        targetOptions={sidebarTargetOptions}
        onSelectTargetUrl={(u) => {
          setUrlInput(u);
          handleSubmitUrl(u);
        }}
        onFocusUrlInput={handleFocusUrlInput}
        onOpenCommandPalette={() => setCommandPaletteOpen(true)}
        mobileActions={
          <>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setMobileMenuOpen(false);
                setDevicePickerOpen(true);
              }}
            >
              <Plus size={14} /> Add viewport
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => {
                setMobileMenuOpen(false);
                previewManager.reloadAllViewports();
                notify('Reloaded all active viewport frames.', 'info');
              }}
            >
              <RotateCw size={14} /> Reload all
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => {
                setMobileMenuOpen(false);
                setSaveDialogOpen(true);
              }}
            >
              <Save size={14} /> Save
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => {
                setMobileMenuOpen(false);
                setShareDialogOpen(true);
              }}
            >
              <Share2 size={14} /> Share
            </button>
          </>
        }
        mobileTools={
            <LayoutSwitcher
              stacked
              layout={previewManager.layout}
              onChangeLayout={previewManager.setLayout}
              scaleMode={previewManager.scaleMode}
              onChangeScaleMode={previewManager.setScaleMode}
              zoom={previewManager.zoom}
              onChangeZoom={previewManager.setZoom}
              collections={deviceLib.collections}
              onApplyCollection={(col) => {
                previewManager.addViewports(col.items, true);
                notify(`Loaded collection "${col.name}" (${col.items.length} viewports).`, 'success');
              }}
            />
        }
      />

      <div className="app-main">
        <UrlToolbar
          pageTitle={(PAGE_META[activeRoute] || PAGE_META.workspace).title}
          pageSubtitle={(PAGE_META[activeRoute] || PAGE_META.workspace).subtitle}
          urlInput={urlInput}
          onUrlInputChange={setUrlInput}
          activeUrlInfo={activeUrlInfo}
          urlError={urlError}
          onClearUrlError={() => setUrlError(null)}
          onSubmitUrl={handleSubmitUrl}
          onQuickSelectUrl={(u) => {
            setUrlInput(u);
            handleSubmitUrl(u);
          }}
          recentUrls={recentUrls}
          onReloadAll={() => {
            previewManager.reloadAllViewports();
            notify('Reloaded all active viewport frames.', 'info');
          }}
          onOpenAddViewport={() => setDevicePickerOpen(true)}
          onOpenBreakpointTools={() => setBreakpointModalOpen(true)}
          onOpenSaveDialog={() => setSaveDialogOpen(true)}
          onOpenShareDialog={() => setShareDialogOpen(true)}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="workspace-content">
          {activeRoute === 'workspace' && (
            <WorkspacePage
              targetUrl={activeUrlInfo?.url || ''}
              targetInfo={activeUrlInfo}
              previewManager={previewManager}
              collections={deviceLib.collections}
              preferences={preferences}
              onOpenAddViewport={() => setDevicePickerOpen(true)}
              onOpenCustomModal={() => {
                setEditingCustomPreset(null);
                setCustomModalOpen(true);
              }}
              onClearAllConfirm={() => setConfirmClearCardsOpen(true)}
              notify={notify}
            />
          )}

          {activeRoute === 'devices' && (
            <DeviceLibraryPage
              deviceLib={deviceLib}
              onAddDevicesToWorkspace={(items, replace = false) => {
                const count = previewManager.addViewports(items, replace);
                notify(`Added ${count} viewport(s) to Workspace.`, 'success');
              }}
              onOpenCustomModal={() => {
                setEditingCustomPreset(null);
                setCustomModalOpen(true);
              }}
              onEditCustomPreset={(preset) => {
                setEditingCustomPreset(preset);
                setCustomModalOpen(true);
              }}
              onOpenBreakpointTools={() => setBreakpointModalOpen(true)}
              onNavigateWorkspace={() => navigateTo('workspace')}
              notify={notify}
            />
          )}

          {activeRoute === 'saved' && (
            <SavedWorkspacesPage
              savedWorkspaces={savedWorkspaces}
              onLoadWorkspace={handleLoadWorkspace}
              onSaveCurrentPrompt={() => setSaveDialogOpen(true)}
              onRenameWorkspace={handleRenameWorkspace}
              onDuplicateWorkspace={handleDuplicateWorkspace}
              onDeleteWorkspace={handleDeleteWorkspace}
              onImportWorkspaces={handleImportWorkspaces}
              notify={notify}
            />
          )}

          {activeRoute === 'settings' && (
            <SettingsPage
              preferences={preferences}
              storageAvailable={initialStored.storageAvailable}
              recentUrls={recentUrls}
              onUpdatePreference={updatePreference}
              onClearRecentUrls={() => {
                setRecentUrls([]);
                saveRecentUrls([]);
                notify('Cleared recent URL history.', 'info');
              }}
              onResetAllLocalData={handleResetAllLocalData}
              fullBackupPayload={{
                schemaVersion: 1,
                exportedAt: new Date().toISOString(),
                workspaces: savedWorkspaces,
                customPresets: deviceLib.customPresets,
                collections: deviceLib.collections,
                preferences
              }}
              notify={notify}
            />
          )}
        </main>
      </div>
      </div>

      {/* Modals & Dialogs */}
      <DevicePicker
        open={devicePickerOpen}
        onClose={() => setDevicePickerOpen(false)}
        deviceLib={deviceLib}
        onAddDevicesToWorkspace={(items) => {
          const count = previewManager.addViewports(items, false);
          notify(`Added ${count} viewport(s) to Workspace.`, 'success');
        }}
        onOpenCustomModal={() => {
          setEditingCustomPreset(null);
          setCustomModalOpen(true);
        }}
        onOpenFullLibrary={() => navigateTo('devices')}
      />

      <CustomViewportDialog
        open={customModalOpen}
        initialPreset={editingCustomPreset}
        onClose={() => {
          setCustomModalOpen(false);
          setEditingCustomPreset(null);
        }}
        onSave={handleSaveCustomModal}
        allowAddDirectly={!editingCustomPreset}
      />

      <BreakpointToolsModal
        open={breakpointModalOpen}
        onClose={() => setBreakpointModalOpen(false)}
        onAddViewports={(items, replace) => previewManager.addViewports(items, replace)}
        onSaveCollection={deviceLib.createCollection}
        notify={notify}
      />

      <ShareSetupDialog
        open={shareDialogOpen}
        onClose={() => setShareDialogOpen(false)}
        targetUrl={activeUrlInfo?.url || ''}
        viewports={previewManager.viewports}
        layout={previewManager.layout}
        scaleMode={previewManager.scaleMode}
        zoom={previewManager.zoom}
        notify={notify}
      />

      <SaveWorkspaceDialog
        open={saveDialogOpen}
        onClose={() => setSaveDialogOpen(false)}
        targetUrl={activeUrlInfo?.url || ''}
        viewportCount={previewManager.viewports.length}
        onSaveWorkspace={handleSaveWorkspace}
      />

      <ConfirmDialog
        open={confirmClearCardsOpen}
        title="Remove All Viewport Cards?"
        danger
        confirmLabel="Remove All"
        message="This clears all active viewport cards from the current workspace canvas. Saved workspaces and collections are unaffected."
        onCancel={() => setConfirmClearCardsOpen(false)}
        onConfirm={() => {
          previewManager.clearAllViewports();
          setConfirmClearCardsOpen(false);
          notify('Cleared active workspace cards.', 'info');
        }}
      />

      <CommandPaletteModal
        open={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
        allDevices={deviceLib.allDevices}
        savedWorkspaces={savedWorkspaces}
        quickTargets={recentUrls.map((u) => ({ label: u, url: u }))}
        onNavigate={navigateTo}
        onAddDevice={(dev) => {
          previewManager.addViewports([dev], false);
          navigateTo('workspace');
          notify(`Added ${dev.name} (${dev.viewportWidth}×${dev.viewportHeight}).`, 'success');
        }}
        onSelectTargetUrl={(u) => {
          setUrlInput(u);
          handleSubmitUrl(u);
        }}
        onLoadWorkspace={handleLoadWorkspace}
        onChangeTheme={(mode) => {
          updatePreference('theme', mode);
          notify(`Theme set to ${mode[0].toUpperCase()}${mode.slice(1)}.`, 'info');
        }}
      />

      {/* Toast Stack */}
      {toasts.length > 0 && (
        <div className="toast-stack" aria-live="polite">
          {toasts.map((t) => {
            const Icon =
              t.variant === 'success'
                ? CheckCircle2
                : t.variant === 'warning'
                  ? AlertTriangle
                  : t.variant === 'error'
                    ? AlertCircle
                    : Info;
            return (
              <div key={t.id} className="toast-item">
                <Icon
                  size={16}
                  style={{
                    marginTop: 2,
                    flexShrink: 0,
                    color:
                      t.variant === 'success'
                        ? 'var(--status-success)'
                        : t.variant === 'warning'
                          ? 'var(--status-warning)'
                          : t.variant === 'error'
                            ? 'var(--status-error)'
                            : 'var(--status-info)'
                  }}
                />
                <span style={{ flex: 1 }}>{t.message}</span>
                <button
                  type="button"
                  className="toast-close"
                  onClick={() => setToasts((prev) => prev.filter((item) => item.id !== t.id))}
                  aria-label="Dismiss notification"
                >
                  <X size={13} />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function App() {
  const popup = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('popup') === '1';
  return popup ? <PopupShell /> : <WorkspaceApp />;
}

export default App;
