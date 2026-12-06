export const VALID_ROUTES = new Set(['workspace', 'devices', 'saved', 'settings']);

export function getRouteFromHash(hash) {
  if (!hash) return 'workspace';
  const cleaned = hash.startsWith('#') ? hash.slice(1) : hash;
  if (cleaned.startsWith('share=')) return 'workspace';
  const route = cleaned.split('&')[0];
  return VALID_ROUTES.has(route) ? route : 'workspace';
}
