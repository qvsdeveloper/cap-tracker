import { describe, expect, it } from 'vitest';
import { buildDuetHandoffPrompt } from './email.js';

describe('buildDuetHandoffPrompt', () => {
  it('includes the cadet name, the correct email type, and the link verbatim', () => {
    const cadet = { firstName: 'Jamie', lastName: 'Rivera', parentEmail: 'parent@example.com' };
    const link = 'https://example.com/cap-tracker/?cadet=c-1&action=welcomeEmailSent';
    const prompt = buildDuetHandoffPrompt(cadet, 'welcomeEmailSent', link);

    expect(prompt).toContain('Jamie Rivera');
    expect(prompt).toContain('Welcome Email');
    expect(prompt).toContain(link);
  });
});
