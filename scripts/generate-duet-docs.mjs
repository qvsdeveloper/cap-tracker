// Generates the static, public Duet docs page (FR1.1/FR1.4) -- explains how
// Claude Duet should read and act on cap-tracker's Sheet data, without ever
// needing a fresh prompt for context. Content is derived from pipeline.js's
// PIPELINE_STEPS and EMAIL_ACTIONS (imported, not hand-copied) so the page
// can never drift from the app's actual data model (NFR3).
//
// Exports a pure buildDuetDocs() so this is directly unit-testable without
// touching the filesystem (see generate-duet-docs.test.js). The CLI guard
// below writes the result to public/duet-docs.json when run directly, which
// `vite build` then copies into dist/ unchanged.

import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { EMAIL_ACTIONS } from '../src/utils/pipeline.js';

export function buildDuetDocs() {
  return {
    about:
      'Reference material for Claude Duet to read cap-tracker\'s Google Sheet export and act on ' +
      'prospective-cadet pipeline state without needing a fresh prompt each time. This page is ' +
      'public and build-generated -- it contains no personal data, no sender signoff, no squadron ' +
      'name, and no real cadet data or links.',
    nextAction: {
      description:
        'Each Sheet row has a computed, non-persisted nextAction column describing the one action ' +
        'currently due for that cadet. An empty or missing nextAction means nothing is due right now ' +
        '-- do not act on that row.',
      values: [
        ...EMAIL_ACTIONS.map((a) => ({ label: a.label, meaning: `The ${a.label} is due for this cadet.` })),
        { label: 'Ready to Join!', meaning: 'The cadet has completed Meeting 3; no email action is due here.' },
      ],
    },
    temperature: {
      description: 'Each row also has a computed temperature column summarizing contact recency.',
      values: [
        { label: 'Hot', meaning: 'First contact was recent (within ~3 weeks).' },
        { label: 'Warm', meaning: 'First contact was 3-6 weeks ago.' },
        { label: 'Cooling', meaning: 'First contact was 6 weeks to ~3 months ago.' },
        { label: 'Cold', meaning: 'First contact was more than ~3 months ago.' },
        { label: 'No Contact', meaning: 'No first-contact date is recorded yet.' },
      ],
    },
    confirmLink: {
      description:
        'Each row also has a computed confirmLink column: a complete, ready-to-open URL for that ' +
        'row\'s current nextAction (empty when nothing is due). Use it exactly as given -- never ' +
        'construct or guess a confirm link yourself. Opening it in cap-tracker (or the recruiter ' +
        'opening it later) is what marks the action done; Duet never has a separate direct-write path.',
    },
    deepLinkUrlPattern: {
      description: 'For documentation purposes only -- the general shape of a confirm link. Never a real cadet id.',
      pattern: '<app-origin>/?cadet=<id>&action=<key>',
    },
    emailActionTypes: EMAIL_ACTIONS.map((a) => ({
      key: a.key,
      label: a.label,
      instructions:
        a.key === 'uniformEmailSent'
          ? 'Just send the parent the uniform-ordering link already present in the Sheet row\'s context -- no calendar or weather lookup needed.'
          : 'Use your own connected calendar to mention the real next squadron activity, and look up the weather for that activity to include a clothing/weather caution if it is outdoors or cold.',
    })),
  };
}

if (process.argv[1] && import.meta.url === `file://${process.argv[1]}`) {
  const outPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../public/duet-docs.json');
  writeFileSync(outPath, JSON.stringify(buildDuetDocs(), null, 2));
  console.log(`Wrote ${outPath}`);
}
