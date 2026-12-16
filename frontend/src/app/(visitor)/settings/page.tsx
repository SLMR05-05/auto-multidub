'use client';

import { useEffect, useState } from 'react';
import { useLanguageStore } from '@/stores/languageStore';
import { useSettingsStore } from '@/stores/settingsStore';
import { usePlayerStore } from '@/stores/playerStore';
import { getDeviceId } from '@/stores/playerStore';
import { apiUrl } from '@/services/api';
import { useVisitorI18n } from '@/hooks/useVisitorI18n';
import {
  Settings, Globe, Shield, RefreshCw, Trash2, Check, Sliders, Gauge,
} from 'lucide-react';

export default function VisitorSettingsPage() {
  const { t } = useVisitorI18n();
  const { currentLang, setLanguage, getActiveLanguages } = useLanguageStore();
  const languages = getActiveLanguages();
  const settings = useSettingsStore();
  const setPlaybackRate = usePlayerStore((s) => s.setPlaybackRate);
  const [status, setStatus] = useState('');
  const [deviceId, setDeviceId] = useState('');

  useEffect(() => {
    setPlaybackRate(settings.ttsSpeed);
  }, [settings.ttsSpeed, setPlaybackRate]);

  useEffect(() => {
    setDeviceId(getDeviceId());
  }, []);

  async function handleResetDeviceId() {
    const oldId = deviceId;
    try {
      await fetch(apiUrl(`/api/v1/app/devices/${encodeURIComponent(oldId)}/data`), { method: 'DELETE' });
    } catch { /* ignore */ }
    localStorage.removeItem('seminar.visitor.device_id');
    window.location.reload();
  }

  async function handleDeleteData() {
    if (!confirm(t('settingsConfirmDelete'))) return;
    try {
      await fetch(apiUrl(`/api/v1/app/devices/${encodeURIComponent(deviceId)}/data`), { method: 'DELETE' });
    } catch { /* ignore */ }
    localStorage.removeItem('seminar.visitor.device_id');
    localStorage.removeItem('seminar.favorites');
    localStorage.removeItem('seminar.cooldowns');
    localStorage.removeItem('seminar.offline.downloaded');
    setStatus(t('settingsDeletedStatus'));
  }

  async function handleConsentChange(value: boolean) {
    settings.setAnalyticsConsent(value);
    try {
      await fetch(apiUrl(`/api/v1/app/devices/${encodeURIComponent(deviceId)}/consent`), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ analyticsConsent: value }),
      });
    } catch { /* ignore */ }
  }

  return (
    <div className="min-h-screen pb-28 pt-6 md:pt-10">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <header className="rise-in mb-6 max-w-2xl">
          <p className="eyebrow">
            <Settings className="h-3.5 w-3.5" aria-hidden="true" />
            {t('settingsKicker')}
          </p>
          <h1 className="mt-2 font-display text-[2rem] font-semibold leading-[1.1] tracking-tight text-slate-900 md:text-[2.6rem]">
            {t('settingsTitle')}
          </h1>
          <p className="page-lede mt-2">
            {t('settingsLede')}
          </p>
        </header>

        <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2">
          <section className="surface-card space-y-6 p-5 md:p-6" aria-labelledby="settings-language">
            <div>
              <p className="section-kicker">{t('settingsVoiceKicker')}</p>
              <h2 id="settings-language" className="mt-1 flex items-center gap-2 text-base font-bold text-slate-900">
                <Globe className="h-4 w-4 text-emerald-700" aria-hidden="true" /> {t('settingsLangTitle')}
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {languages.map((lang) => {
                const isSelected = currentLang === lang.code;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => setLanguage(lang.code)}
                    aria-pressed={isSelected}
                    className={`flex min-h-[58px] items-center justify-between gap-2 rounded-xl border p-3 text-left transition ${
                      isSelected
                        ? 'border-emerald-500 bg-emerald-50/70 text-emerald-900 ring-2 ring-emerald-500/15'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <span>
                      <span className="block text-xs font-bold">{lang.nativeName}</span>
                      <span className="block text-[12px] font-normal text-slate-500">{lang.name}</span>
                    </span>
                    {isSelected && <Check className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>

            <div className="border-t border-slate-100 pt-4">
              <div className="mb-2 flex items-center justify-between">
                <label htmlFor="tts-speed" className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                  <Gauge className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" /> {t('settingsSpeed')}
                </label>
                <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-extrabold text-emerald-800">
                  {settings.ttsSpeed.toFixed(1)}×
                </span>
              </div>
              <input
                id="tts-speed"
                type="range"
                min="0.8"
                max="1.5"
                step="0.1"
                value={settings.ttsSpeed}
                onChange={(e) => settings.setTtsSpeed(parseFloat(e.target.value))}
                className="h-2 w-full cursor-pointer accent-emerald-700"
              />
            </div>
          </section>

          <section className="surface-card space-y-4 p-5 md:p-6" aria-labelledby="settings-gps">
            <div>
              <p className="section-kicker">{t('settingsGpsKicker')}</p>
              <h2 id="settings-gps" className="mt-1 flex items-center gap-2 text-base font-bold text-slate-900">
                <Sliders className="h-4 w-4 text-emerald-700" aria-hidden="true" /> {t('settingsGpsTitle')}
              </h2>
            </div>

            <div>
              <label htmlFor="gps-mode" className="field-label">{t('settingsGpsSensitivity')}</label>
              <select
                id="gps-mode"
                value={settings.gpsMode}
                onChange={(e) => settings.setGpsMode(e.target.value as 'SAVER' | 'BALANCED' | 'ACCURATE')}
                className="field"
              >
                <option value="SAVER">{t('settingsGpsSaver')}</option>
                <option value="BALANCED">{t('settingsGpsBalanced')}</option>
                <option value="ACCURATE">{t('settingsGpsAccurate')}</option>
              </select>
            </div>

            <div>
              <label htmlFor="radius-multiplier" className="field-label">{t('settingsRadiusMultiplier')}</label>
              <select
                id="radius-multiplier"
                value={settings.radiusMultiplier}
                onChange={(e) => settings.setRadiusMultiplier(parseFloat(e.target.value))}
                className="field"
              >
                <option value={0.5}>{t('settingsMultiplier05')}</option>
                <option value={1.0}>{t('settingsMultiplier10')}</option>
                <option value={1.5}>{t('settingsMultiplier15')}</option>
              </select>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3.5">
              <div>
                <p className="text-xs font-bold text-slate-800">{t('settingsAutoPlay')}</p>
                <p className="mt-0.5 text-[12px] text-slate-500">{t('settingsAutoPlayDesc')}</p>
              </div>
              <button
                type="button"
                onClick={() => settings.setAutoPlay(!settings.autoPlay)}
                role="switch"
                aria-checked={settings.autoPlay}
                aria-label={t('settingsAutoPlayAria')}
                className={`flex h-7 w-12 shrink-0 items-center rounded-full p-0.5 transition-colors ${
                  settings.autoPlay ? 'justify-end bg-emerald-700' : 'justify-start bg-slate-300'
                }`}
              >
                <span className="h-6 w-6 rounded-full bg-white shadow-sm" />
              </button>
            </div>
          </section>

          <section className="surface-card space-y-4 p-5 md:col-span-2 md:p-6" aria-labelledby="settings-privacy">
            <div>
              <p className="section-kicker">{t('settingsPrivacyKicker')}</p>
              <h2 id="settings-privacy" className="mt-1 flex items-center gap-2 text-base font-bold text-slate-900">
                <Shield className="h-4 w-4 text-emerald-700" aria-hidden="true" /> {t('settingsPrivacyTitle')}
              </h2>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3.5">
              <div>
                <p className="text-xs font-bold text-slate-800">{t('settingsAnalytics')}</p>
                <p className="mt-0.5 text-[12px] text-slate-500">{t('settingsAnalyticsDesc')}</p>
              </div>
              <button
                type="button"
                onClick={() => void handleConsentChange(!settings.analyticsConsent)}
                role="switch"
                aria-checked={settings.analyticsConsent}
                aria-label={t('settingsAnalyticsAria')}
                className={`flex h-7 w-12 shrink-0 items-center rounded-full p-0.5 transition-colors ${
                  settings.analyticsConsent ? 'justify-end bg-emerald-700' : 'justify-start bg-slate-300'
                }`}
              >
                <span className="h-6 w-6 rounded-full bg-white shadow-sm" />
              </button>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 font-mono text-xs text-slate-600">
              <span className="mb-1 block font-sans text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">
                {t('settingsDeviceId')}
              </span>
              <span className="break-all">{deviceId}</span>
            </div>

            <div className="flex flex-col gap-2 pt-1 sm:flex-row">
              <button type="button" onClick={() => void handleResetDeviceId()} className="btn-secondary flex-1">
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> {t('settingsNewId')}
              </button>
              <button
                type="button"
                onClick={() => void handleDeleteData()}
                className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700 transition-colors hover:bg-rose-100"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> {t('settingsDeleteData')}
              </button>
            </div>
            {status && <p role="status" className="text-xs font-medium text-emerald-700">{status}</p>}
          </section>
        </div>
      </div>
    </div>
  );
}
