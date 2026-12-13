import { useState, useCallback } from 'react';

function createViewportInstance(input) {
  const width = Math.max(100, Math.min(10000, Math.round(Number(input.viewportWidth ?? input.width) || 390)));
  const height = Math.max(100, Math.min(10000, Math.round(Number(input.viewportHeight ?? input.height) || 844)));
  return {
    instanceId: input.instanceId || `vp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    presetId: input.id || input.presetId || 'custom',
    name: input.name || `Viewport ${width}×${height}`,
    width,
    height,
    originalWidth: Number(input.originalWidth) || width,
    originalHeight: Number(input.originalHeight) || height,
    dpr: input.devicePixelRatio ?? input.dpr ?? null,
    category: input.category || 'custom',
    chassisCategory: input.chassisCategory || input.category || 'custom',
    mockupId: input.mockupId || null,
    bezelWidth: Number(input.bezelWidth) || undefined,
    outerRadius: Number(input.outerRadius) || undefined,
    innerRadius: Number(input.innerRadius) || undefined,
    cutout: input.cutout || undefined,
    sideButtons: typeof input.sideButtons === 'boolean' ? input.sideButtons : undefined,
    chinOrStand: typeof input.chinOrStand === 'boolean' ? input.chinOrStand : undefined,
    finish: input.finish || undefined,
    isGenericPreset: Boolean(input.isGenericPreset),
    isCustom: Boolean(input.isCustom),
    notes: input.notes || '',
    paused: Boolean(input.paused),
    reloadNonce: 0
  };
}

export function usePreviewManager(initialDraft, initialPrefs) {
  const [viewports, setViewports] = useState(() => {
    if (initialDraft?.viewports && Array.isArray(initialDraft.viewports) && initialDraft.viewports.length > 0) {
      return initialDraft.viewports.map(createViewportInstance);
    }
    // Start empty: the user adds the first device(s) themselves.
    return [];
  });

  const [layout, setLayout] = useState(() => initialDraft?.layout || 'grid');
  const [scaleMode, setScaleMode] = useState(() => initialDraft?.scaleMode || initialPrefs?.defaultCardScaleMode || 'fit');
  const [zoom, setZoom] = useState(() => initialDraft?.zoom || initialPrefs?.customCardZoom || 0.55);
  const [focusedInstanceId, setFocusedInstanceId] = useState(() =>
    initialDraft?.viewports?.[0]?.instanceId || null
  );
  const [globalReloadNonce, setGlobalReloadNonce] = useState(0);

  const addViewports = useCallback((itemsToAdd, replaceExisting = false) => {
    const created = itemsToAdd.map(createViewportInstance);
    setViewports((prev) => {
      const next = replaceExisting ? created : [...prev, ...created];
      if (next.length > 0) {
        setFocusedInstanceId((curr) =>
          next.some((v) => v.instanceId === curr) ? curr : next[0].instanceId
        );
      }
      return next;
    });
    return created.length;
  }, []);

  const removeViewport = useCallback((instanceId) => {
    setViewports((prev) => {
      const next = prev.filter((vp) => vp.instanceId !== instanceId);
      setFocusedInstanceId((curr) =>
        curr === instanceId ? (next[0]?.instanceId || null) : curr
      );
      return next;
    });
  }, []);

  const clearAllViewports = useCallback(() => {
    setViewports([]);
    setFocusedInstanceId(null);
  }, []);

  const rotateViewport = useCallback((instanceId) => {
    setViewports((prev) =>
      prev.map((vp) =>
        vp.instanceId === instanceId
          ? { ...vp, width: vp.height, height: vp.width }
          : vp
      )
    );
  }, []);

  const restoreOriginalDimensions = useCallback((instanceId) => {
    setViewports((prev) =>
      prev.map((vp) =>
        vp.instanceId === instanceId
          ? { ...vp, width: vp.originalWidth, height: vp.originalHeight }
          : vp
      )
    );
  }, []);

  const updateViewportDimensions = useCallback((instanceId, { name, width, height }) => {
    const w = Math.max(100, Math.min(10000, Math.round(Number(width))));
    const h = Math.max(100, Math.min(10000, Math.round(Number(height))));
    setViewports((prev) =>
      prev.map((vp) =>
        vp.instanceId === instanceId
          ? {
              ...vp,
              name: name ? String(name).trim().slice(0, 60) : vp.name,
              width: w,
              height: h
            }
          : vp
      )
    );
  }, []);

  const updateViewportMockup = useCallback((instanceId, mockupId) => {
    setViewports((prev) => prev.map((vp) => vp.instanceId === instanceId ? { ...vp, mockupId: mockupId || null } : vp));
  }, []);

  const duplicateViewportCard = useCallback((instanceId) => {
    setViewports((prev) => {
      const idx = prev.findIndex((vp) => vp.instanceId === instanceId);
      if (idx === -1) return prev;
      const source = prev[idx];
      const copy = createViewportInstance({
        ...source,
        instanceId: undefined,
        name: `${source.name} (Copy)`
      });
      const next = [...prev];
      next.splice(idx + 1, 0, copy);
      return next;
    });
  }, []);

  const togglePauseViewport = useCallback((instanceId) => {
    setViewports((prev) =>
      prev.map((vp) =>
        vp.instanceId === instanceId ? { ...vp, paused: !vp.paused } : vp
      )
    );
  }, []);

  const pauseExcessViewports = useCallback((keepCount = 6) => {
    setViewports((prev) =>
      prev.map((vp, idx) => (idx >= keepCount ? { ...vp, paused: true } : { ...vp, paused: false }))
    );
  }, []);

  const resumeAllViewports = useCallback(() => {
    setViewports((prev) => prev.map((vp) => ({ ...vp, paused: false })));
  }, []);

  const reloadSingleViewport = useCallback((instanceId) => {
    setViewports((prev) =>
      prev.map((vp) =>
        vp.instanceId === instanceId ? { ...vp, reloadNonce: vp.reloadNonce + 1 } : vp
      )
    );
  }, []);

  const reloadAllViewports = useCallback(() => {
    setGlobalReloadNonce((n) => n + 1);
  }, []);

  const applyWorkspaceSnapshot = useCallback((snapshot) => {
    if (Array.isArray(snapshot.viewports)) {
      const mapped = snapshot.viewports.map(createViewportInstance);
      setViewports(mapped);
      setFocusedInstanceId(mapped[0]?.instanceId || null);
    }
    if (snapshot.layout) setLayout(snapshot.layout);
    if (snapshot.scaleMode) setScaleMode(snapshot.scaleMode);
    if (typeof snapshot.zoom === 'number') setZoom(snapshot.zoom);
  }, []);

  return {
    viewports,
    layout,
    setLayout,
    scaleMode,
    setScaleMode,
    zoom,
    setZoom,
    focusedInstanceId,
    setFocusedInstanceId,
    globalReloadNonce,
    addViewports,
    removeViewport,
    clearAllViewports,
    rotateViewport,
    restoreOriginalDimensions,
    updateViewportDimensions,
    updateViewportMockup,
    duplicateViewportCard,
    togglePauseViewport,
    pauseExcessViewports,
    resumeAllViewports,
    reloadSingleViewport,
    reloadAllViewports,
    applyWorkspaceSnapshot
  };
}
