import { useMemo, useState, useCallback } from 'react';
import {
  loadValidatedBundledDevices,
  getResolutionClass,
  validateCustomViewportInput
} from '../services/deviceData';
import {
  saveCustomPresetsList,
  saveCollectionsList
} from '../services/workspaceStorage';
import { useDebouncedValue } from './useDebouncedValue';

export function useDeviceLibrary({ initialCustomPresets, initialCollections, notify }) {
  const bundled = useMemo(() => loadValidatedBundledDevices(), []);
  const [customPresets, setCustomPresets] = useState(initialCustomPresets || []);
  const [collections, setCollections] = useState(initialCollections || []);

  // Filter & sort state
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedQuery = useDebouncedValue(searchQuery, 120);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [manufacturerFilter, setManufacturerFilter] = useState('all');
  const [resolutionFilter, setResolutionFilter] = useState('all');
  const [orientationFilter, setOrientationFilter] = useState('all');
  const [presetTypeFilter, setPresetTypeFilter] = useState('all'); // 'all' | 'verified' | 'generic' | 'custom'
  const [sortBy, setSortBy] = useState('width-asc');

  // Multi-selection IDs
  const [selectedIds, setSelectedIds] = useState([]);

  const allDevices = useMemo(() => {
    const normalizedCustom = customPresets.map((item) => ({
      ...item,
      isCustom: true,
      category: item.category || 'custom',
      manufacturer: item.manufacturer || 'Custom',
      resolutionClass: getResolutionClass(item.viewportWidth)
    }));
    return [...normalizedCustom, ...bundled.devices];
  }, [customPresets, bundled.devices]);

  const manufacturers = useMemo(() => {
    const set = new Set(allDevices.map((d) => d.manufacturer));
    return ['all', ...Array.from(set).sort()];
  }, [allDevices]);

  const filteredDevices = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();

    const list = allDevices.filter((dev) => {
      if (categoryFilter !== 'all' && dev.category !== categoryFilter) return false;
      if (manufacturerFilter !== 'all' && dev.manufacturer !== manufacturerFilter) return false;
      if (resolutionFilter !== 'all' && dev.resolutionClass !== resolutionFilter) return false;
      if (
        orientationFilter !== 'all' &&
        Array.isArray(dev.orientations) &&
        !dev.orientations.includes(orientationFilter)
      ) {
        return false;
      }
      if (presetTypeFilter === 'verified' && (dev.isGenericPreset || dev.isCustom)) return false;
      if (presetTypeFilter === 'generic' && !dev.isGenericPreset) return false;
      if (presetTypeFilter === 'custom' && !dev.isCustom) return false;

      if (q) {
        const dimString = `${dev.viewportWidth}x${dev.viewportHeight} ${dev.viewportWidth}×${dev.viewportHeight}`;
        const haystack = `${dev.name} ${dev.manufacturer} ${dev.category} ${dimString} ${dev.notes || ''}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      switch (sortBy) {
        case 'width-asc':
          return a.viewportWidth - b.viewportWidth || a.name.localeCompare(b.name);
        case 'width-desc':
          return b.viewportWidth - a.viewportWidth || a.name.localeCompare(b.name);
        case 'height-asc':
          return a.viewportHeight - b.viewportHeight || a.name.localeCompare(b.name);
        case 'height-desc':
          return b.viewportHeight - a.viewportHeight || a.name.localeCompare(b.name);
        case 'name-asc':
          return a.name.localeCompare(b.name);
        case 'category':
          return a.category.localeCompare(b.category) || a.viewportWidth - b.viewportWidth;
        default:
          return 0;
      }
    });

    return list;
  }, [
    allDevices,
    debouncedQuery,
    categoryFilter,
    manufacturerFilter,
    resolutionFilter,
    orientationFilter,
    presetTypeFilter,
    sortBy
  ]);

  const toggleSelectDevice = useCallback((id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }, []);

  const selectVisibleDevices = useCallback(() => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      filteredDevices.forEach((d) => next.add(d.id));
      return Array.from(next);
    });
  }, [filteredDevices]);

  const selectCommonDevices = useCallback(() => {
    const commonIds = [
      'bp-xs-320',
      'iphone-12-13-14-15-16-16e',
      'iphone-15-16-pro-max',
      'galaxy-z-fold-inner-unfolded',
      'ipad-10th-air-11',
      'macbook-air-13-m1-m4',
      'desktop-fhd-1080p'
    ];
    setSelectedIds(commonIds.filter((id) => allDevices.some((d) => d.id === id)));
  }, [allDevices]);

  const clearSelection = useCallback(() => {
    setSelectedIds([]);
  }, []);

  const persistCustomPresets = useCallback(
    (nextList) => {
      setCustomPresets(nextList);
      const res = saveCustomPresetsList(nextList);
      if (!res.ok && notify) {
        notify(res.error, 'warning');
      }
    },
    [notify]
  );

  const persistCollections = useCallback(
    (nextList) => {
      setCollections(nextList);
      const res = saveCollectionsList(nextList);
      if (!res.ok && notify) {
        notify(res.error, 'warning');
      }
    },
    [notify]
  );

  const createCustomPreset = useCallback(
    (input) => {
      const check = validateCustomViewportInput(input);
      if (!check.ok) return check;
      const newPreset = {
        ...check.preset,
        id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString()
      };
      persistCustomPresets([newPreset, ...customPresets]);
      return { ok: true, preset: newPreset, warning: check.warning };
    },
    [customPresets, persistCustomPresets]
  );

  const updateCustomPreset = useCallback(
    (id, input) => {
      const check = validateCustomViewportInput(input);
      if (!check.ok) return check;
      const next = customPresets.map((p) =>
        p.id === id
          ? {
              ...p,
              ...check.preset,
              id,
              updatedAt: new Date().toISOString()
            }
          : p
      );
      persistCustomPresets(next);
      return { ok: true, preset: next.find((p) => p.id === id), warning: check.warning };
    },
    [customPresets, persistCustomPresets]
  );

  const duplicateCustomPreset = useCallback(
    (preset) => {
      const copy = {
        ...preset,
        id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: `${preset.name} (Copy)`,
        manufacturer: 'Custom',
        category: 'custom',
        isCustom: true,
        createdAt: new Date().toISOString()
      };
      persistCustomPresets([copy, ...customPresets]);
      return copy;
    },
    [customPresets, persistCustomPresets]
  );

  const getCollectionsContainingPreset = useCallback(
    (presetId) =>
      collections.filter((col) => col.items.some((item) => item.presetId === presetId)),
    [collections]
  );

  const deleteCustomPreset = useCallback(
    (presetId) => {
      persistCustomPresets(customPresets.filter((p) => p.id !== presetId));
      setSelectedIds((prev) => prev.filter((x) => x !== presetId));
    },
    [customPresets, persistCustomPresets]
  );

  // Collections CRUD
  const createCollection = useCallback(
    (name, items, description = '') => {
      const cleanName = String(name || '').trim() || 'Untitled Collection';
      const newCol = {
        id: `col-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: cleanName.slice(0, 60),
        description: String(description || '').slice(0, 160),
        isBuiltInStarter: false,
        createdAt: new Date().toISOString(),
        items: items.map((item) => ({
          presetId: item.id || item.presetId || `vp-${item.width}x${item.height}`,
          name: item.name,
          width: item.viewportWidth ?? item.width,
          height: item.viewportHeight ?? item.height,
          dpr: item.devicePixelRatio ?? item.dpr ?? null
        }))
      };
      persistCollections([newCol, ...collections]);
      return newCol;
    },
    [collections, persistCollections]
  );

  const renameCollection = useCallback(
    (id, nextName) => {
      const clean = String(nextName || '').trim();
      if (!clean) return false;
      persistCollections(
        collections.map((c) => (c.id === id ? { ...c, name: clean.slice(0, 60) } : c))
      );
      return true;
    },
    [collections, persistCollections]
  );

  const duplicateCollection = useCallback(
    (col) => {
      const copy = {
        ...col,
        id: `col-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: `${col.name} (Copy)`,
        isBuiltInStarter: false
      };
      persistCollections([copy, ...collections]);
      return copy;
    },
    [collections, persistCollections]
  );

  const deleteCollection = useCallback(
    (id) => {
      persistCollections(collections.filter((c) => c.id !== id));
    },
    [collections, persistCollections]
  );

  const importCollections = useCallback(
    (newCollections) => {
      persistCollections([...newCollections, ...collections]);
    },
    [collections, persistCollections]
  );

  const resetAllDeviceData = useCallback((starterCollections) => {
    setCustomPresets([]);
    setCollections(starterCollections);
    setSelectedIds([]);
  }, []);

  return {
    allDevices,
    filteredDevices,
    customPresets,
    collections,
    manufacturers,
    datasetWarnings: bundled.warnings,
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
    createCustomPreset,
    updateCustomPreset,
    duplicateCustomPreset,
    getCollectionsContainingPreset,
    deleteCustomPreset,
    createCollection,
    renameCollection,
    duplicateCollection,
    deleteCollection,
    importCollections,
    resetAllDeviceData
  };
}
