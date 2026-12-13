import { validateTargetUrl } from './urlValidation.js';

const VALID_LAYOUTS = new Set(['grid', 'strip', 'focus', 'compact']);

export function triggerFileDownload(filename, content, mimeType = 'application/json') {
  const blob = new Blob([content], { type: mimeType });
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
}

export function validateImportedWorkspaceJson(rawText) {
  if (typeof rawText !== 'string' || !rawText.trim()) {
    return { ok: false, error: 'Imported file is empty.' };
  }
  if (rawText.length > 500_000) {
    return { ok: false, error: 'Imported JSON exceeds 500 KB maximum size.' };
  }

  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, error: 'Invalid JSON syntax. Please import a valid Viewport Lab JSON file.' };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'Imported JSON root must be a configuration object.' };
  }

  // Support importing either a single workspace config OR a multi-workspace bundle
  if (Array.isArray(parsed.workspaces)) {
    const cleaned = [];
    for (const ws of parsed.workspaces.slice(0, 100)) {
      const single = normalizeSingleWorkspaceObject(ws);
      if (single.ok) cleaned.push(single.workspace);
    }
    if (cleaned.length === 0) {
      return { ok: false, error: 'No valid workspaces found in imported bundle.' };
    }
    return { ok: true, mode: 'bundle', workspaces: cleaned };
  }

  const single = normalizeSingleWorkspaceObject(parsed);
  if (!single.ok) return single;
  return { ok: true, mode: 'single', workspace: single.workspace };
}

function normalizeSingleWorkspaceObject(obj) {
  if (!obj || typeof obj !== 'object') {
    return { ok: false, error: 'Workspace object is invalid.' };
  }

  const rawViewports = Array.isArray(obj.viewports) ? obj.viewports : null;
  if (!rawViewports || rawViewports.length === 0) {
    return { ok: false, error: 'Workspace JSON must contain a non-empty "viewports" array.' };
  }

  const cleanViewports = [];
  for (let i = 0; i < Math.min(rawViewports.length, 100); i += 1) {
    const vp = rawViewports[i];
    if (!vp || typeof vp !== 'object') continue;
    const width = Number(vp.width ?? vp.viewportWidth);
    const height = Number(vp.height ?? vp.viewportHeight);
    if (!Number.isInteger(width) || width < 100 || width > 10000) continue;
    if (!Number.isInteger(height) || height < 100 || height > 10000) continue;
    const dprVal = vp.dpr ?? vp.devicePixelRatio ?? null;
    cleanViewports.push({
      presetId: String(vp.presetId || vp.id || `imported-${i}`),
      name: String(vp.name || `Viewport ${width}×${height}`).slice(0, 64),
      width,
      height,
      dpr: typeof dprVal === 'number' && Number.isFinite(dprVal) && dprVal > 0 && dprVal <= 10 ? dprVal : null
    });
  }

  if (cleanViewports.length === 0) {
    return { ok: false, error: 'All viewport entries in JSON had invalid dimensions (must be 100–10000 px integers).' };
  }

  let validatedUrl = '';
  if (typeof obj.targetUrl === 'string' && obj.targetUrl.trim()) {
    const check = validateTargetUrl(obj.targetUrl);
    if (!check.ok) {
      return { ok: false, error: `Imported targetUrl rejected: ${check.error}` };
    }
    validatedUrl = check.url;
  }

  return {
    ok: true,
    workspace: {
      id: `ws-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: String(obj.name || 'Imported Workspace').slice(0, 70),
      targetUrl: validatedUrl,
      layout: VALID_LAYOUTS.has(obj.layout) ? obj.layout : 'grid',
      scaleMode: obj.scaleMode === 'manual' ? 'manual' : 'fit',
      zoom: typeof obj.zoom === 'number' && obj.zoom >= 0.2 && obj.zoom <= 1 ? obj.zoom : 0.55,
      viewports: cleanViewports,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
  };
}

export function validateImportedCollectionJson(rawText) {
  if (typeof rawText !== 'string' || !rawText.trim()) {
    return { ok: false, error: 'Imported collection file is empty.' };
  }
  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, error: 'Invalid JSON syntax.' };
  }

  const rawList = Array.isArray(parsed)
    ? parsed
    : Array.isArray(parsed?.collections)
      ? parsed.collections
      : parsed?.items
        ? [parsed]
        : null;

  if (!rawList) {
    return { ok: false, error: 'Expected a collection object with "items" or an array of collections.' };
  }

  const collections = [];
  for (const col of rawList.slice(0, 50)) {
    if (!col || typeof col !== 'object' || !Array.isArray(col.items)) continue;
    const validItems = col.items
      .slice(0, 120)
      .map((item, idx) => {
        const w = Number(item.width ?? item.viewportWidth);
        const h = Number(item.height ?? item.viewportHeight);
        if (!Number.isInteger(w) || w < 100 || w > 10000) return null;
        if (!Number.isInteger(h) || h < 100 || h > 10000) return null;
        const dpr = item.dpr ?? item.devicePixelRatio ?? null;
        return {
          presetId: String(item.presetId || item.id || `col-item-${idx}`),
          name: String(item.name || `${w}×${h}`).slice(0, 60),
          width: w,
          height: h,
          dpr: typeof dpr === 'number' && dpr > 0 && dpr <= 10 ? dpr : null
        };
      })
      .filter(Boolean);

    if (validItems.length > 0) {
      collections.push({
        id: `col-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: String(col.name || 'Imported Collection').slice(0, 60),
        description: String(col.description || 'Imported device collection').slice(0, 160),
        isBuiltInStarter: false,
        items: validItems
      });
    }
  }

  if (collections.length === 0) {
    return { ok: false, error: 'No valid device collections found in JSON.' };
  }

  return { ok: true, collections };
}

export function buildStandaloneHtmlExport(htmlSource, cssSource) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Viewport Lab Lab Export</title>
  <style>
${cssSource || ''}
  </style>
</head>
<body>
${htmlSource || ''}
</body>
</html>
`;
}
