import { afterEach, describe, expect, it, vi } from 'vitest';
import { saveCadetsToSheets, loadSettings, DEFAULT_SETTINGS } from './storage.js';

afterEach(() => {
  vi.unstubAllGlobals();
});

function fakeLocalStorage(initial = {}) {
  const store = new Map(Object.entries(initial));
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: (key) => store.delete(key),
  };
}

describe('saveCadetsToSheets', () => {
  it('enriches each posted cadet with nextAction, temperature, and confirmLink', async () => {
    let postedBody = null;
    vi.stubGlobal('window', { location: { origin: 'https://example.com' } });
    vi.stubGlobal(
      'fetch',
      vi.fn((url, options) => {
        postedBody = JSON.parse(options.body);
        return Promise.resolve({ ok: true, json: async () => ({ ok: true, rows: 1 }) });
      })
    );

    const cadets = [{ id: 'c-1', firstName: 'Jamie', lastName: 'Rivera', firstContactDate: '2026-12-01' }];
    const settings = { sheetsUrl: 'https://example.com/exec', sheetsToken: 'tok' };

    const result = await saveCadetsToSheets(cadets, settings);

    expect(result.ok).toBe(true);
    expect(postedBody.data).toHaveLength(1);
    expect(postedBody.data[0].nextAction).toBe('Send Welcome Email');
    expect(typeof postedBody.data[0].temperature).toBe('string');
    expect(postedBody.data[0].temperature.length).toBeGreaterThan(0);
    const confirmUrl = new URL(postedBody.data[0].confirmLink);
    expect(confirmUrl.searchParams.get('cadet')).toBe('c-1');
    expect(confirmUrl.searchParams.get('action')).toBe('welcomeEmailSent');
  });

  it('leaves confirmLink empty when no action is due', async () => {
    let postedBody = null;
    vi.stubGlobal('window', { location: { origin: 'https://example.com' } });
    vi.stubGlobal(
      'fetch',
      vi.fn((url, options) => {
        postedBody = JSON.parse(options.body);
        return Promise.resolve({ ok: true, json: async () => ({ ok: true, rows: 1 }) });
      })
    );

    const cadets = [{ id: 'c-2', firstName: 'No', lastName: 'Action', status: 'Active' }];
    const settings = { sheetsUrl: 'https://example.com/exec', sheetsToken: 'tok' };

    await saveCadetsToSheets(cadets, settings);

    expect(postedBody.data[0].confirmLink).toBe('');
  });

  it('skips the sync (regression) when no sheetsUrl is configured', async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);

    const result = await saveCadetsToSheets([{ id: 'c-1' }], { sheetsUrl: '' });

    expect(result).toEqual({ skipped: true });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  // Migration safety (FR1.1/FR1.2): a pre-upgrade cadet, with none of the
  // fields this work adds, must keep every one of its original fields when
  // enriched for the Sheet -- the new columns are additive, never a
  // replacement, so no existing data is lost in the round trip.
  it('keeps every original field of a pre-upgrade cadet when enriching for Sheets', async () => {
    let postedBody = null;
    vi.stubGlobal(
      'fetch',
      vi.fn((url, options) => {
        postedBody = JSON.parse(options.body);
        return Promise.resolve({ ok: true, json: async () => ({ ok: true, rows: 1 }) });
      })
    );

    const preUpgradeCadet = {
      id: 'c-old-1',
      firstName: 'Riley',
      lastName: 'Chen',
      age: '13',
      grade: '8th',
      firstContactDate: '2026-11-01',
      welcomeEmailSent: '',
      parentName: 'Dana Chen',
      parentEmail: 'dana@example.com',
      parentPhone: '555-0100',
      notes: '[2026-11-01] Met at open house.',
      status: 'Active',
      lastTouched: '2026-11-01',
    };

    await saveCadetsToSheets([preUpgradeCadet], { sheetsUrl: 'https://example.com/exec', sheetsToken: 'tok' });

    const posted = postedBody.data[0];
    for (const [key, value] of Object.entries(preUpgradeCadet)) {
      expect(posted[key]).toBe(value);
    }
  });
});

describe('loadSettings (migration safety)', () => {
  // FR3.4 adds `emailMode` to DEFAULT_SETTINGS. A settings object saved by an
  // older version of the app (before this field existed) must still load
  // every field it already had, with the new field defaulted in -- never
  // dropped or overwritten.
  it('fills in emailMode without losing a pre-upgrade settings field', () => {
    const preUpgradeSettings = {
      senderSignoff: 'Capt. Lee',
      anthropicApiKey: 'sk-old-key',
      sheetsUrl: 'https://example.com/exec',
    };
    vi.stubGlobal('localStorage', fakeLocalStorage({ 'cap-settings-v1': JSON.stringify(preUpgradeSettings) }));

    const loaded = loadSettings();

    expect(loaded.senderSignoff).toBe('Capt. Lee');
    expect(loaded.anthropicApiKey).toBe('sk-old-key');
    expect(loaded.sheetsUrl).toBe('https://example.com/exec');
    expect(loaded.emailMode).toBe(DEFAULT_SETTINGS.emailMode);
  });
});
