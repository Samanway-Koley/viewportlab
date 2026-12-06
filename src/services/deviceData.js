import rawDevices from '../data/devices.json' with { type: 'json' };

const VALID_CATEGORIES = new Set([
  'phone',
  'foldable',
  'tablet',
  'laptop',
  'desktop',
  'wearable',
  'tv',
  'breakpoint',
  'custom'
]);

export function validateDeviceRecord(record) {
  const errors = [];
  if (!record || typeof record !== 'object') {
    return { valid: false, errors: ['Device entry must be an object.'] };
  }
  if (!record.id || typeof record.id !== 'string') {
    errors.push('Missing stable string id.');
  }
  if (!record.name || typeof record.name !== 'string') {
    errors.push('Missing device name.');
  }
  if (!record.manufacturer || typeof record.manufacturer !== 'string') {
    errors.push('Missing manufacturer.');
  }
  if (!VALID_CATEGORIES.has(record.category)) {
    errors.push(`Invalid category "${record.category}".`);
  }
  if (!Number.isInteger(record.viewportWidth) || record.viewportWidth <= 0) {
    errors.push('viewportWidth must be a positive integer.');
  }
  if (!Number.isInteger(record.viewportHeight) || record.viewportHeight <= 0) {
    errors.push('viewportHeight must be a positive integer.');
  }
  if (
    record.devicePixelRatio !== null &&
    record.devicePixelRatio !== undefined &&
    (typeof record.devicePixelRatio !== 'number' ||
      !Number.isFinite(record.devicePixelRatio) ||
      record.devicePixelRatio <= 0)
  ) {
    errors.push('devicePixelRatio must be null or a positive number.');
  }
  return { valid: errors.length === 0, errors };
}

export function getResolutionClass(width) {
  if (width < 480) return 'mobile (<480px)';
  if (width < 1024) return 'tablet / medium (480–1023px)';
  if (width < 1920) return 'laptop / desktop (1024–1919px)';
  return 'large / ultrawide (1920px+)';
}

export function loadValidatedBundledDevices() {
  const seenIds = new Set();
  const validDevices = [];
  const validationWarnings = [];

  for (const entry of rawDevices) {
    const check = validateDeviceRecord(entry);
    if (!check.valid) {
      validationWarnings.push(`Skipped "${entry?.id || 'unknown'}": ${check.errors.join(' ')}`);
      continue;
    }
    if (seenIds.has(entry.id)) {
      validationWarnings.push(`Skipped duplicate device id "${entry.id}".`);
      continue;
    }
    seenIds.add(entry.id);
    validDevices.push({
      ...entry,
      isCustom: false,
      resolutionClass: getResolutionClass(entry.viewportWidth)
    });
  }

  return { devices: validDevices, warnings: validationWarnings };
}

export function validateCustomViewportInput({ name, width, height, dpr, orientation, notes }) {
  const cleanName = typeof name === 'string' ? name.trim() : '';
  if (!cleanName) {
    return { ok: false, error: 'Enter a name for this custom viewport.' };
  }
  if (cleanName.length > 80) {
    return { ok: false, error: 'Name must be 80 characters or fewer.' };
  }

  const rawWidth = String(width ?? '').trim();
  const rawHeight = String(height ?? '').trim();

  if (!/^\d+$/.test(rawWidth)) {
    return {
      ok: false,
      error: 'Width must be a positive whole integer in CSS pixels (no decimals, negatives, or letters).'
    };
  }
  if (!/^\d+$/.test(rawHeight)) {
    return {
      ok: false,
      error: 'Height must be a positive whole integer in CSS pixels (no decimals, negatives, or letters).'
    };
  }

  const parsedWidth = Number(rawWidth);
  const parsedHeight = Number(rawHeight);

  if (!Number.isSafeInteger(parsedWidth) || parsedWidth < 100 || parsedWidth > 10000) {
    return {
      ok: false,
      error:
        parsedWidth <= 0
          ? 'Width must be greater than 0 CSS pixels.'
          : 'Width must be between 100 and 10,000 CSS pixels.'
    };
  }

  if (!Number.isSafeInteger(parsedHeight) || parsedHeight < 100 || parsedHeight > 10000) {
    return {
      ok: false,
      error:
        parsedHeight <= 0
          ? 'Height must be greater than 0 CSS pixels.'
          : 'Height must be between 100 and 10,000 CSS pixels.'
    };
  }

  let parsedDpr = null;
  if (dpr !== null && dpr !== undefined && String(dpr).trim() !== '') {
    const numDpr = Number(String(dpr).trim());
    if (!Number.isFinite(numDpr) || numDpr <= 0 || numDpr > 10) {
      return {
        ok: false,
        error: 'Optional DPR must be a positive number up to 10 (for example 2 or 3).'
      };
    }
    parsedDpr = numDpr;
  }

  let finalWidth = parsedWidth;
  let finalHeight = parsedHeight;
  if (orientation === 'landscape' && finalWidth < finalHeight) {
    finalWidth = parsedHeight;
    finalHeight = parsedWidth;
  } else if (orientation === 'portrait' && finalWidth > finalHeight) {
    finalWidth = parsedHeight;
    finalHeight = parsedWidth;
  }

  const warning =
    finalWidth > 3840 || finalHeight > 3000
      ? 'Large CSS dimensions (>3840×3000 px) use extra browser memory. Scaling is applied visually to fit cards.'
      : null;

  return {
    ok: true,
    warning,
    preset: {
      name: cleanName,
      manufacturer: 'Custom',
      category: 'custom',
      viewportWidth: finalWidth,
      viewportHeight: finalHeight,
      devicePixelRatio: parsedDpr,
      orientations: ['portrait', 'landscape'],
      source: 'User custom CSS viewport',
      notes: typeof notes === 'string' ? notes.trim().slice(0, 240) : '',
      verifiedAt: null,
      isGenericPreset: false,
      isCustom: true
    }
  };
}

export function generateWidthSweep({ startWidth, endWidth, stepSize, fixedHeight, maxPresets = 100 }) {
  if (!/^\d+$/.test(String(startWidth ?? '').trim()) || !/^\d+$/.test(String(endWidth ?? '').trim())) {
    return { ok: false, error: 'Start width and end width must be positive whole numbers.' };
  }
  if (!/^\d+$/.test(String(stepSize ?? '').trim())) {
    return { ok: false, error: 'Step size must be a positive whole integer.' };
  }
  if (!/^\d+$/.test(String(fixedHeight ?? '').trim())) {
    return { ok: false, error: 'Fixed height must be a positive whole integer.' };
  }

  const start = Number(String(startWidth).trim());
  const end = Number(String(endWidth).trim());
  const step = Number(String(stepSize).trim());
  const height = Number(String(fixedHeight).trim());

  if (step <= 0) {
    return { ok: false, error: 'Step size must be at least 1 pixel.' };
  }
  if (start < 120 || end > 8000) {
    return { ok: false, error: 'Sweep widths must stay within 120px to 8000px.' };
  }
  if (height < 120 || height > 8000) {
    return { ok: false, error: 'Fixed height must stay within 120px to 8000px.' };
  }
  if (start > end) {
    return { ok: false, error: 'Start width must be less than or equal to end width.' };
  }

  const expectedCount = Math.floor((end - start) / step) + 1;
  if (expectedCount > maxPresets) {
    return {
      ok: false,
      error: `This sweep would generate ${expectedCount} viewports, exceeding the ${maxPresets}-preset safety limit. Increase step size or narrow the range.`
    };
  }

  const items = [];
  for (let w = start; w <= end; w += step) {
    items.push({
      presetId: `sweep-${w}x${height}`,
      name: `Sweep ${w}px`,
      width: w,
      height,
      dpr: null,
      notes: `Width sweep (${start}–${end}px, step ${step}px)`
    });
  }

  return {
    ok: true,
    items,
    heavyWarning:
      items.length > 10
        ? `Generating ${items.length} live iframes at once can slow down your browser. Consider enabling "Pause offscreen previews" or saving as a collection first.`
        : null
  };
}

export function generateBreakpointBoundaries(rawBreakpoints, fixedHeight = 840) {
  const heightStr = String(fixedHeight ?? '').trim();
  if (!/^\d+$/.test(heightStr)) {
    return { ok: false, error: 'Viewport height must be a positive whole number.' };
  }
  const height = Number(heightStr);
  if (height < 120 || height > 8000) {
    return { ok: false, error: 'Viewport height must be between 120px and 8000px.' };
  }

  const tokens = String(rawBreakpoints ?? '')
    .split(/[\s,;]+/)
    .map((t) => t.trim())
    .filter(Boolean);

  if (tokens.length === 0) {
    return { ok: false, error: 'Enter at least one CSS breakpoint width (for example: 640, 768, 1024).' };
  }
  if (tokens.length > 20) {
    return { ok: false, error: 'Enter at most 20 breakpoints at once.' };
  }

  const parsedBps = [];
  for (const token of tokens) {
    if (!/^\d+$/.test(token)) {
      return { ok: false, error: `"${token}" is not a valid positive integer pixel width.` };
    }
    const bp = Number(token);
    if (bp < 150 || bp > 7999) {
      return { ok: false, error: `Breakpoint ${bp}px must be between 150px and 7999px.` };
    }
    if (!parsedBps.includes(bp)) {
      parsedBps.push(bp);
    }
  }

  parsedBps.sort((a, b) => a - b);

  const items = [];
  for (const bp of parsedBps) {
    items.push(
      {
        presetId: `bp-${bp}-minus-1`,
        name: `${bp - 1}px (${bp} - 1)`,
        width: bp - 1,
        height,
        dpr: null,
        notes: `1px below ${bp}px breakpoint`
      },
      {
        presetId: `bp-${bp}-exact`,
        name: `${bp}px (exact)`,
        width: bp,
        height,
        dpr: null,
        notes: `Exact ${bp}px breakpoint`
      },
      {
        presetId: `bp-${bp}-plus-1`,
        name: `${bp + 1}px (${bp} + 1)`,
        width: bp + 1,
        height,
        dpr: null,
        notes: `1px above ${bp}px breakpoint`
      }
    );
  }

  return {
    ok: true,
    items,
    heavyWarning:
      items.length > 9
        ? `${items.length} boundary frames will be added. Consider Focus layout or offscreen frame pausing for smooth scrolling.`
        : null
  };
}
