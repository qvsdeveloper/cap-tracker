export const PIPELINE_STEPS = [
  { key: 'firstContactDate', label: 'First Contact' },
  { key: 'welcomeEmailSent', label: 'Welcome Email Sent' },
  { key: 'meeting1Date', label: 'Meeting 1' },
  { key: 'meeting2Date', label: 'Meeting 2' },
  { key: 'thirdNightEmailSent', label: '3rd Night Email Sent' },
  { key: 'meeting3Date', label: 'Meeting 3' },
];

// Single source of truth for every email-action key + its human-readable
// label -- consolidates what used to be three independent hardcoded copies
// (getActionBadge's inline logic, actionLink.js's VALID_LINK_ACTIONS, and
// DetailView.jsx's EMAIL_TYPE_ACTION) into one place.
export const EMAIL_ACTIONS = [
  { key: 'welcomeEmailSent', label: 'Welcome Email' },
  { key: 'thirdNightEmailSent', label: '3rd Night Email' },
  { key: 'uniformEmailSent', label: 'Uniform Links Email' },
];

function daysSince(dateStr) {
  if (!dateStr) return null;
  // Tolerate a full ISO timestamp (e.g. from a Sheets cell that got
  // auto-converted to a Date) by keeping only the YYYY-MM-DD part.
  const then = new Date(dateStr.slice(0, 10) + 'T00:00:00');
  if (Number.isNaN(then.getTime())) return null;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return Math.floor((now - then) / (1000 * 60 * 60 * 24));
}

export function getMeetingCount(cadet) {
  return [cadet.meeting1Date, cadet.meeting2Date, cadet.meeting3Date].filter(Boolean).length;
}

export function isReadyToJoin(cadet) {
  return !!cadet.meeting3Date;
}

export function getTemperature(cadet) {
  if (isReadyToJoin(cadet)) {
    return { emoji: '🔥', label: 'Ready', color: '#ef4444' };
  }
  const days = daysSince(cadet.firstContactDate);
  if (days === null) {
    return { emoji: '', label: 'No Contact', color: '#94a3b8' };
  }
  if (days <= 21) return { emoji: '🔥', label: 'Hot', color: '#ef4444' };
  if (days <= 45) return { emoji: '☀️', label: 'Warm', color: '#f59e0b' };
  if (days <= 90) return { emoji: '🌥️', label: 'Cooling', color: '#94a3b8' };
  return { emoji: '❄️', label: 'Cold', color: '#3b82f6' };
}

export function getStaleDays(cadet) {
  const days = daysSince(cadet.lastTouched);
  if (days === null || days <= 5) return null;
  return days;
}

// Returns { key, label } for the next due action, or null when nothing is
// due. Checked in priority order: a Joined-but-not-yet-sent-uniform-email
// cadet first (once Joined, none of the earlier-pipeline checks apply),
// then Ready to Join, then 3rd Night, then Welcome.
export function getActionInfo(cadet) {
  if (cadet.status === 'Joined' && !cadet.uniformEmailSent) {
    return { key: 'uniformEmailSent', label: 'Send Uniform Links Email' };
  }
  if (isReadyToJoin(cadet)) return { key: null, label: 'Ready to Join!' };
  const meetings = getMeetingCount(cadet);
  if (meetings >= 2 && !cadet.thirdNightEmailSent) {
    return { key: 'thirdNightEmailSent', label: 'Send 3rd Night Email' };
  }
  if (cadet.firstContactDate && !cadet.welcomeEmailSent) {
    return { key: 'welcomeEmailSent', label: 'Send Welcome Email' };
  }
  return null;
}

export function getActionBadge(cadet) {
  return getActionInfo(cadet)?.label || null;
}

export function getActionKey(cadet) {
  return getActionInfo(cadet)?.key || null;
}

export function getPipelineDotStatus(cadet) {
  const values = PIPELINE_STEPS.map((step) => !!cadet[step.key]);
  const firstPendingIndex = values.findIndex((v) => !v);
  return values.map((done, i) => {
    if (done) return 'done';
    if (i === firstPendingIndex) return 'next';
    return 'pending';
  });
}

// Priority tiers for the Active list, lower number = higher priority.
export function getSortTier(cadet) {
  if (isReadyToJoin(cadet)) return 1;
  const meetings = getMeetingCount(cadet);
  if (meetings >= 2 && !cadet.thirdNightEmailSent) return 2;
  if (cadet.firstContactDate && !cadet.welcomeEmailSent) return 3;
  if (cadet.meeting1Date) return 4;
  if (cadet.firstContactDate) return 5;
  return 6;
}

export function getLatestActivityDate(cadet) {
  const dates = [
    cadet.lastTouched,
    cadet.meeting3Date,
    cadet.thirdNightEmailSent,
    cadet.meeting2Date,
    cadet.meeting1Date,
    cadet.welcomeEmailSent,
    cadet.firstContactDate,
  ].filter(Boolean);
  if (dates.length === 0) return '';
  return dates.reduce((latest, d) => (d > latest ? d : latest), dates[0]);
}

export function sortActiveCadets(cadets) {
  return [...cadets].sort((a, b) => {
    const tierDiff = getSortTier(a) - getSortTier(b);
    if (tierDiff !== 0) return tierDiff;
    return getLatestActivityDate(b).localeCompare(getLatestActivityDate(a));
  });
}
