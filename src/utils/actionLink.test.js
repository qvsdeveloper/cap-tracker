import { describe, expect, it } from 'vitest';
import {
  isValidLinkAction,
  getLinkActionLabel,
  parseActionLink,
  applyLinkAction,
  buildActionLink,
} from './actionLink.js';

describe('isValidLinkAction', () => {
  it('is true for the three pre-identified actions', () => {
    expect(isValidLinkAction('welcomeEmailSent')).toBe(true);
    expect(isValidLinkAction('thirdNightEmailSent')).toBe(true);
    expect(isValidLinkAction('uniformEmailSent')).toBe(true);
  });

  it('is false for an unrecognized action', () => {
    expect(isValidLinkAction('meeting1Date')).toBe(false);
  });
});

describe('getLinkActionLabel', () => {
  it('returns the human-readable email-action label', () => {
    expect(getLinkActionLabel('welcomeEmailSent')).toBe('Welcome Email');
    expect(getLinkActionLabel('uniformEmailSent')).toBe('Uniform Links Email');
  });
});

describe('parseActionLink', () => {
  it('returns cadetId and action when both are present', () => {
    expect(parseActionLink('?cadet=c-1&action=welcomeEmailSent')).toEqual({
      cadetId: 'c-1',
      action: 'welcomeEmailSent',
    });
  });

  it('returns null when either param is missing', () => {
    expect(parseActionLink('?cadet=c-1')).toBeNull();
    expect(parseActionLink('?action=welcomeEmailSent')).toBeNull();
    expect(parseActionLink('')).toBeNull();
  });
});

describe('applyLinkAction', () => {
  it('merges the action date and lastTouched into a new object', () => {
    const cadet = { id: 'c-1', firstName: 'Alex', welcomeEmailSent: '' };
    const result = applyLinkAction(cadet, 'welcomeEmailSent', '2026-12-12');
    expect(result).toEqual({
      id: 'c-1',
      firstName: 'Alex',
      welcomeEmailSent: '2026-12-12',
      lastTouched: '2026-12-12',
    });
    // Original is untouched.
    expect(cadet.welcomeEmailSent).toBe('');
  });
});

describe('buildActionLink', () => {
  it('builds a URL carrying only the cadet id and action as query params', () => {
    const link = buildActionLink('https://example.com', '/cap-tracker/', 'c-1', 'welcomeEmailSent');
    const url = new URL(link);
    expect(url.origin + url.pathname).toBe('https://example.com/cap-tracker/');
    expect(url.searchParams.get('cadet')).toBe('c-1');
    expect(url.searchParams.get('action')).toBe('welcomeEmailSent');
  });
});
