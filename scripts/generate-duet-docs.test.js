import { describe, expect, it } from 'vitest';
import { buildDuetDocs } from './generate-duet-docs.mjs';
import { EMAIL_ACTIONS } from '../src/utils/pipeline.js';

describe('buildDuetDocs', () => {
  it('covers all three action keys/labels and contains no PII-shaped content', () => {
    const docs = buildDuetDocs();
    const serialized = JSON.stringify(docs);

    for (const action of EMAIL_ACTIONS) {
      expect(serialized).toContain(action.key);
      expect(serialized).toContain(action.label);
    }

    // No real sender signoff, squadron name, or cadet-id-shaped string.
    expect(serialized).not.toMatch(/Capt\./);
    expect(serialized).not.toMatch(/squadron \d/i);
    expect(serialized).not.toMatch(/c-\d{6,}/);
  });
});
