import React from 'react';
import { BellRing, Save, Send, Loader2 } from 'lucide-react';
import { toast } from 'react-toastify';
import { useSendTestOpsAlertMutation } from '../../store/features/adminApi';
import { SectionCard, ToggleSwitch, FieldGroup } from './SettingsUI';

const DIGEST_HOURS = Array.from({ length: 24 }, (_, h) => ({
  value: h,
  label: `${String(h).padStart(2, '0')}:00 UTC`,
}));

export default function OpsAlertsSettingsCard({
  platformForm,
  setPlatformForm,
  onSave,
  saving,
  adminEmail = '',
}) {
  const [sendTestAlert, { isLoading: testing }] = useSendTestOpsAlertMutation();

  if (!platformForm) return null;

  const cfg = platformForm.opsAlerts || {};
  const patchOps = (patch) =>
    setPlatformForm((p) => ({
      ...p,
      opsAlerts: { ...(p.opsAlerts || {}), ...patch },
    }));

  const handleTest = async () => {
    try {
      const res = await sendTestAlert().unwrap();
      toast.success(
        `Test check finished (Webhook: ${res.webhookSent ? 'Sent' : 'Skipped'}, Email: ${res.emailSent ? 'Sent' : 'Skipped'}).`
      );
    } catch (err) {
      toast.error(err?.data?.message || 'Test alert failed.');
    }
  };

  return (
    <SectionCard
      icon={BellRing}
      iconTone="coral"
      title="Real-Time Ops Alerts & Daily Executive Digest"
      subtitle="Automatically notify Slack, Discord, or email when UGC moderation reports arrive, MediaConvert jobs fail, stock hits zero, plus a daily KPI digest."
    >
      <div className="space-y-4">
        <ToggleSwitch
          checked={Boolean(cfg.enabled)}
          onChange={(v) => patchOps({ enabled: v })}
          label="Enable Real-Time Ops Alerts"
          description="Sends immediate notifications when critical platform events occur."
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <FieldGroup label="Alert Email Recipient" hint="Defaults to Support Email if left empty.">
            <input
              type="email"
              value={cfg.alertEmail || ''}
              placeholder={adminEmail || 'ops@musiccollisionradio.com'}
              onChange={(e) => patchOps({ alertEmail: e.target.value })}
              className="w-full bg-[#0B0E14] border border-gray-800 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-[#FF725E]"
            />
          </FieldGroup>

          <FieldGroup label="Slack / Discord Incoming Webhook URL" hint="Supports Slack & Discord webhook endpoints.">
            <input
              type="url"
              value={cfg.webhookUrl || ''}
              placeholder="https://hooks.slack.com/services/... or https://discord.com/api/webhooks/..."
              onChange={(e) => patchOps({ webhookUrl: e.target.value })}
              className="w-full bg-[#0B0E14] border border-gray-800 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-[#FF725E]"
            />
          </FieldGroup>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <label className="flex items-center gap-2 p-3 rounded-xl bg-gray-950 border border-gray-800 cursor-pointer">
            <input
              type="checkbox"
              checked={cfg.notifyOnReport !== false}
              onChange={(e) => patchOps({ notifyOnReport: e.target.checked })}
              className="accent-[#FF725E]"
            />
            <span className="text-gray-200 font-medium">UGC Content Reports (24h SLA)</span>
          </label>
          <label className="flex items-center gap-2 p-3 rounded-xl bg-gray-950 border border-gray-800 cursor-pointer">
            <input
              type="checkbox"
              checked={cfg.notifyOnTranscodeFail !== false}
              onChange={(e) => patchOps({ notifyOnTranscodeFail: e.target.checked })}
              className="accent-[#FF725E]"
            />
            <span className="text-gray-200 font-medium">Failed Video/Audio Transcodes</span>
          </label>
          <label className="flex items-center gap-2 p-3 rounded-xl bg-gray-950 border border-gray-800 cursor-pointer">
            <input
              type="checkbox"
              checked={cfg.notifyOnOutOfStock !== false}
              onChange={(e) => patchOps({ notifyOnOutOfStock: e.target.checked })}
              className="accent-[#FF725E]"
            />
            <span className="text-gray-200 font-medium">Merch Out-of-Stock Alerts</span>
          </label>
        </div>

        <div className="pt-3 border-t border-gray-800/80 grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
          <ToggleSwitch
            checked={Boolean(cfg.dailyDigestEnabled)}
            onChange={(v) => patchOps({ dailyDigestEnabled: v })}
            label="Daily Executive KPI Digest"
            description="Sends a daily 24h rollup of new signups, streams, merch orders, subscriptions, and open reports."
          />

          <FieldGroup label="Daily Digest Send Hour (UTC)">
            <select
              value={cfg.dailyDigestHourUtc ?? 14}
              onChange={(e) => patchOps({ dailyDigestHourUtc: Number(e.target.value) })}
              className="w-full bg-[#0B0E14] border border-gray-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-[#FF725E]"
            >
              {DIGEST_HOURS.map((h) => (
                <option key={h.value} value={h.value}>
                  {h.label}
                </option>
              ))}
            </select>
          </FieldGroup>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={handleTest}
            disabled={testing}
            className="px-4 py-2 rounded-xl bg-gray-900 hover:bg-gray-800 border border-gray-700 text-xs font-semibold text-white inline-flex items-center gap-1.5"
          >
            {testing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5 text-[#FF725E]" />}
            <span>{testing ? 'Sending...' : 'Test Saved Channels'}</span>
          </button>
          <button
            type="button"
            onClick={onSave}
            disabled={saving}
            className="px-4 py-2 rounded-xl bg-[#FF725E] hover:bg-[#ff5d46] text-xs font-semibold text-white inline-flex items-center gap-1.5"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving...' : 'Save Alert Rules'}</span>
          </button>
        </div>
      </div>
    </SectionCard>
  );
}
