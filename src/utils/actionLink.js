import { PIPELINE_STEPS } from './pipeline.js';

// The two pipeline dates a Welcome/3rd-Night email stamps -- the only
// actions a deep link is allowed to carry (FR2.1's "one pre-identified
// action" scoping). Anything else is simply invalid (NFR3's safe-degrade).
const VALID_LINK_ACTIONS = ['welcomeEmailSent', 'thirdNightEmailSent'];

export function isValidLinkAction(action) {
  return VALID_LINK_ACTIONS.includes(action);
}

export function getLinkActionLabel(action) {
  const step = PIPELINE_STEPS.find((s) => s.key === action);
  return step ? step.label : '';
}

// Reads `cadet` and `action` from a URLSearchParams-compatible query
// string. Returns null unless both are present -- only a cadet ID and an
// action key ever travel in the URL, never PII (FR2.2).
export function parseActionLink(search) {
  const params = new URLSearchParams(search);
  const cadetId = params.get('cadet');
  const action = params.get('action');
  if (!cadetId || !action) return null;
  return { cadetId, action };
}

// Mirrors the existing touch() pattern in DetailView.jsx -- this is the
// only place the actual mutation happens (FR2.3).
export function applyLinkAction(cadet, action, dateStr) {
  return { ...cadet, [action]: dateStr, lastTouched: dateStr };
}

export function buildActionLink(origin, basePath, cadetId, action) {
  const url = new URL(basePath, origin);
  url.searchParams.set('cadet', cadetId);
  url.searchParams.set('action', action);
  return url.toString();
}
