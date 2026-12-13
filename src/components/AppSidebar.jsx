import React, { useState, useEffect, useRef } from 'react';
import {
  AppWindow,
  Smartphone,
  Bookmark,
  SlidersHorizontal,
  Search,
  ChevronDown,
  Sun,
  Moon,
  Monitor,
  Check,
  Edit3,
  X,
  PanelLeftClose,
  PanelLeftOpen
} from '../icons';
import { useSlidingIndicator } from '../hooks/useSlidingIndicator';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { Popover } from './Popover';

/** Official GitHub mark (lucide no longer ships brand icons) */
function GithubMark({ size = 16 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}

const NAV_SECTIONS = [
  {
    label: null,
    items: [{ id: 'workspace', label: 'Workspace', icon: AppWindow, badgeKey: 'viewports' }]
  },
  {
    label: 'Library',
    items: [
      { id: 'devices', label: 'Device library', icon: Smartphone, badgeKey: 'devices' },
      { id: 'saved', label: 'Saved workspaces', icon: Bookmark, badgeKey: 'saved' }
    ]
  },
  {
    label: 'System',
    items: [{ id: 'settings', label: 'Settings', icon: SlidersHorizontal }]
  }
];

// Vite rewrites BASE_URL for local root and GitHub Pages subpaths.
const BRAND_ICON_SRC = `${import.meta.env.BASE_URL}logo.png`;

const THEME_OPTIONS = [
  { id: 'light', label: 'Light theme', icon: Sun },
  { id: 'dark', label: 'Dark theme', icon: Moon },
  { id: 'system', label: 'System theme', icon: Monitor }
];

export function AppSidebar({
  activeRoute, onNavigate, collapsed, onToggleCollapse, githubUrl,
  mobileOpen, onOpenMobile, onCloseMobile, themeMode = 'system', onChangeTheme,
  viewportCount, deviceCount, savedCount, targetHost, activeUrl, targetOptions = [],
  onSelectTargetUrl, onFocusUrlInput, onOpenCommandPalette, mobileActions, mobileTools
}) {
  const narrow = useMediaQuery('(max-width: 1023px)');
  const phone = useMediaQuery('(max-width: 767px)');
  const drawerOpen = narrow && mobileOpen;
  const compact = !drawerOpen && (narrow || collapsed);
  const [targetMenuOpen, setTargetMenuOpen] = useState(false);
  const targetButtonRef = useRef(null);
  const sidebarRef = useRef(null);
  const navRef = useRef(null);
  const themeTrackRef = useRef(null);
  const navIndicator = useSlidingIndicator(navRef, `${activeRoute}-${compact}-${drawerOpen}`);
  const themeIndicator = useSlidingIndicator(themeTrackRef, `${themeMode}-${compact}-${drawerOpen}`);
  const closeRef = useRef(onCloseMobile);
  closeRef.current = onCloseMobile;

  useEffect(() => { setTargetMenuOpen(false); }, [activeRoute, compact, drawerOpen]);
  useEffect(() => {
    if (!narrow && mobileOpen) closeRef.current();
  }, [narrow, mobileOpen]);

  useEffect(() => {
    if (!drawerOpen) return undefined;
    const previous = document.activeElement;
    const toggle = sidebarRef.current?.querySelector('.sidebar-close, .sidebar-target-btn');
    toggle?.focus();
    const handleKey = (event) => {
      if (event.key === 'Escape') closeRef.current();
      if (event.key !== 'Tab') return;
      const controls = [...sidebarRef.current.querySelectorAll('button, a[href], input, select, summary')]
        .filter((element) => !element.disabled && element.getClientRects().length);
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault(); last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault(); first?.focus();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('keydown', handleKey);
      if (previous?.isConnected) previous.focus();
    };
  }, [drawerOpen]);

  const badges = { viewports: viewportCount, devices: deviceCount, saved: savedCount };
  const searchShortcut = navigator.platform?.includes('Mac') ? '⌘K' : 'Ctrl K';
  const ToggleIcon = compact ? PanelLeftOpen : PanelLeftClose;
  const toggleLabel = compact ? 'Expand sidebar' : 'Collapse sidebar';

  return (
    <>
      {drawerOpen && <div className="sidebar-overlay is-visible" onClick={onCloseMobile} aria-hidden="true" />}
      <div className="sidebar-rail-spacer" aria-hidden="true" />
      <aside
        id="primary-sidebar"
        ref={sidebarRef}
        className={`app-sidebar ${compact ? 'collapsed' : ''} ${drawerOpen ? 'mobile-open' : ''}`}
        aria-label="Primary navigation"
        aria-hidden={phone && !drawerOpen ? 'true' : undefined}
        inert={phone && !drawerOpen}
      >
        <div className="sidebar-brand">
          <div className="brand-mark">
            <img
              className="brand-icon"
              src={BRAND_ICON_SRC}
              width="28"
              height="28"
              alt=""
              aria-hidden="true"
              decoding="async"
            />
            {!compact && <div className="brand-text-wrap">
              <span className="brand-title">Viewport Lab</span>
              {/* <span className="brand-subtitle"></span> */}
            </div>}
          </div>
          {narrow ? (
            drawerOpen ? (
              <button
                type="button"
                className="btn btn-ghost btn-sm btn-icon sidebar-close"
                aria-label="Close navigation menu"
                title="Close navigation menu"
                onClick={onCloseMobile}
              ><X size={16} /></button>
            ) : null
          ) : (
            <button
              type="button"
              className="btn btn-ghost btn-sm btn-icon sidebar-toggle"
              aria-label={toggleLabel}
              title={toggleLabel}
              aria-expanded={!compact}
              onClick={onToggleCollapse}
            ><ToggleIcon size={16} /></button>
          )}
        </div>

        <div className="sidebar-scroll">
          <div className="sidebar-target-wrap">
            <button
              ref={targetButtonRef}
              type="button"
              className="sidebar-target-btn"
              onClick={() => setTargetMenuOpen((open) => !open)}
              aria-haspopup="menu"
              aria-expanded={targetMenuOpen}
              title={activeUrl || 'Tested site history'}
            >
              <span className={`target-dot ${targetHost ? '' : 'inactive'}`} aria-hidden="true" />
              {!compact && <>
                <span className="target-host-text">{targetHost || 'Select target'}</span>
                <ChevronDown size={14} className="target-chevron" />
              </>}
            </button>
            <Popover
              open={targetMenuOpen}
              anchorRef={targetButtonRef}
              onClose={() => setTargetMenuOpen(false)}
              width={280}
              align="start"
              boundaryRef={compact ? undefined : sidebarRef}
              label="Tested site history"
              className="sidebar-target-menu"
            >
              <div className="popover-heading">Recently tested</div>
              {targetOptions.length === 0 && <p className="popover-empty">No sites yet. Test a URL to start your history.</p>}
              {targetOptions.map((option) => <button
                key={option.url}
                type="button"
                role="menuitem"
                className="dropdown-item history-item"
                title={option.url}
                onClick={() => {
                  setTargetMenuOpen(false);
                  onSelectTargetUrl(option.url);
                  onCloseMobile();
                }}
              >
                <span>{option.label}</span>
                {activeUrl === option.url && <Check size={14} />}
              </button>)}
              <div className="popover-divider" />
              <button type="button" role="menuitem" className="dropdown-item" onClick={() => {
                setTargetMenuOpen(false); onCloseMobile(); onFocusUrlInput?.();
              }}><Edit3 size={14} /> Enter custom URL</button>
            </Popover>
          </div>

          <button
            type="button" className="sidebar-search-btn" title="Search and commands (Ctrl/Cmd+K)"
            aria-label={`Search ${searchShortcut}`} onClick={() => { onCloseMobile(); onOpenCommandPalette?.(); }}
          >
            <Search size={15} />
            {!compact && <><span className="sidebar-search-label">Search</span><kbd className="kbd-hint sidebar-search-kbd" aria-hidden="true">{searchShortcut}</kbd></>}
          </button>

          <nav className="sidebar-nav has-indicator" ref={navRef} aria-label="Pages">
            <span className="slide-indicator nav-indicator" style={navIndicator} aria-hidden="true" />
            {NAV_SECTIONS.map((section, index) => <React.Fragment key={section.label || index}>
              {section.label && !compact && <div className="nav-section-label">{section.label}</div>}
              {section.items.map((item) => {
                const Icon = item.icon;
                const active = activeRoute === item.id;
                return <button
                  key={item.id} type="button" className={`nav-item ${active ? 'active' : ''}`}
                  data-slide-active={active ? 'true' : 'false'} aria-current={active ? 'page' : undefined}
                  aria-label={compact ? item.label : undefined} title={item.label}
                  onClick={() => { onNavigate(item.id); onCloseMobile(); }}
                >
                  <Icon size={16} />
                  {!compact && <>
                    <span className="nav-item-label">{item.label}</span>
                    {item.badgeKey && <span className="nav-item-badge">{badges[item.badgeKey]}</span>}
                  </>}
                </button>;
              })}
            </React.Fragment>)}
          </nav>

          {drawerOpen && <>
            <section className="sidebar-block" aria-label="Workspace actions">
              <div className="sidebar-block-title">Actions</div>
              <div className="sidebar-block-actions">{mobileActions}</div>
            </section>
            <details className="sidebar-block sidebar-workspace-tools">
              <summary>Workspace options<ChevronDown size={14} /></summary>
              {mobileTools}
            </details>
          </>}
        </div>

        <div className="sidebar-footer">
          <div className="theme-switch-track has-indicator" role="radiogroup" aria-label="Color theme" ref={themeTrackRef}>
            <span className="slide-indicator" style={themeIndicator} aria-hidden="true" />
            {THEME_OPTIONS.map((option, index) => {
              const Icon = option.icon;
              const active = themeMode === option.id;
              return <button
                key={option.id} type="button" role="radio" aria-checked={active}
                aria-label={option.label} title={option.label}
                tabIndex={active ? 0 : -1} data-slide-active={active ? 'true' : 'false'}
                className={`theme-switch-btn ${active ? 'active' : ''}`}
                onClick={() => onChangeTheme(option.id)}
                onKeyDown={(event) => {
                  if (!['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
                  event.preventDefault();
                  const next = event.key === 'Home' ? 0 : event.key === 'End' ? 2
                    : (index + (['ArrowLeft', 'ArrowUp'].includes(event.key) ? -1 : 1) + 3) % 3;
                  onChangeTheme(THEME_OPTIONS[next].id);
                  themeTrackRef.current.querySelectorAll('button')[next].focus();
                }}
              ><Icon size={15} /></button>;
            })}
          </div>
          {githubUrl && <a className="btn btn-ghost btn-icon sidebar-github" href={githubUrl}
            target="_blank" rel="noopener noreferrer" title="View on GitHub"
            aria-label="View Viewport Lab on GitHub"><GithubMark size={17} /></a>}
        </div>
      </aside>
    </>
  );
}
