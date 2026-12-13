import React, { useEffect } from 'react';
import { X, Search, Plus, CheckSquare, Sparkles } from '../icons';
import { EmptyState } from './EmptyState';

export function DevicePicker({
  open,
  onClose,
  deviceLib,
  onAddDevicesToWorkspace,
  onOpenCustomModal,
  onOpenFullLibrary
}) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const {
    filteredDevices,
    manufacturers,
    searchQuery,
    setSearchQuery,
    categoryFilter,
    setCategoryFilter,
    manufacturerFilter,
    setManufacturerFilter,
    sortBy,
    setSortBy,
    selectedIds,
    toggleSelectDevice,
    selectVisibleDevices,
    selectCommonDevices,
    clearSelection,
    allDevices
  } = deviceLib;

  const handleAddSelected = () => {
    const selectedObjects = allDevices.filter((d) => selectedIds.includes(d.id));
    if (selectedObjects.length === 0) return;
    onAddDevicesToWorkspace(selectedObjects);
    clearSelection();
    onClose();
  };

  return (
    <div
      className="modal-backdrop"
    >
      <div
        className="modal-panel modal-panel-wide"
        role="dialog"
        aria-modal="true"
        aria-labelledby="device-picker-title"
      >
        <div className="modal-header">
          <div>
            <h2 id="device-picker-title" style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>
              Add Viewport Presets
            </h2>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              Curated CSS viewport presets + custom sizes (not an exhaustive physical hardware list)
            </div>
          </div>

          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                onClose();
                onOpenCustomModal();
              }}
            >
              <Plus size={14} /> Custom Size
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-icon"
              onClick={onClose}
              aria-label="Close device picker"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {/* Search & Filters */}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', flex: '1 1 220px' }}>
              <Search
                size={14}
                style={{
                  position: 'absolute',
                  left: 10,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted)'
                }}
              />
              <input
                type="search"
                className="input"
                style={{ paddingLeft: 32 }}
                placeholder="Search model, manufacturer, or CSS size (e.g., 390, iPad, Pixel)…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search device presets"
              />
            </div>

            <select
              className="select"
              style={{ width: 'auto' }}
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by category"
            >
              <option value="all">All Categories</option>
              <option value="phone">Phones</option>
              <option value="foldable">Foldables</option>
              <option value="tablet">Tablets</option>
              <option value="laptop">Laptops</option>
              <option value="desktop">Desktops</option>
              <option value="wearable">Wearables</option>
              <option value="tv">TVs</option>
              <option value="breakpoint">Breakpoints</option>
              <option value="custom">Custom Presets</option>
            </select>

            <select
              className="select"
              style={{ width: 'auto' }}
              value={manufacturerFilter}
              onChange={(e) => setManufacturerFilter(e.target.value)}
              aria-label="Filter by manufacturer"
            >
              {manufacturers.map((m) => (
                <option key={m} value={m}>
                  {m === 'all' ? 'All Manufacturers' : m}
                </option>
              ))}
            </select>

            <select
              className="select"
              style={{ width: 'auto' }}
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort devices"
            >
              <option value="width-asc">Width: Narrow → Wide</option>
              <option value="width-desc">Width: Wide → Narrow</option>
              <option value="name-asc">Name: A → Z</option>
              <option value="category">Category</option>
            </select>
          </div>

          {/* Selection Helper Bar */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 8,
              flexWrap: 'wrap'
            }}
          >
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-sm" onClick={selectCommonDevices}>
                <Sparkles size={13} /> Select Common QA Set
              </button>
              <button type="button" className="btn btn-sm" onClick={selectVisibleDevices}>
                <CheckSquare size={13} /> Select Visible ({filteredDevices.length})
              </button>
              {selectedIds.length > 0 && (
                <button type="button" className="btn btn-sm btn-ghost" onClick={clearSelection}>
                  Clear Selection ({selectedIds.length})
                </button>
              )}
            </div>

            <button
              type="button"
              className="btn btn-sm btn-ghost"
              onClick={() => {
                onClose();
                onOpenFullLibrary();
              }}
            >
              Manage Collections & Presets →
            </button>
          </div>

          {/* Device Cards Grid */}
          {filteredDevices.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No matching viewport presets"
              description="Try clearing a category/manufacturer filter or create a custom CSS viewport with exact pixel dimensions."
              actions={
                <>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => {
                      setSearchQuery('');
                      setCategoryFilter('all');
                      setManufacturerFilter('all');
                    }}
                  >
                    Reset Filters
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => {
                      onClose();
                      onOpenCustomModal();
                    }}
                  >
                    Create Custom Viewport
                  </button>
                </>
              }
            />
          ) : (
            <div
              className="device-library-grid"
              style={{ padding: 2 }}
            >
              {filteredDevices.map((dev) => {
                const isSelected = selectedIds.includes(dev.id);
                return (
                  <div
                    key={dev.id}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: 8,
                      padding: '10px 12px',
                      borderRadius: 'var(--radius-md)',
                      background: isSelected ? 'var(--accent-primary-soft)' : 'var(--bg-surface-elevated)',
                      border: `1px solid ${isSelected ? 'var(--accent-primary)' : 'var(--border-subtle)'}`
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'flex-start' }}>
                      <label
                        style={{
                          display: 'flex',
                          gap: 8,
                          alignItems: 'flex-start',
                          cursor: 'pointer',
                          flex: 1,
                          minWidth: 0
                        }}
                      >
                        <input
                          type="checkbox" className="check"
                          checked={isSelected}
                          onChange={() => toggleSelectDevice(dev.id)}
                          style={{ marginTop: 3 }}
                        />
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 600, fontSize: 13 }}>{dev.name}</div>
                          <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                            {dev.manufacturer} · {dev.category}
                          </div>
                        </div>
                      </label>

                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => {
                          onAddDevicesToWorkspace([dev]);
                        }}
                        title={`Add ${dev.name} immediately`}
                      >
                        <Plus size={13} /> Add
                      </button>
                    </div>

                    <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', alignItems: 'center' }}>
                      <span className="badge badge-accent mono" style={{ whiteSpace: 'nowrap', flexShrink: 0, fontVariantNumeric: 'tabular-nums' }}>
                        {dev.viewportWidth} × {dev.viewportHeight} px
                      </span>
                      {dev.devicePixelRatio && (
                        <span className="badge mono">{dev.devicePixelRatio}x DPR</span>
                      )}
                      <span className={`badge ${dev.isGenericPreset ? '' : dev.isCustom ? 'badge-warning' : 'badge-success'}`}>
                        {dev.isCustom ? 'Custom' : dev.isGenericPreset ? 'Generic CSS' : 'Verified Spec'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button type="button" className="btn" onClick={onClose}>
            Close
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={selectedIds.length === 0}
            onClick={handleAddSelected}
          >
            <Plus size={15} /> Add Selected ({selectedIds.length}) to Workspace
          </button>
        </div>
      </div>
    </div>
  );
}
