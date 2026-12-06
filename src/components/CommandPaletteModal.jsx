import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Search,
  AppWindow,
  Smartphone,
  Bookmark,
  SlidersHorizontal,
  Sun,
  Moon,
  Monitor,
  Globe,
  Plus,
  X
} from '../icons';

export function CommandPaletteModal({
  open,
  onClose,
  allDevices = [],
  savedWorkspaces = [],
  quickTargets = [],
  onNavigate,
  onAddDevice,
  onSelectTargetUrl,
  onLoadWorkspace,
  onChangeTheme
}) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    setQuery('');
    setActiveIndex(0);
    const id = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(id);
  }, [open]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = [
      {
        id: 'nav-workspace',
        group: 'Navigation',
        label: 'Go to Workspace',
        meta: 'Screen',
        icon: AppWindow,
        action: () => onNavigate('workspace')
      },
      {
        id: 'nav-devices',
        group: 'Navigation',
        label: 'Go to Device library',
        meta: `${allDevices.length} presets`,
        icon: Smartphone,
        action: () => onNavigate('devices')
      },
      {
        id: 'nav-saved',
        group: 'Navigation',
        label: 'Go to Saved workspaces',
        meta: `${savedWorkspaces.length} saved`,
        icon: Bookmark,
        action: () => onNavigate('saved')
      },
      {
        id: 'nav-settings',
        group: 'Navigation',
        label: 'Go to Settings',
        meta: 'Preferences',
        icon: SlidersHorizontal,
        action: () => onNavigate('settings')
      },
      {
        id: 'theme-light',
        group: 'Theme',
        label: 'Theme: Light',
        meta: '#F5F5F4',
        icon: Sun,
        action: () => onChangeTheme('light')
      },
      {
        id: 'theme-dark',
        group: 'Theme',
        label: 'Theme: Dark',
        meta: '#18181B',
        icon: Moon,
        action: () => onChangeTheme('dark')
      },
      {
        id: 'theme-system',
        group: 'Theme',
        label: 'Theme: System',
        meta: 'OS preference',
        icon: Monitor,
        action: () => onChangeTheme('system')
      },
      ...quickTargets.map((target) => ({
        id: `target-${target.url}`,
        group: 'Targets',
        label: `Load ${target.label}`,
        meta: target.url,
        icon: Globe,
        action: () => onSelectTargetUrl(target.url)
      })),
      ...savedWorkspaces.map((ws) => ({
        id: `ws-${ws.id}`,
        group: 'Saved workspaces',
        label: `Open "${ws.name}"`,
        meta: `${ws.viewports?.length || 0} viewports`,
        icon: Bookmark,
        action: () => onLoadWorkspace(ws)
      })),
      ...allDevices.map((dev) => ({
        id: `dev-${dev.id}`,
        group: 'Add device viewport',
        label: dev.name,
        meta: `${dev.viewportWidth} × ${dev.viewportHeight}`,
        icon: Plus,
        action: () => onAddDevice(dev)
      }))
    ];

    if (!q) {
      return list.slice(0, 14);
    }

    return list
      .filter((entry) => `${entry.label} ${entry.meta} ${entry.group}`.toLowerCase().includes(q))
      .slice(0, 24);
  }, [
    allDevices,
    onAddDevice,
    onChangeTheme,
    onLoadWorkspace,
    onNavigate,
    onSelectTargetUrl,
    query,
    quickTargets,
    savedWorkspaces
  ]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!open) return null;

  const executeItem = (item) => {
    if (!item) return;
    item.action();
    onClose();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (items.length ? (prev + 1) % items.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (items.length ? (prev - 1 + items.length) % items.length : 0));
    } else if (e.key === 'Enter' && items[activeIndex]) {
      e.preventDefault();
      executeItem(items[activeIndex]);
    }
  };

  return (
    <div
      className="modal-backdrop"
    >
      <div
        className="modal-panel"
        style={{ maxWidth: 520 }}
        role="dialog"
        aria-modal="true"
        aria-label="Search and commands"
        onKeyDown={handleKeyDown}
      >
        <div
          className="command-search-header"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '12px 14px',
            borderBottom: '1px solid var(--line)'
          }}
        >
          <Search size={16} style={{ color: 'var(--mut-ink)', flexShrink: 0 }} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search devices, targets, pages, or commands…"
            aria-label="Search devices, targets, pages, or commands"
            style={{
              flex: 1,
              minWidth: 0,
              border: 0,
              background: 'transparent',
              color: 'var(--ink)',
              fontSize: 14,
              outline: 'none'
            }}
          />
          <button
            type="button"
            className="btn btn-ghost btn-sm btn-icon"
            onClick={onClose}
            aria-label="Close search"
          >
            <X size={15} />
          </button>
        </div>

        <div className="modal-body command-results" style={{ padding: 6 }}>
          {items.length === 0 ? (
            <div style={{ padding: '24px 12px', textAlign: 'center', color: 'var(--mut-ink)', fontSize: 13 }}>
              No matching commands or devices for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            items.map((item, idx) => {
              const Icon = item.icon;
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => executeItem(item)}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '8px 10px',
                    borderRadius: 'var(--radius-control)',
                    border: 0,
                    background: isSelected ? 'var(--accS)' : 'transparent',
                    color: isSelected ? 'var(--accT)' : 'var(--ink)',
                    fontSize: 13,
                    fontWeight: isSelected ? 600 : 500,
                    textAlign: 'left'
                  }}
                >
                  <Icon
                    size={15}
                    style={{ color: isSelected ? 'var(--accT)' : 'var(--mut)', flexShrink: 0 }}
                  />
                  <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {item.label}
                  </span>
                  <span
                    className="mono"
                    style={{
                      fontSize: 11,
                      color: isSelected ? 'var(--accT)' : 'var(--mut)',
                      maxWidth: 180,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    {item.meta}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
