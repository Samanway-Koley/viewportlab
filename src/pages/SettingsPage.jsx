import React, { useState, useRef } from 'react';
import {
  Sun,
  Moon,
  Monitor,
  Trash2,
  Download,
  ShieldCheck,
  Cpu,
  Palette,
  Eye,
  History,
  RotateCcw,
  Shield,
  ShieldHalf,
  AppWindow
} from '../icons';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ErrorNotice } from '../components/ErrorNotice';
import { Segmented } from '../components/Segmented';
import { triggerFileDownload } from '../services/exportImport';
import { useSlidingIndicator } from '../hooks/useSlidingIndicator';
import { useInstallPrompt } from '../hooks/useInstallPrompt';

const SECTIONS = [
  { id: 'appearance', label: 'Appearance', icon: Palette },
  { id: 'preview', label: 'Preview', icon: Cpu },
  { id: 'privacy', label: 'Privacy', icon: ShieldCheck },
  { id: 'danger', label: 'Reset', icon: RotateCcw }
];

function SettingRow({ title, description, children }) {
  return (
    <div className="setting-row">
      <div style={{ flex: '1 1 260px', minWidth: 0 }}>
        <div className="field-title">{title}</div>
        <div className="field-desc">{description}</div>
      </div>
      <div style={{ flexShrink: 0 }}>{children}</div>
    </div>
  );
}

function Panel({ title, description, children, danger = false }) {
  return (
    <section
      className="card"
      style={{ padding: 18, borderColor: danger ? 'rgba(225, 29, 72, 0.3)' : undefined }}
    >
      <h2 className="section-title" style={{ marginBottom: 4 }}>
        {title}
      </h2>
      <p style={{ margin: '0 0 14px', fontSize: 13, color: 'var(--text-secondary)' }}>{description}</p>
      {children}
    </section>
  );
}

export function SettingsPage({
  preferences,
  storageAvailable,
  recentUrls,
  onUpdatePreference,
  onClearRecentUrls,
  onResetAllLocalData,
  fullBackupPayload,
  notify
}) {
  const [section, setSection] = useState('appearance');
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const railRef = useRef(null);
  const railIndicatorStyle = useSlidingIndicator(railRef, section);
  const installPrompt = useInstallPrompt();

  const handleInstall = async () => {
    const result = await installPrompt.install();
    if (result.outcome === 'accepted') {
      notify('Viewport Lab installed.', 'success');
    }
  };

  const installDescription = installPrompt.installed
    ? 'Viewport Lab is installed on this device and opens in its own window.'
    : installPrompt.canInstall
      ? 'Install Viewport Lab as a standalone app with its own window and offline support.'
      : installPrompt.platform === 'ios'
        ? 'In Safari, tap Share, then Add to Home Screen to install this tool.'
        : 'Use your browser menu (Install app or Add to Home screen). Availability depends on the browser and a secure connection.';

  return (
    <div className="settings-grid">
      <div className="settings-rail" role="tablist" aria-label="Settings sections" ref={railRef}>
        <span className="slide-indicator soft" style={railIndicatorStyle} aria-hidden="true" />
        {SECTIONS.map((s) => {
          const Icon = s.icon;
          const active = section === s.id;
          return (
            <button
              key={s.id}
              role="tab"
              type="button"
              aria-selected={active}
              data-slide-active={active ? 'true' : 'false'}
              className={`settings-rail-item ${active ? 'active' : ''}`}
              onClick={() => setSection(s.id)}
            >
              <Icon size={15} style={{ flexShrink: 0 }} />
              <span>{s.label}</span>
            </button>
          );
        })}
      </div>

      <div style={{ minWidth: 0 }}>
        {!storageAvailable && (
          <div style={{ marginBottom: 14 }}>
            <ErrorNotice variant="warning" title="Browser storage restricted">
              Your browser blocked <code className="mono">localStorage</code> (common in strict private
              modes). Changes still work for this session — export JSON to keep configurations.
            </ErrorNotice>
          </div>
        )}

        {section === 'appearance' && (
          <Panel title="Appearance" description="Theme and motion preferences.">
            <SettingRow
              title="Colour theme"
              description="Choose Light, Dark, or follow your operating system theme. Also available in the sidebar."
            >
              <Segmented
                ariaLabel="Colour theme"
                value={preferences.theme || 'system'}
                onChange={(v) => onUpdatePreference('theme', v)}
                options={[
                  { id: 'light', label: 'Light', icon: Sun },
                  { id: 'dark', label: 'Dark', icon: Moon },
                  { id: 'system', label: 'System', icon: Monitor }
                ]}
              />
            </SettingRow>

            <SettingRow
              title="Reduce motion"
              description="Minimises UI transitions in addition to honouring your OS reduced-motion setting."
            >
              <input
                type="checkbox"
                className="switch"
                aria-label="Reduce motion"
                checked={Boolean(preferences.reducedMotion)}
                onChange={(e) => onUpdatePreference('reducedMotion', e.target.checked)}
              />
            </SettingRow>

            <SettingRow title="Install as an app" description={installDescription}>
              {installPrompt.installed ? (
                <span className="badge badge-success">Installed</span>
              ) : installPrompt.canInstall ? (
                <button type="button" className="btn btn-sm" onClick={handleInstall}>
                  <AppWindow size={13} /> Install app
                </button>
              ) : (
                <span className="badge">
                  {installPrompt.platform === 'ios'
                    ? 'Share → Add to Home Screen'
                    : 'Browser menu → Install app'}
                </span>
              )}
            </SettingRow>
          </Panel>
        )}

        {section === 'preview' && (
          <Panel
            title="Preview & performance"
            description="How preview frames are sandboxed, scaled, and kept light on memory."
          >
            <SettingRow
              title="Frame sandbox"
              description="Changing this reloads preview frames. Compatible permits popups, dialogs, fullscreen video and related iframe features. This only changes the iframe sandbox policy; it cannot override X-Frame-Options or CSP rules that forbid embedding. Use Open directly in popup for those sites."
            >
              <Segmented
                ariaLabel="Frame sandbox mode"
                value={preferences.sandboxMode || 'standard'}
                onChange={(v) => { onUpdatePreference('sandboxMode', v); notify(`Sandbox mode changed to ${v} and preview frames are reloading.`, 'info'); }}
                options={[
                  { id: 'standard', label: 'Standard', icon: Shield },
                  { id: 'compatible', label: 'Compatible', icon: ShieldHalf }
                ]}
              />
            </SettingRow>

            <SettingRow
              title="Default display scale"
              description="Whether previews auto-fit their cards or use a fixed manual zoom."
            >
              <Segmented
                ariaLabel="Default display scale"
                value={preferences.defaultCardScaleMode || 'fit'}
                onChange={(v) => onUpdatePreference('defaultCardScaleMode', v)}
                options={[
                  { id: 'fit', label: 'Auto-fit', icon: Eye },
                  { id: 'manual', label: 'Manual' }
                ]}
              />
            </SettingRow>

            <SettingRow
              title="Device frames"
              description="Show an appropriate device chassis around each viewport. Enabled by default; turn off here for plain viewport rectangles."
            >
              <input
                type="checkbox"
                className="switch"
                aria-label="Show device frames"
                checked={preferences.deviceFramesEnabled !== false}
                onChange={(e) => onUpdatePreference('deviceFramesEnabled', e.target.checked)}
              />
            </SettingRow>

            <SettingRow
              title="Pause offscreen previews"
              description="Lazy-mounts frames near the scroll view and unloads frames scrolled far away, without changing card dimensions."
            >
              <input
                type="checkbox"
                className="switch"
                aria-label="Pause offscreen previews"
                checked={Boolean(preferences.pauseOffscreenPreviews)}
                onChange={(e) => onUpdatePreference('pauseOffscreenPreviews', e.target.checked)}
              />
            </SettingRow>

            <SettingRow
              title="Frame warning threshold"
              description="Show a memory notice once live frames pass this count. A warning only — never a hard cap."
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <input
                  type="range"
                  className="range"
                  min={4}
                  max={24}
                  step={1}
                  value={preferences.performanceWarningThreshold || 8}
                  onChange={(e) =>
                    onUpdatePreference('performanceWarningThreshold', Number(e.target.value))
                  }
                  style={{ width: 130 }}
                  aria-label="Frame warning threshold"
                />
                <span className="badge mono" style={{ minWidth: 72, justifyContent: 'center' }}>
                  {preferences.performanceWarningThreshold || 8} frames
                </span>
              </div>
            </SettingRow>
          </Panel>
        )}

        {section === 'privacy' && (
          <Panel
            title="Privacy & data"
            description="Everything stays in this browser. Nothing is ever transmitted."
          >
            <SettingRow
              title="Remember recent URLs"
              description="Off by default. When on, stores up to 8 recently tested URLs locally for quick selection."
            >
              <input
                type="checkbox"
                className="switch"
                aria-label="Remember recent URLs"
                checked={Boolean(preferences.rememberRecentUrls)}
                onChange={(e) => onUpdatePreference('rememberRecentUrls', e.target.checked)}
              />
            </SettingRow>

            <SettingRow
              title="Recent URL history"
              description={
                recentUrls.length > 0
                  ? `${recentUrls.length} URL(s) currently stored locally.`
                  : 'No recent URLs are currently stored.'
              }
            >
              <button
                type="button"
                className="btn btn-sm"
                disabled={recentUrls.length === 0}
                onClick={onClearRecentUrls}
              >
                <History size={13} /> Clear history
              </button>
            </SettingRow>

            <SettingRow
              title="Local data backup"
              description="Download every saved workspace, collection, and preset as one portable JSON file."
            >
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  triggerFileDownload(
                    `viewport-lab-backup-${new Date().toISOString().slice(0, 10)}.json`,
                    JSON.stringify(fullBackupPayload, null, 2)
                  );
                  notify('Downloaded local data backup.', 'success');
                }}
              >
                <Download size={13} /> Export backup
              </button>
            </SettingRow>
          </Panel>
        )}

        {section === 'danger' && (
          <Panel
            danger
            title="Reset local data"
            description="Permanently erases saved workspaces, custom viewport presets, device collections, recent URLs, and preferences stored in this browser."
          >
            <button type="button" className="btn btn-danger" onClick={() => setConfirmClearAll(true)}>
              <Trash2 size={14} /> Clear all local data
            </button>
          </Panel>
        )}
      </div>

      <ConfirmDialog
        open={confirmClearAll}
        title="Clear all local data?"
        danger
        confirmLabel="Erase everything"
        message="This permanently removes all saved workspaces, custom viewport presets, device collections, recent URLs, and preferences stored in this browser."
        onCancel={() => setConfirmClearAll(false)}
        onConfirm={() => {
          onResetAllLocalData();
          setConfirmClearAll(false);
        }}
      />
    </div>
  );
}
