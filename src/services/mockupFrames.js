import mockupData from '../data/mockups.json' with { type: 'json' };

export const MOCKUP_FRAMES = mockupData;

function frameCategory(item) {
  const raw = String(item?.category || item?.chassisCategory || '').toLowerCase();
  const text = `${item?.name || ''} ${item?.presetId || ''}`.toLowerCase();
  if (raw === 'foldable' || /fold|razr/.test(text)) return 'foldable';
  if (raw === 'wearable' || /watch|wear os/.test(text)) return 'watch';
  if (raw === 'tablet' || /ipad|tablet|galaxy tab|surface duo/.test(text)) return 'tablet';
  if (raw === 'laptop' || /laptop|macbook|notebook|chromebook|thinkpad/.test(text)) return 'laptop';
  if (raw === 'desktop' || raw === 'ultrawide' || raw === 'tv' || /monitor|desktop|imac|display|television/.test(text)) return 'desktop';
  if (raw === 'breakpoint') {
    const width = Number(item?.width || item?.viewportWidth) || 0;
    return width < 600 ? 'phone' : width < 1100 ? 'tablet' : width < 2200 ? 'laptop' : 'desktop';
  }
  if (raw === 'phone') return 'phone';
  const width = Number(item?.width || item?.viewportWidth) || 0;
  return width < 600 ? 'phone' : width < 900 ? 'tablet' : width < 1600 ? 'laptop' : 'desktop';
}

const STOP_WORDS = new Set(['the', 'and', 'for', 'with', 'from', 'representative', 'viewport', 'device', 'screen', 'main', 'default', 'scaled', 'css', 'px', 'gen', 'generation', 'inch', 'inches', 'model', 'series']);
const STRONG_WORDS = new Set(['apple', 'iphone', 'samsung', 'galaxy', 'google', 'pixel', 'xiaomi', 'motorola', 'razr', 'oneplus', 'oppo', 'ipad', 'macbook', 'surface', 'thinkpad', 'watch', 'fold', 'folded', 'unfolded', 'pro', 'max', 'mini', 'air']);
function tokens(value) {
  return String(value || '').toLowerCase().match(/[a-z]+|\d+/g)?.filter((token) => {
    if (STOP_WORDS.has(token)) return false;
    if (/^20\d{2}$/.test(token)) return false;
    return true;
  }) || [];
}
function scoreFrame(frame, item, wantedCategory, wantedRatio, itemTokens) {
  if (frame.category !== wantedCategory) return -Infinity;
  const candidateTokens = new Set(tokens(`${frame.id} ${frame.title}`));
  let score = 50;
  for (const token of itemTokens) {
    if (!candidateTokens.has(token)) continue;
    score += /^\d+$/.test(token) ? 7 : STRONG_WORDS.has(token) ? 6 : 1.5;
  }
  const canRotate = ['phone', 'foldable', 'tablet', 'watch'].includes(frame.category);
  const directDiff = Math.abs(Math.log(Math.max(0.01, frame.aspect) / Math.max(0.01, wantedRatio)));
  const rotatedDiff = canRotate ? Math.abs(Math.log(Math.max(0.01, 1 / frame.aspect) / Math.max(0.01, wantedRatio))) : Infinity;
  const ratioDiff = Math.min(directDiff, rotatedDiff);
  score += 80 * Math.exp(-ratioDiff * 14);
  const itemText = `${item?.name || ''} ${item?.presetId || ''}`.toLowerCase();
  const frameText = `${frame.id} ${frame.title}`.toLowerCase();
  if (wantedCategory === 'foldable') {
    const wantsOpen = /unfold|inner|main display/.test(itemText);
    const wantsCover = /outer|cover|folded/.test(itemText);
    const candidateOpen = /unfold/.test(frameText);
    const candidateFolded = /folded/.test(frameText);
    if (wantsOpen && candidateOpen) score += 28;
    if (wantsOpen && candidateFolded) score -= 35;
    if (wantsCover && candidateFolded) score += 28;
    if (wantsCover && candidateOpen) score -= 35;
  }
  return score;
}

export function getAutoMockupFrame(item) {
  const wantedCategory = frameCategory(item);
  const width = Number(item?.width || item?.viewportWidth) || 390;
  const height = Number(item?.height || item?.viewportHeight) || 844;
  const wantedRatio = width / height;
  const itemTokens = tokens(`${item?.presetId || item?.id || ''} ${item?.name || ''}`);
  let best = null; let bestScore = -Infinity;
  for (const frame of MOCKUP_FRAMES) {
    const score = scoreFrame(frame, item, wantedCategory, wantedRatio, itemTokens);
    if (score > bestScore) { best = frame; bestScore = score; }
  }
  return best;
}

export function getMockupFrame(item) {
  if (item?.mockupId) {
    const custom = MOCKUP_FRAMES.find((frame) => frame.id === item.mockupId);
    if (custom) return custom;
  }
  const automatic = getAutoMockupFrame(item);
  if (!automatic) return null;
  const geometry = getMockupGeometry(automatic, item);
  const viewportAspect = (Number(item?.width || item?.viewportWidth) || 390) / (Number(item?.height || item?.viewportHeight) || 844);
  const screenAspect = geometry.screen.width / geometry.screen.height;
  const mismatch = Math.abs(Math.log(screenAspect / viewportAspect));
  const tolerance = ({ phone: 0.14, foldable: 0.22, tablet: 0.16, laptop: 0.14, desktop: 0.12, watch: 0.18 })[automatic.category] ?? 0.16;
  // If no mockup in the library has a compatible screen window (e.g. 32:9 monitor),
  // use the correctly proportioned CSS chassis rather than distorting the vendor frame.
  return mismatch > tolerance ? null : automatic;
}

export function getMockupGeometry(frame, item) {
  if (!frame) return null;
  const viewportRatio = (Number(item?.width || item?.viewportWidth) || 390) / (Number(item?.height || item?.viewportHeight) || 844);
  const canRotate = ['phone', 'foldable', 'tablet', 'watch'].includes(frame.category);
  const rotate = canRotate && ((viewportRatio > 1 && frame.aspect < 1) || (viewportRatio < 1 && frame.aspect > 1));
  if (!rotate) return { width: frame.width, height: frame.height, screen: frame.screen, rotation: 0 };
  const screen = frame.screen;
  const isLandscapeViewport = viewportRatio > 1;
  if (isLandscapeViewport) {
    return {
      width: frame.height, height: frame.width, rotation: 90,
      screen: { x: frame.height - screen.y - screen.height, y: screen.x, width: screen.height, height: screen.width, radius: screen.radius }
    };
  }
  return {
    width: frame.height, height: frame.width, rotation: -90,
    screen: { x: screen.y, y: frame.width - screen.x - screen.width, width: screen.height, height: screen.width, radius: screen.radius }
  };
}

export function getMockupFrameUrl(frameOrId) {
  const id = typeof frameOrId === 'string' ? frameOrId : frameOrId?.id;
  if (!id) return '';
  const assetBase = import.meta.env.DEV ? '/' : import.meta.env.BASE_URL;
  return `${assetBase}mockups/${encodeURIComponent(id)}.png`;
}

export function getMockupCategoryLabel(category) {
  return ({ phone: 'Phones', foldable: 'Foldables', tablet: 'Tablets', laptop: 'Laptops', desktop: 'Monitors and TVs', watch: 'Watches' })[category] || 'Other';
}
