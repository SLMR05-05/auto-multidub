'use client';

import { useEffect, useState } from 'react';
import { getCmsSettings, updateCmsSetting } from '@/services/cmsSettings';

const GROUPS: { title: string; keys: string[] }[] = [
  { title: 'Geofence', keys: ['debounce_seconds', 'hysteresis_factor', 'cooldown_minutes', 'gps_accuracy_threshold_m', 'gps_jump_speed_kmh', 'approach_margin_m'] },
  { title: 'Audio', keys: ['audio_queue_capacity', 'audio_queue_ttl_seconds', 'min_valid_listen_seconds'] },
  { title: 'Tracking', keys: ['location_interval_moving_seconds', 'location_interval_stationary_seconds', 'raw_location_retention_days'] },
  { title: 'Hệ thống', keys: ['playback_log_retention_months', 'default_language', 'data_version'] },
];

export default function CmsSettingsPage() {
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [savingKey, setSavingKey] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    getCmsSettings(controller.signal)
      .then((s) => { if (!controller.signal.aborted) setSettings(s); })
      .catch(() => { if (!controller.signal.aborted) setError('Không tải được cài đặt.'); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);

  async function save(key: string) {
    setSavingKey(key);
    setError('');
    try {
      const res = await updateCmsSetting(key, settings[key]);
      setSettings((prev) => ({ ...prev, [key]: res.value }));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Lưu thất bại');
    } finally {
      setSavingKey(null);
    }
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <h1 className="text-xl font-bold text-slate-900">Cài đặt hệ thống (P1–P10)</h1>
      {error && <p className="text-sm text-red-700">{error}</p>}
      {loading && <p>Đang tải…</p>}
      {GROUPS.map((group) => (
        <section key={group.title} className="rounded-2xl border bg-white p-5 space-y-3">
          <h2 className="font-bold text-slate-800">{group.title}</h2>
          {group.keys.map((key) => (
            <div key={key} className="flex flex-wrap items-center gap-2 sm:gap-3">
              <label htmlFor={`setting-${key}`} className="flex-1 min-w-0 break-words text-xs font-mono text-slate-600">{key}</label>
              <input
                id={`setting-${key}`}
                value={settings[key] ?? ''}
                disabled={key === 'data_version'}
                onChange={(e) => setSettings((prev) => ({ ...prev, [key]: e.target.value }))}
                className="w-32 sm:w-40 rounded border px-2 py-1 text-sm"
              />
              {key !== 'data_version' && (
                <button onClick={() => void save(key)} disabled={savingKey === key}
                  className="rounded border px-2 py-1 text-xs">
                  {savingKey === key ? '…' : 'Lưu'}
                </button>
              )}
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}