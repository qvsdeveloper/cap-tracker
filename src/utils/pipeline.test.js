import { describe, expect, it } from 'vitest';
import { getActionInfo, getActionBadge, getActionKey } from './pipeline.js';

describe('getActionInfo / getActionBadge / getActionKey', () => {
  it('welcome email due: firstContactDate set, welcomeEmailSent not', () => {
    const cadet = { status: 'Active', firstContactDate: '2026-12-01', welcomeEmailSent: '' };
    expect(getActionInfo(cadet)).toEqual({ key: 'welcomeEmailSent', label: 'Send Welcome Email' });
    expect(getActionBadge(cadet)).toBe('Send Welcome Email');
    expect(getActionKey(cadet)).toBe('welcomeEmailSent');
  });

  it('3rd night email due: 2+ meetings, thirdNightEmailSent not sent', () => {
    const cadet = {
      status: 'Active',
      meeting1Date: '2026-11-01',
      meeting2Date: '2026-11-08',
      thirdNightEmailSent: '',
    };
    expect(getActionInfo(cadet)).toEqual({ key: 'thirdNightEmailSent', label: 'Send 3rd Night Email' });
    expect(getActionBadge(cadet)).toBe('Send 3rd Night Email');
    expect(getActionKey(cadet)).toBe('thirdNightEmailSent');
  });

  it('uniform email due: cadet Joined, uniformEmailSent not yet sent', () => {
    const cadet = { status: 'Joined', uniformEmailSent: '' };
    expect(getActionInfo(cadet)).toEqual({ key: 'uniformEmailSent', label: 'Send Uniform Links Email' });
    expect(getActionBadge(cadet)).toBe('Send Uniform Links Email');
    expect(getActionKey(cadet)).toBe('uniformEmailSent');
  });

  it('nothing due: no pending action returns null/empty consistently', () => {
    const cadet = { status: 'Active' };
    expect(getActionInfo(cadet)).toBeNull();
    expect(getActionBadge(cadet)).toBeNull();
    expect(getActionKey(cadet)).toBeNull();
  });
});
