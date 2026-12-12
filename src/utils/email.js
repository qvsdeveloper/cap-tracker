import { getMeetingCount, EMAIL_ACTIONS } from './pipeline.js';

function cadetLabel(cadet) {
  const parts = [`${cadet.firstName} ${cadet.lastName}`];
  const details = [];
  if (cadet.age) details.push(`age ${cadet.age}`);
  if (cadet.grade) details.push(`${cadet.grade} grade`);
  if (details.length) parts.push(`(${details.join(', ')})`);
  return parts.join(' ');
}

export function buildWelcomeEmailPrompt(cadet, settings) {
  const signoff = settings.senderSignoff || 'the squadron recruiting contact';
  const lines = [
    `Write a warm welcome email FROM ${signoff}`,
    'TO the parent/guardian of a prospective cadet.',
    '',
    `Cadet: ${cadetLabel(cadet)}`,
    `Parent/Guardian: ${cadet.parentName || 'Parent/Guardian'}`,
    `First Contact: ${cadet.firstContactDate || 'recently'}`,
  ];
  if (settings.squadronSchedule) {
    lines.push(`Upcoming Squadron Schedule: ${settings.squadronSchedule}`);
  }
  lines.push(
    '',
    'Write 3-4 short paragraphs covering:',
    '- Thank them for their interest in the program',
    '- Briefly convey what the program offers (leadership, service, hands-on activities)',
    '- Reference the upcoming schedule above for meeting info',
    '- Explain there is a multi-meeting process before officially joining',
    '- Warm encouragement to keep attending'
  );
  if (settings.welcomeExtra) {
    lines.push(`Additional instructions: ${settings.welcomeExtra}`);
  }
  lines.push(
    '',
    `Sign off: ${signoff}`,
    'Output ONLY the email. Start with "Subject: ..." then blank line then body.'
  );
  return lines.join('\n');
}

export function buildThirdNightEmailPrompt(cadet, settings) {
  const signoff = settings.senderSignoff || 'the squadron recruiting contact';
  const lines = [
    `Write an encouraging email FROM ${signoff}`,
    'TO the parent/guardian of a prospective cadet ready to officially join.',
    '',
    `Cadet: ${cadetLabel(cadet)}`,
    `Parent/Guardian: ${cadet.parentName || 'Parent/Guardian'}`,
    `Meetings attended: ${getMeetingCount(cadet)}`,
  ];
  if (settings.squadronSchedule) {
    lines.push(`Upcoming Squadron Schedule: ${settings.squadronSchedule}`);
  }
  lines.push(
    '',
    'Write 3-4 short paragraphs covering:',
    `- Celebrate attending ${getMeetingCount(cadet)} meetings -- almost official!`,
    '- Next meeting is Join Night',
    '- Mention any required paperwork or fees (see additional instructions below)',
    '- Genuine excitement about them joining'
  );
  if (settings.thirdNightExtra) {
    lines.push(`Additional instructions: ${settings.thirdNightExtra}`);
  }
  lines.push(
    '',
    `Sign off: ${signoff}`,
    'Output ONLY the email. Start with "Subject: ..." then blank line then body.'
  );
  return lines.join('\n');
}

// A congratulations email pointing the parent/guardian to the recruiter's
// uniform-ordering reference page, sent once a cadet joins -- implements
// FR3.1/FR3.2 (local-draft mode). Mirrors buildWelcomeEmailPrompt's/
// buildThirdNightEmailPrompt's shape and CC/extra-instructions pattern.
export function buildUniformEmailPrompt(cadet, settings) {
  const signoff = settings.senderSignoff || 'the squadron recruiting contact';
  const lines = [
    `Write a congratulations email FROM ${signoff}`,
    'TO the parent/guardian of a cadet who just officially joined the program.',
    '',
    `Cadet: ${cadetLabel(cadet)}`,
    `Parent/Guardian: ${cadet.parentName || 'Parent/Guardian'}`,
    `Uniform ordering reference: ${settings.uniformInfoUrl || '(ask the squadron for the uniform link)'}`,
    '',
    'Write 2-3 short paragraphs covering:',
    '- Congratulate them on officially joining the program',
    '- Point them to the uniform ordering reference above for how to order',
    '- Warm encouragement about what comes next'
  ];
  if (settings.uniformExtra) {
    lines.push(`Additional instructions: ${settings.uniformExtra}`);
  }
  lines.push(
    '',
    `Sign off: ${signoff}`,
    'Output ONLY the email. Start with "Subject: ..." then blank line then body.'
  );
  return lines.join('\n');
}

// A plain-text message the recruiter pastes into Claude Duet chat, naming
// the cadet, which email to send, and asking Duet to use its own connected
// calendar (for the real next activity) and a weather lookup (for a
// clothing/weather caution) -- implements FR3.1/FR3.2/FR3.4 (Duet mode).
// cap-tracker only builds this text and the link; it never calls an AI
// provider itself for Duet mode. `settings` lets the uniform branch
// reference the configured uniform-ordering URL directly.
export function buildDuetHandoffPrompt(cadet, action, link, settings) {
  const emailType = EMAIL_ACTIONS.find((a) => a.key === action)?.label || 'Email';
  const lines = [
    `Please draft and send the ${emailType} to ${cadetLabel(cadet)}'s parent/guardian`,
    `(${cadet.parentEmail || 'see cap-tracker for their email'}).`,
    '',
  ];
  if (action === 'uniformEmailSent') {
    lines.push(
      'Send a short congratulations email on officially joining the program, including this',
      `uniform ordering reference link: ${settings?.uniformInfoUrl || '(ask the squadron for the uniform link)'}`
    );
  } else {
    lines.push(
      'Use my calendar to mention the real next squadron activity, and look up the',
      'weather for that activity to include a clothing/weather caution if it is',
      'outdoors or cold.'
    );
  }
  lines.push(
    '',
    `Once you've sent the email, open this link to mark it done in cap-tracker:`,
    link
  );
  return lines.join('\n');
}

export async function generateEmail(prompt, settings) {
  if (settings?.aiProvider === 'openai') {
    return generateEmailOpenAI(prompt, settings);
  }
  return generateEmailAnthropic(prompt, settings?.anthropicApiKey);
}

async function generateEmailAnthropic(prompt, apiKey) {
  if (!apiKey) {
    throw new Error('No Anthropic API key set. Add one in Settings.');
  }
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-6',
      max_tokens: 1000,
      messages: [{ role: 'user', content: prompt }],
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Anthropic API error (${res.status}): ${text}`);
  }
  const data = await res.json();
  const text = data.content?.map((block) => block.text).join('') || '';
  return text.trim();
}

async function generateEmailOpenAI(prompt, settings) {
  const { openaiBaseUrl, openaiApiKey, openaiModel } = settings || {};
  if (!openaiBaseUrl || !openaiModel) {
    throw new Error('OpenAI-compatible endpoint is missing a Base URL or Model. Add them in Settings.');
  }
  const res = await fetch(`${openaiBaseUrl.replace(/\/+$/, '')}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(openaiApiKey ? { Authorization: `Bearer ${openaiApiKey}` } : {}),
    },
    body: JSON.stringify({
      model: openaiModel,
      messages: [{ role: 'user', content: prompt }],
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`OpenAI-compatible API error (${res.status}): ${text}`);
  }
  const data = await res.json();
  const text = data.choices?.[0]?.message?.content || '';
  return text.trim();
}

export function parseGeneratedEmail(raw) {
  const match = raw.match(/^Subject:\s*(.*)\n\n([\s\S]*)$/);
  if (match) {
    return { subject: match[1].trim(), body: match[2].trim() };
  }
  return { subject: '', body: raw.trim() };
}

const EXTRACT_FIELDS = ['firstName', 'lastName', 'age', 'grade', 'parentName', 'parentEmail', 'parentPhone', 'notes'];

export function buildExtractCadetPrompt(emailText) {
  return [
    'Extract prospective-cadet information from the email below for a youth squadron program.',
    'Return ONLY a JSON object (no markdown, no commentary) with exactly this shape,',
    'using "" for any field you cannot find -- never invent information that is not in the email:',
    '{',
    '  "firstName": "",',
    '  "lastName": "",',
    '  "age": "",',
    '  "grade": "",',
    '  "parentName": "",',
    '  "parentEmail": "",',
    '  "parentPhone": "",',
    '  "notes": ""',
    '}',
    '"notes" should be a brief 1-2 sentence summary of anything relevant (interests, availability,',
    'questions asked) that does not fit the other fields. Leave it "" if there is nothing extra.',
    '',
    'Email:',
    '"""',
    emailText.trim(),
    '"""',
  ].join('\n');
}

export function parseExtractedCadet(raw) {
  const match = raw.match(/\{[\s\S]*\}/);
  if (!match) throw new Error('AI response did not contain the expected JSON.');
  const data = JSON.parse(match[0]);
  const result = {};
  for (const key of EXTRACT_FIELDS) {
    if (typeof data[key] === 'string' && data[key].trim()) result[key] = data[key].trim();
  }
  return result;
}
