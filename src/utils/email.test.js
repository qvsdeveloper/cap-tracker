import { describe, expect, it } from 'vitest';
import { buildDuetHandoffPrompt, buildUniformEmailPrompt } from './email.js';

describe('buildDuetHandoffPrompt', () => {
  it('includes the cadet name, the correct email type, and the link verbatim', () => {
    const cadet = { firstName: 'Jamie', lastName: 'Rivera', parentEmail: 'parent@example.com' };
    const link = 'https://example.com/cap-tracker/?cadet=c-1&action=welcomeEmailSent';
    const settings = {};
    const prompt = buildDuetHandoffPrompt(cadet, 'welcomeEmailSent', link, settings);

    expect(prompt).toContain('Jamie Rivera');
    expect(prompt).toContain('Welcome Email');
    expect(prompt).toContain(link);
  });

  it('branches to the uniform-ordering instruction (no calendar/weather) for uniformEmailSent', () => {
    const cadet = { firstName: 'Jamie', lastName: 'Rivera', parentEmail: 'parent@example.com' };
    const link = 'https://example.com/cap-tracker/?cadet=c-1&action=uniformEmailSent';
    const settings = { uniformInfoUrl: 'https://drive.example.com/uniform-info' };
    const prompt = buildDuetHandoffPrompt(cadet, 'uniformEmailSent', link, settings);

    expect(prompt).toContain('Jamie Rivera');
    expect(prompt).toContain('Uniform Links Email');
    expect(prompt).toContain('https://drive.example.com/uniform-info');
    expect(prompt).toContain(link);
    expect(prompt).not.toContain('weather');
  });
});

describe('buildUniformEmailPrompt', () => {
  it('includes the cadet name and the configured uniform link', () => {
    const cadet = { firstName: 'Jamie', lastName: 'Rivera', parentName: 'Dana Rivera' };
    const settings = { uniformInfoUrl: 'https://drive.example.com/uniform-info' };
    const prompt = buildUniformEmailPrompt(cadet, settings);

    expect(prompt).toContain('Jamie Rivera');
    expect(prompt).toContain('https://drive.example.com/uniform-info');
  });
});
