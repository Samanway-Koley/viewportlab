import React, { useState, useMemo, useRef } from 'react';
import {
  Search,
  Plus,
  CheckSquare,
  Sparkles,
  FolderPlus,
  Edit3,
  Copy,
  Trash2,
  Download,
  Upload,
  Play,
  Check,
  X,
  LayoutGrid,
  FolderOpen,
  Sliders
} from '../icons';
import { EmptyState } from '../components/EmptyState';
import { ErrorNotice } from '../components/ErrorNotice';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { triggerFileDownload, validateImportedCollectionJson } from '../services/exportImport';
import { getResolutionClass } from '../services/deviceData';
import { useSlidingIndicator } from '../hooks/useSlidingIndicator';
import { DeviceFrameThumbnail } from '../components/DeviceFrameThumbnail';

const CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'phone', label: 'Phones' },
  { id: 'foldable', label: 'Foldables' },
  { id: 'tablet', label: 'Tablets' },
  { id: 'laptop', label: 'Laptops' },
  { id: 'desktop', label: 'Desktops' },
  { id: 'wearable', label: 'Wearables' },
  { id: 'tv', label: 'TVs' },
  { id: 'breakpoint', label: 'Breakpoints' },
  { id: 'custom', label: 'Custom' }
];

const TYPES = [
  { id: 'all', label: 'All records' },
  { id: 'verified', label: 'Verified specs' },
  { id: 'generic', label: 'Generic presets' },
  { id: 'custom', label: 'My custom' }
];

const SORTS = [
  { id: 'width-asc', label: 'Width: narrow → wide' },
  { id: 'width-desc', label: 'Width: wide → narrow' },
  { id: 'height-asc', label: 'Height: short → tall' },
  { id: 'name-asc', label: 'Name: A → Z' },
  { id: 'category', label: 'Category' }
];

export function DeviceLibraryPage({
  deviceLib,
  onAddDevicesToWorkspace,
  onOpenCustomModal,
  onEditCustomPreset,
  onOpenBreakpointTools,
  onNavigateWorkspace,
  notify
}) {
  const pillGroupRef = useRef(null);
  const tabGroupRef = useRef(null);
  const [tab, setTab] = useState('presets');
  const [newCollectionName, setNewCollectionName] = useState('');
  const [editingCollectionId, setEditingCollectionId] = useState(null);
  const [editingCollectionName, setEditingCollectionName] = useState('');
  const [importError, setImportError] = useState(null);
  const [pendingDeletePreset, setPendingDeletePreset] = useState(null);
  const [pendingDeleteCollection, setPendingDeleteCollection] = useState(null);
  const fileInputRef = useRef(null);

  const {
    allDevices,
    filteredDevices,
    collections,
    manufacturers,
    searchQuery,
    setSearchQuery,
    categoryFilter,
    setCategoryFilter,
    manufacturerFilter,
    setManufacturerFilter,
    resolutionFilter,
    setResolutionFilter,
    orientationFilter,
    setOrientationFilter,
    presetTypeFilter,
    setPresetTypeFilter,
    sortBy,
    setSortBy,
    selectedIds,
    toggleSelectDevice,
    selectVisibleDevices,
    selectCommonDevices,
    clearSelection,
    duplicateCustomPreset,
    getCollectionsContainingPreset,
    deleteCustomPreset,
    createCollection,
    renameCollection,
    duplicateCollection,
    deleteCollection,
    importCollections
  } = deviceLib;

  const pillIndicatorStyle = useSlidingIndicator(pillGroupRef, `${categoryFilter}-${tab}`);
  const tabIndicatorStyle = useSlidingIndicator(tabGroupRef, tab);

  const categoryCounts = useMemo(() => {
    const counts = { all: allDevices.length };
    allDevices.forEach((d) => {
      counts[d.category] = (counts[d.category] || 0) + 1;
    });
    return counts;
  }, [allDevices]);

  const selectedObjects = allDevices.filter((d) => selectedIds.includes(d.id));
  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    categoryFilter !== 'all' ||
    manufacturerFilter !== 'all' ||
    resolutionFilter !== 'all' ||
    orientationFilter !== 'all' ||
    presetTypeFilter !== 'all';

  const resetFilters = () => {
    setSearchQuery('');
    setCategoryFilter('all');
    setManufacturerFilter('all');
    setResolutionFilter('all');
    setOrientationFilter('all');
    setPresetTypeFilter('all');
  };

  const handleSaveSelectedAsCollection = (e) => {
    e.preventDefault();
    if (selectedObjects.length === 0) {
      notify('Select one or more presets first.', 'warning');
      return;
    }
    const created = createCollection(
      newCollectionName.trim() || `Custom QA Set (${selectedObjects.length})`,
      selectedObjects,
      `${selectedObjects.length} selected presets`
    );
    setNewCollectionName('');
    notify(`Saved collection "${created.name}".`, 'success');
  };

  const handleRequestDeletePreset = (preset) => {
    setPendingDeletePreset({ preset, affectedCollections: getCollectionsContainingPreset(preset.id) });
  };

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const validation = validateImportedCollectionJson(await file.text());
      if (!validation.ok) {
        setImportError(validation.error);
        return;
      }
      setImportError(null);
      importCollections(validation.collections);
      notify(`Imported ${validation.collections.length} collection(s).`, 'success');
    } catch {
      setImportError('Failed to read selected file.');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Header row */}
      <div className="page-toolbar" style={{ marginBottom: 0 }}>
        <p className="page-lede">
          A curated, expandable library of CSS viewport presets plus arbitrary custom sizes. Verified
          device records and generic presets are explicitly labelled.
        </p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn"
            onClick={onOpenBreakpointTools}
            title="Generate width sweeps and breakpoint boundary test sets"
          >
            <Sliders size={14} /> Generators
          </button>
          <button type="button" className="btn btn-primary" onClick={onOpenCustomModal}>
            <Plus size={15} /> New custom viewport
          </button>
        </div>
      </div>

      {/* Tabs with sliding active indicator */}
      <div className="segmented has-indicator" role="tablist" aria-label="Device library views" ref={tabGroupRef}>
        <span className="slide-indicator" style={tabIndicatorStyle} aria-hidden="true" />
        <button
          role="tab"
          type="button"
          aria-selected={tab === 'presets'}
          data-slide-active={tab === 'presets' ? 'true' : 'false'}
          className={`segmented-item ${tab === 'presets' ? 'active' : ''}`}
          onClick={() => setTab('presets')}
        >
          <LayoutGrid size={13} /> Presets
          <span className="pill-count">{allDevices.length}</span>
        </button>
        <button
          role="tab"
          type="button"
          aria-selected={tab === 'collections'}
          data-slide-active={tab === 'collections' ? 'true' : 'false'}
          className={`segmented-item ${tab === 'collections' ? 'active' : ''}`}
          onClick={() => setTab('collections')}
        >
          <FolderOpen size={13} /> Collections
          <span className="pill-count">{collections.length}</span>
        </button>
      </div>

      {importError && (
        <ErrorNotice variant="error" title="Import rejected" onDismiss={() => setImportError(null)}>
          {importError}
        </ErrorNotice>
      )}

      {/* ---------------- PRESETS TAB ---------------- */}
      {tab === 'presets' && (
        <>
          {/* Sticky filter panel */}
          <div className="card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ position: 'relative' }}>
              <Search
                size={15}
                style={{
                  position: 'absolute',
                  left: 12,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted)'
                }}
              />
              <input
                type="search"
                className="input"
                style={{ paddingLeft: 36, height: 38 }}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, manufacturer, or CSS size (e.g. 390, Galaxy, iPad)…"
                aria-label="Search device library"
              />
            </div>

            {/* Category pills with sliding active indicator */}
            <div className="pill-group" ref={pillGroupRef} role="group" aria-label="Filter by category">
              <span className="slide-indicator" style={pillIndicatorStyle} aria-hidden="true" />
              {CATEGORIES.map((cat) => {
                const active = categoryFilter === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    data-slide-active={active ? 'true' : 'false'}
                    className={`pill ${active ? 'active' : ''}`}
                    onClick={() => setCategoryFilter(cat.id)}
                    aria-pressed={active}
                  >
                    {cat.label}
                    <span className="pill-count">{categoryCounts[cat.id] || 0}</span>
                  </button>
                );
              })}
            </div>

            {/* Secondary selects */}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <select
                className="select"
                style={{ width: 'auto', height: 32, fontSize: 12.5 }}
                value={manufacturerFilter}
                onChange={(e) => { setManufacturerFilter(e.target.value); setCategoryFilter('all'); }}
                aria-label="Filter by manufacturer"
              >
                {manufacturers.map((m) => (
                  <option key={m} value={m}>
                    {m === 'all' ? 'Manufacturer: All' : m}
                  </option>
                ))}
              </select>

              <select
                className="select"
                style={{ width: 'auto', height: 32, fontSize: 12.5 }}
                value={resolutionFilter}
                onChange={(e) => setResolutionFilter(e.target.value)}
                aria-label="Filter by resolution class"
              >
                <option value="all">Resolution: All</option>
                <option value={getResolutionClass(375)}>Mobile (&lt;480px)</option>
                <option value={getResolutionClass(768)}>Tablet / Medium (480–1023px)</option>
                <option value={getResolutionClass(1440)}>Laptop / Desktop (1024–1919px)</option>
                <option value={getResolutionClass(2560)}>Large / Ultrawide (1920px+)</option>
              </select>

              <select
                className="select"
                style={{ width: 'auto', height: 32, fontSize: 12.5 }}
                value={orientationFilter}
                onChange={(e) => setOrientationFilter(e.target.value)}
                aria-label="Filter by orientation"
              >
                <option value="all">Orientation: Any</option>
                <option value="portrait">Portrait capable</option>
                <option value="landscape">Landscape capable</option>
              </select>

              <select
                className="select"
                style={{ width: 'auto', height: 32, fontSize: 12.5 }}
                value={presetTypeFilter}
                onChange={(e) => setPresetTypeFilter(e.target.value)}
                aria-label="Filter by record type"
              >
                {TYPES.map((t) => (
                  <option key={t.id} value={t.id}>
                    Record: {t.label}
                  </option>
                ))}
              </select>

              <select
                className="select"
                style={{ width: 'auto', height: 32, fontSize: 12.5 }}
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort devices"
              >
                {SORTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    Sort: {s.label}
                  </option>
                ))}
              </select>

              {hasActiveFilters && (
                <button type="button" className="btn btn-sm btn-ghost" onClick={resetFilters}>
                  <X size={13} /> Reset filters
                </button>
              )}
            </div>
          </div>

          {/* Bulk actions */}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <button type="button" className="btn btn-sm" onClick={selectCommonDevices}>
              <Sparkles size={13} /> Common QA set
            </button>
            <button type="button" className="btn btn-sm" onClick={selectVisibleDevices}>
              <CheckSquare size={13} /> Select visible ({filteredDevices.length})
            </button>
            {selectedIds.length > 0 && (
              <button type="button" className="btn btn-sm btn-ghost" onClick={clearSelection}>
                Clear ({selectedIds.length})
              </button>
            )}
            <span style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--text-muted)' }}>
              Showing {filteredDevices.length} of {allDevices.length}
            </span>
          </div>

          {/* Grid */}
          {filteredDevices.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No matching presets"
              description="Nothing matched your search or filters. Reset them, or create a custom CSS viewport with exact pixel dimensions."
              actions={
                <>
                  <button type="button" className="btn" onClick={resetFilters}>
                    Reset filters
                  </button>
                  <button type="button" className="btn btn-primary" onClick={onOpenCustomModal}>
                    Create custom viewport
                  </button>
                </>
              }
            />
          ) : (
            <div className="device-library-grid">
              {filteredDevices.map((dev) => {
                const isSelected = selectedIds.includes(dev.id);
                return (
                  <article
                    key={dev.id}
                    className="card"
                    style={{
                      padding: 13,
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: 11,
                      borderColor: isSelected ? 'var(--accent-primary)' : undefined,
                      boxShadow: isSelected ? 'var(--shadow-md)' : undefined
                    }}
                  >
                    <div>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          gap: 8,
                          alignItems: 'flex-start'
                        }}
                      >
                        <label
                          style={{
                            display: 'flex',
                            gap: 9,
                            alignItems: 'flex-start',
                            cursor: 'pointer',
                            flex: 1,
                            minWidth: 0
                          }}
                        >
                          <input
                            type="checkbox"
                            className="check"
                            checked={isSelected}
                            onChange={() => toggleSelectDevice(dev.id)}
                            style={{ marginTop: 2 }}
                          />
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 600, fontSize: 13.5 }}>{dev.name}</div>
                            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                              {dev.manufacturer} · {dev.category}
                              {dev.releaseYear ? ` · ${dev.releaseYear}` : ''}
                            </div>
                          </div>
                        </label>

                        <span
                          className={`badge ${
                            dev.isCustom
                              ? 'badge-warning'
                              : dev.isGenericPreset
                                ? ''
                                : 'badge-success'
                          }`}
                        >
                          {dev.isCustom ? 'Custom' : dev.isGenericPreset ? 'Generic' : 'Verified'}
                        </span>
                      </div>

                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 11 }}>
                        <span className="badge badge-accent mono">
                          {dev.viewportWidth} × {dev.viewportHeight}
                        </span>
                        {dev.devicePixelRatio && (
                          <span className="badge mono">{dev.devicePixelRatio}x DPR</span>
                        )}
                      </div>

                      <div
                        style={{
                          fontSize: 11.5,
                          color: 'var(--text-muted)',
                          marginTop: 9,
                          lineHeight: 1.5
                        }}
                      >
                        {dev.notes || dev.source}
                      </div>
                    </div>

                    <div
                      style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 6,
                      paddingTop: 10,
                        borderTop: '1px solid var(--border-subtle)'
                      }}
                    >
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => onAddDevicesToWorkspace([dev])}
                      >
                        <Plus size={13} /> Add
                      </button>

                      {dev.isCustom && (
                        <div style={{ display: 'flex', gap: 2, marginLeft: 'auto' }}>
                          <button
                            type="button"
                            className="btn btn-sm btn-ghost btn-icon"
                            onClick={() => onEditCustomPreset(dev)}
                            title="Edit preset"
                            aria-label={`Edit ${dev.name}`}
                          >
                            <Edit3 size={13} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-ghost btn-icon"
                            onClick={() => {
                              duplicateCustomPreset(dev);
                              notify(`Duplicated "${dev.name}".`, 'success');
                            }}
                            title="Duplicate preset"
                            aria-label={`Duplicate ${dev.name}`}
                          >
                            <Copy size={13} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-ghost btn-icon"
                            onClick={() => handleRequestDeletePreset(dev)}
                            title="Delete preset"
                            aria-label={`Delete ${dev.name}`}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      )}
                      <DeviceFrameThumbnail device={dev} />
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Floating selection bar */}
          {selectedIds.length > 0 && (
            <div className="selection-bar">
              <span style={{ fontSize: 13, fontWeight: 600 }}>
                {selectedIds.length} preset{selectedIds.length === 1 ? '' : 's'} selected
              </span>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    onAddDevicesToWorkspace(selectedObjects);
                    clearSelection();
                    onNavigateWorkspace();
                  }}
                >
                  <Plus size={14} /> Add to workspace
                </button>
                <form
                  onSubmit={handleSaveSelectedAsCollection}
                  style={{ display: 'flex', gap: 6 }}
                >
                  <input
                    type="text"
                    className="input"
                    style={{ width: 170, height: 34, fontSize: 12.5 }}
                    placeholder="Collection name…"
                    value={newCollectionName}
                    onChange={(e) => setNewCollectionName(e.target.value)}
                    aria-label="New collection name"
                  />
                  <button type="submit" className="btn">
                    <FolderPlus size={14} /> Save
                  </button>
                </form>
              </div>
            </div>
          )}
        </>
      )}

      {/* ---------------- COLLECTIONS TAB ---------------- */}
      {tab === 'collections' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              style={{ display: 'none' }}
              onChange={handleImportFile}
            />
            <button type="button" className="btn btn-sm" onClick={() => fileInputRef.current?.click()}>
              <Upload size={13} /> Import JSON
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                triggerFileDownload(
                  'viewport-lab-collections.json',
                  JSON.stringify({ schemaVersion: 1, collections }, null, 2)
                );
                notify('Exported all collections.', 'success');
              }}
            >
              <Download size={13} /> Export all
            </button>
          </div>

          {collections.length === 0 ? (
            <EmptyState
              icon={FolderOpen}
              title="No collections yet"
              description="Collections bundle viewport presets into reusable suites such as Mobile QA, Tablet QA, or Client Review."
              actions={
                <button type="button" className="btn btn-primary" onClick={() => setTab('presets')}>
                  Browse presets
                </button>
              }
            />
          ) : (
            <div className="device-library-grid">
              {collections.map((col) => {
                const isRenaming = editingCollectionId === col.id;
                return (
                  <article key={col.id} className="card" style={{ padding: 14 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                      {isRenaming ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            if (renameCollection(col.id, editingCollectionName)) {
                              setEditingCollectionId(null);
                              notify('Renamed collection.', 'success');
                            }
                          }}
                          style={{ display: 'flex', gap: 6, flex: 1 }}
                        >
                          <input
                            className="input"
                            style={{ height: 32, fontSize: 12.5 }}
                            value={editingCollectionName}
                            onChange={(e) => setEditingCollectionName(e.target.value)}
                            autoFocus
                          />
                          <button type="submit" className="btn btn-sm btn-primary">
                            <Check size={13} />
                          </button>
                        </form>
                      ) : (
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 700, fontSize: 14 }}>{col.name}</div>
                          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                            {col.description || `${col.items.length} viewports`}
                          </div>
                        </div>
                      )}

                      {!isRenaming && (
                        <div style={{ display: 'flex', gap: 2, flexShrink: 0 }}>
                          <button
                            type="button"
                            className="btn btn-sm btn-ghost btn-icon"
                            onClick={() => {
                              setEditingCollectionId(col.id);
                              setEditingCollectionName(col.name);
                            }}
                            title="Rename"
                            aria-label={`Rename ${col.name}`}
                          >
                            <Edit3 size={13} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-ghost btn-icon"
                            onClick={() => {
                              duplicateCollection(col);
                              notify(`Duplicated "${col.name}".`, 'success');
                            }}
                            title="Duplicate"
                            aria-label={`Duplicate ${col.name}`}
                          >
                            <Copy size={13} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-ghost btn-icon"
                            onClick={() => {
                              triggerFileDownload(
                                `${col.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`,
                                JSON.stringify(col, null, 2)
                              );
                            }}
                            title="Export"
                            aria-label={`Export ${col.name}`}
                          >
                            <Download size={13} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-ghost btn-icon"
                            onClick={() => setPendingDeleteCollection(col)}
                            title="Delete"
                            aria-label={`Delete ${col.name}`}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      )}
                    </div>

                    <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginTop: 12 }}>
                      {col.items.slice(0, 6).map((item, idx) => (
                        <span key={`${col.id}-${idx}`} className="badge mono">
                          {item.width}×{item.height}
                        </span>
                      ))}
                      {col.items.length > 6 && (
                        <span className="badge">+{col.items.length - 6}</span>
                      )}
                    </div>

                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      style={{ marginTop: 12 }}
                      onClick={() => {
                        onAddDevicesToWorkspace(col.items, true);
                        onNavigateWorkspace();
                      }}
                    >
                      <Play size={12} /> Open in workspace
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingDeletePreset)}
        title="Delete custom viewport?"
        danger
        confirmLabel="Delete preset"
        message={
          pendingDeletePreset
            ? pendingDeletePreset.affectedCollections.length > 0
              ? `"${pendingDeletePreset.preset.name}" is used by: ${pendingDeletePreset.affectedCollections
                  .map((c) => c.name)
                  .join(', ')}. Deleting removes it from your custom presets.`
              : `Delete "${pendingDeletePreset.preset.name}" (${pendingDeletePreset.preset.viewportWidth}×${pendingDeletePreset.preset.viewportHeight}px)?`
            : ''
        }
        onCancel={() => setPendingDeletePreset(null)}
        onConfirm={() => {
          if (pendingDeletePreset) {
            deleteCustomPreset(pendingDeletePreset.preset.id);
            notify(`Deleted "${pendingDeletePreset.preset.name}".`, 'info');
            setPendingDeletePreset(null);
          }
        }}
      />

      <ConfirmDialog
        open={Boolean(pendingDeleteCollection)}
        title="Delete collection?"
        danger
        confirmLabel="Delete collection"
        message={
          pendingDeleteCollection
            ? `Delete "${pendingDeleteCollection.name}" (${pendingDeleteCollection.items.length} presets)?`
            : ''
        }
        onCancel={() => setPendingDeleteCollection(null)}
        onConfirm={() => {
          if (pendingDeleteCollection) {
            deleteCollection(pendingDeleteCollection.id);
            notify(`Deleted "${pendingDeleteCollection.name}".`, 'info');
            setPendingDeleteCollection(null);
          }
        }}
      />
    </div>
  );
}
