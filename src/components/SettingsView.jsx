import { useRef, useState } from 'react';
import { COLORS } from '../styles/colors.js';
import {
  fetchFromSheets,
  exportDataToClipboard,
  parseImportPayload,
  downloadSettingsFile,
  parseSettingsPayload,
} from '../utils/storage.js';
import ConfirmModal from './ConfirmModal.jsx';
import sheetsScriptSource from '../../scripts/google-sheets-sync.gs?raw';
import { version as appVersion } from '../../package.json';

export default function SettingsView({ settings, cadets, onSave, onClose, onImport }) {
  const [draft, setDraft] = useState({ ...settings });
  const [testStatus, setTestStatus] = useState(null);
  const [exportStatus, setExportStatus] = useState(null);
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState(null);
  const [confirmImport, setConfirmImport] = useState(false);
  const [sheetsHelpOpen, setSheetsHelpOpen] = useState(false);
  const [scriptCopyStatus, setScriptCopyStatus] = useState(null);
  const [duetDocsCopyStatus, setDuetDocsCopyStatus] = useState(null);
  const [settingsBackupStatus, setSettingsBackupStatus] = useState(null);
  const [settingsRestoreStatus, setSettingsRestoreStatus] = useState(null);
  const restoreFileInputRef = useRef(null);

  function set(field, value) {
    setDraft((prev) => ({ ...prev, [field]: value }));
  }

  function handleSave() {
    onSave(draft);
    onClose();
  }

  async function handleTestConnection() {
    setTestStatus({ loading: true });
    try {
      const data = await fetchFromSheets(draft.sheetsUrl, draft.sheetsToken);
      setTestStatus({ ok: true, message: `Connected. Found ${data.length} record${data.length === 1 ? '' : 's'}.` });
    } catch (err) {
      setTestStatus({ ok: false, message: err.message });
    }
  }

  async function handleCopyScript() {
    try {
      await navigator.clipboard.writeText(sheetsScriptSource);
      setScriptCopyStatus('Copied! Paste it into the Apps Script editor.');
    } catch (err) {
      setScriptCopyStatus(`Copy failed: ${err.message}`);
    }
  }

  async function handleCopyDuetDocsLink() {
    const url = `${window.location.origin}${import.meta.env.BASE_URL}duet-docs.json`;
    try {
      await navigator.clipboard.writeText(url);
      setDuetDocsCopyStatus('Copied! Paste it into Claude Duet’s persistent/custom instructions.');
    } catch (err) {
      setDuetDocsCopyStatus(`Copy failed: ${err.message}`);
    }
  }

  function handleBackupSettings() {
    try {
      downloadSettingsFile(draft);
      setSettingsBackupStatus('Downloaded!');
    } catch (err) {
      setSettingsBackupStatus(`Download failed: ${err.message}`);
    }
  }

  function handleRestoreSettingsFile(e) {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const restored = parseSettingsPayload(reader.result);
        setDraft((prev) => ({ ...prev, ...restored }));
        setSettingsRestoreStatus('Restored — review below, then tap Save to apply.');
      } catch (err) {
        setSettingsRestoreStatus(`Restore failed: ${err.message}`);
      }
    };
    reader.onerror = () => setSettingsRestoreStatus('Restore failed: could not read file.');
    reader.readAsText(file);
  }

  async function handleExport() {
    try {
      await exportDataToClipboard(cadets, draft);
      setExportStatus('Copied to clipboard!');
    } catch (err) {
      setExportStatus(`Copy failed: ${err.message}`);
    }
  }

  function handleImport() {
    try {
      const { cadets: importedCadets, settings: importedSettings } = parseImportPayload(importText);
      setImportError(null);
      onImport(importedCadets, importedSettings);
      setConfirmImport(false);
      setImportText('');
    } catch (err) {
      setImportError(err.message);
      setConfirmImport(false);
    }
  }

  return (
    <div style={{ paddingBottom: 60 }}>
      <div
        style={{
          background: COLORS.capBlue,
          color: '#fff',
          padding: 'calc(16px + var(--safe-area-top)) 16px 14px',
          position: 'sticky',
          top: 0,
          zIndex: 10,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#fff', fontSize: 15, fontWeight: 600 }}>
          Close
        </button>
        <div style={{ fontSize: 16, fontWeight: 700 }}>Settings</div>
        <button onClick={handleSave} style={{ background: 'none', border: 'none', color: COLORS.capGold, fontSize: 15, fontWeight: 700 }}>
          Save
        </button>
      </div>

      <div style={{ padding: 16 }}>
        <div style={{ textAlign: 'center', fontSize: 12, color: COLORS.textMuted, marginTop: -4, marginBottom: 16 }}>
          v{appVersion}
        </div>

        <Section title="✍️ Sender Sign-off">
          <TextArea
            value={draft.senderSignoff}
            onChange={(v) => set('senderSignoff', v)}
            placeholder="Who AI-generated emails are from, e.g. your name, role, and squadron — used to open and sign every email"
            rows={2}
          />
        </Section>

        <Section title="📅 Squadron Schedule">
          <TextArea
            value={draft.squadronSchedule}
            onChange={(v) => set('squadronSchedule', v)}
            placeholder="Upcoming meeting schedule, injected into AI-generated emails as context"
            rows={4}
          />
        </Section>

        <Section title="✉️ Welcome Email">
          <Input label="CC addresses" value={draft.welcomeCc} onChange={(v) => set('welcomeCc', v)} />
          <TextArea
            label="Extra instructions for AI"
            value={draft.welcomeExtra}
            onChange={(v) => set('welcomeExtra', v)}
            rows={3}
          />
        </Section>

        <Section title="📨 3rd Night Email">
          <Input label="CC addresses" value={draft.thirdNightCc} onChange={(v) => set('thirdNightCc', v)} />
          <TextArea
            label="Extra instructions for AI"
            value={draft.thirdNightExtra}
            onChange={(v) => set('thirdNightExtra', v)}
            rows={3}
          />
        </Section>

        <Section title="🎖️ Uniform Links Email">
          <Input
            label="Uniform ordering info URL (your Google Drive/Vanguard reference page)"
            value={draft.uniformInfoUrl}
            onChange={(v) => set('uniformInfoUrl', v)}
            mono
          />
          <Input label="CC addresses" value={draft.uniformCc} onChange={(v) => set('uniformCc', v)} />
          <TextArea
            label="Extra instructions for AI"
            value={draft.uniformExtra}
            onChange={(v) => set('uniformExtra', v)}
            rows={3}
          />
        </Section>

        <Section title="🤝 Claude Duet">
          <EmailModeToggle value={draft.emailMode || 'local'} onChange={(v) => set('emailMode', v)} />
          <div style={{ fontSize: 13, color: COLORS.textMuted, lineHeight: 1.4, marginBottom: 12 }}>
            {(draft.emailMode || 'local') === 'duet'
              ? 'Email Generation shows a hand-off prompt to paste into Claude Duet chat, which drafts and sends the email using your calendar and the weather.'
              : 'Email Generation drafts the email directly in cap-tracker using the AI Provider below.'}
          </div>
          <button onClick={handleCopyDuetDocsLink} style={secondaryButtonStyle}>
            📋 Copy Duet docs link
          </button>
          {duetDocsCopyStatus && (
            <div style={{ marginTop: 8, fontSize: 13, color: COLORS.textMuted }}>{duetDocsCopyStatus}</div>
          )}
        </Section>

        <Section title="🤖 AI Provider">
          <ProviderToggle value={draft.aiProvider || 'anthropic'} onChange={(v) => set('aiProvider', v)} />
          {(draft.aiProvider || 'anthropic') === 'anthropic' ? (
            <Input
              label="Anthropic API Key (used to generate emails, stored on this device only)"
              value={draft.anthropicApiKey}
              onChange={(v) => set('anthropicApiKey', v)}
              type="password"
              mono
            />
          ) : (
            <>
              <Input
                label="Base URL (e.g. https://api.openai.com/v1, or a local server URL)"
                value={draft.openaiBaseUrl}
                onChange={(v) => set('openaiBaseUrl', v)}
                mono
              />
              <Input
                label="API Key (stored on this device only; leave blank if not required)"
                value={draft.openaiApiKey}
                onChange={(v) => set('openaiApiKey', v)}
                type="password"
                mono
              />
              <Input label="Model" value={draft.openaiModel} onChange={(v) => set('openaiModel', v)} mono />
            </>
          )}
        </Section>

        <Section title="☁️ Google Sheets Sync">
          <button
            onClick={() => setSheetsHelpOpen((v) => !v)}
            style={{ ...secondaryButtonStyle, marginBottom: 12 }}
          >
            {sheetsHelpOpen ? '▲ Hide setup instructions' : 'ℹ️ How do I set this up?'}
          </button>
          {sheetsHelpOpen && (
            <>
              <ol style={{ fontSize: 13, color: COLORS.textMuted, margin: '0 0 10px', paddingLeft: 18, lineHeight: 1.6 }}>
                <li>Create a Google Sheet (any name — a "Cadets" tab is added automatically).</li>
                <li>In the Sheet: Extensions → Apps Script.</li>
                <li>Delete the placeholder code, then use the button below to copy the setup script and paste it in.</li>
                <li>Run the <code>setup</code> function once (Run menu → select "setup" → Run) and approve the permissions prompt.</li>
                <li>Check View → Logs for the generated API token and copy it.</li>
                <li>
                  Deploy → New deployment → type "Web app". Set Execute as: <b>Me</b>, Who has access: <b>Anyone</b>. Deploy
                  and copy the Web app URL.
                </li>
                <li>Paste the URL and token into the fields below, then tap "Test Connection".</li>
              </ol>
              <button onClick={handleCopyScript} style={{ ...secondaryButtonStyle, marginBottom: 4 }}>
                📋 Copy setup script to clipboard
              </button>
              {scriptCopyStatus && (
                <div style={{ marginTop: 8, marginBottom: 12, fontSize: 13, color: COLORS.textMuted }}>{scriptCopyStatus}</div>
              )}
            </>
          )}
          <Input label="Apps Script Web App URL" value={draft.sheetsUrl} onChange={(v) => set('sheetsUrl', v)} mono />
          <Input label="API Token" value={draft.sheetsToken} onChange={(v) => set('sheetsToken', v)} type="password" mono />
          <button onClick={handleTestConnection} style={secondaryButtonStyle}>
            🔌 Test Connection
          </button>
          {testStatus && (
            <div
              style={{
                marginTop: 10,
                fontSize: 13,
                color: testStatus.loading ? COLORS.textMuted : testStatus.ok ? '#16a34a' : COLORS.danger,
              }}
            >
              {testStatus.loading ? 'Testing…' : testStatus.message}
            </div>
          )}
        </Section>

        <Section title="⚙️ Settings Backup">
          <button onClick={handleBackupSettings} style={secondaryButtonStyle}>
            💾 Backup Settings to JSON File
          </button>
          {settingsBackupStatus && (
            <div style={{ marginTop: 8, fontSize: 13, color: COLORS.textMuted }}>{settingsBackupStatus}</div>
          )}

          <div style={{ marginTop: 16 }}>
            <input
              ref={restoreFileInputRef}
              type="file"
              accept="application/json"
              onChange={handleRestoreSettingsFile}
              style={{ display: 'none' }}
            />
            <button onClick={() => restoreFileInputRef.current?.click()} style={secondaryButtonStyle}>
              📥 Restore Settings from JSON File
            </button>
            {settingsRestoreStatus && (
              <div
                style={{
                  marginTop: 8,
                  fontSize: 13,
                  color: settingsRestoreStatus.startsWith('Restore failed') ? COLORS.danger : COLORS.textMuted,
                }}
              >
                {settingsRestoreStatus}
              </div>
            )}
          </div>
        </Section>

        <Section title="🛡️ Data Backup & Restore">
          <button onClick={handleExport} style={secondaryButtonStyle}>
            📤 Export All Data to Clipboard
          </button>
          {exportStatus && <div style={{ marginTop: 8, fontSize: 13, color: COLORS.textMuted }}>{exportStatus}</div>}

          <div style={{ marginTop: 16 }}>
            <TextArea
              label="Paste exported JSON here to restore"
              value={importText}
              onChange={setImportText}
              rows={4}
            />
            {importError && <div style={{ marginBottom: 8, fontSize: 13, color: COLORS.danger }}>{importError}</div>}
            <button
              onClick={() => setConfirmImport(true)}
              disabled={!importText.trim()}
              style={{ ...secondaryButtonStyle, opacity: importText.trim() ? 1 : 0.5 }}
            >
              📥 Import & Replace All Data
            </button>
          </div>
        </Section>
      </div>

      <ConfirmModal
        open={confirmImport}
        title="Replace all data?"
        subtitle="This overwrites every cadet record currently in the app with the pasted data. This cannot be undone."
        confirmLabel="Replace All Data"
        tone="danger"
        onConfirm={handleImport}
        onCancel={() => setConfirmImport(false)}
      />
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div style={{ marginBottom: 20 }}>
      <div style={{ fontSize: 14, fontWeight: 700, color: COLORS.text, marginBottom: 8 }}>{title}</div>
      <div style={{ background: COLORS.card, borderRadius: 14, padding: 14, boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}>
        {children}
      </div>
    </div>
  );
}

const PROVIDER_OPTIONS = [
  { key: 'anthropic', label: 'Claude (default)' },
  { key: 'openai', label: 'Custom (OpenAI-compatible)' },
];

function ProviderToggle({ value, onChange }) {
  return <SegmentedToggle options={PROVIDER_OPTIONS} value={value} onChange={onChange} />;
}

const EMAIL_MODE_OPTIONS = [
  { key: 'local', label: 'Draft locally (default)' },
  { key: 'duet', label: 'Use Claude Duet' },
];

function EmailModeToggle({ value, onChange }) {
  return <SegmentedToggle options={EMAIL_MODE_OPTIONS} value={value} onChange={onChange} />;
}

function SegmentedToggle({ options, value, onChange }) {
  return (
    <div
      style={{
        display: 'flex',
        borderRadius: 10,
        border: `1px solid ${COLORS.border}`,
        overflow: 'hidden',
        marginBottom: 12,
      }}
    >
      {options.map((opt) => {
        const active = value === opt.key;
        return (
          <button
            key={opt.key}
            onClick={() => onChange(opt.key)}
            style={{
              flex: 1,
              padding: '10px 6px',
              background: active ? COLORS.capBlue : '#fff',
              border: 'none',
              color: active ? '#fff' : COLORS.textMuted,
              fontSize: 13,
              fontWeight: active ? 700 : 500,
            }}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

function Input({ label, value, onChange, type = 'text', mono }) {
  return (
    <div style={{ marginBottom: 12 }}>
      {label && (
        <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: COLORS.textMuted, marginBottom: 6 }}>
          {label}
        </label>
      )}
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        style={{
          width: '100%',
          boxSizing: 'border-box',
          fontSize: 16,
          padding: '12px 14px',
          borderRadius: 10,
          border: `1px solid ${COLORS.border}`,
          fontFamily: mono ? 'ui-monospace, SFMono-Regular, Menlo, monospace' : 'inherit',
        }}
      />
    </div>
  );
}

function TextArea({ label, value, onChange, rows = 3, placeholder }) {
  return (
    <div style={{ marginBottom: 12 }}>
      {label && (
        <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: COLORS.textMuted, marginBottom: 6 }}>
          {label}
        </label>
      )}
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={rows}
        placeholder={placeholder}
        style={{
          width: '100%',
          boxSizing: 'border-box',
          fontSize: 16,
          padding: '12px 14px',
          borderRadius: 10,
          border: `1px solid ${COLORS.border}`,
          fontFamily: 'inherit',
        }}
      />
    </div>
  );
}

const secondaryButtonStyle = {
  width: '100%',
  padding: '14px 0',
  borderRadius: 12,
  border: `1px solid ${COLORS.border}`,
  background: '#fff',
  color: COLORS.capBlue,
  fontSize: 15,
  fontWeight: 700,
};
