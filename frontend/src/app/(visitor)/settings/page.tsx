'use client';

import { useVisitorTranslation } from '@/hooks/useVisitorTranslation';
import { useEffect, useState } from 'react';
import { useLanguageStore } from '@/stores/languageStore';
import { useSettingsStore } from '@/stores/settingsStore';
import { usePlayerStore } from '@/stores/playerStore';
import { getDeviceId } from '@/stores/playerStore';
import { apiUrl } from '@/services/api';
import {
  Settings, Globe, Shield, RefreshCw, Trash2, Check, Sliders, Gauge,
} from 'lucide-react';

export default function VisitorSettingsPage() {
  const t = useVisitorTranslation();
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
    if (!confirm(t("Xóa toàn bộ dữ liệu ẩn danh?"))) return;
    try {
      await fetch(apiUrl(`/api/v1/app/devices/${encodeURIComponent(deviceId)}/data`), { method: 'DELETE' });
    } catch { /* ignore */ }
    localStorage.removeItem('seminar.visitor.device_id');
    localStorage.removeItem('seminar.favorites');
    localStorage.removeItem('seminar.cooldowns');
    localStorage.removeItem('seminar.offline.downloaded');
    setStatus(t("Đã xóa toàn bộ dữ liệu ẩn danh khỏi thiết bị."));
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
            {t("Cá nhân hóa trải nghiệm")}
          </p>
          <h1 className="mt-2 font-display text-[2rem] font-semibold leading-[1.1] tracking-tight text-slate-900 md:text-[2.6rem]">
            {t("Cài đặt trải nghiệm")}
          </h1>
          <p className="page-lede mt-2">
            {t("Điều chỉnh ngôn ngữ, tốc độ đọc và độ nhạy GPS. Mọi cài đặt chỉ lưu trên thiết bị này.")}
          </p>
        </header>

        <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2">
          <section className="surface-card space-y-6 p-5 md:p-6" aria-labelledby="settings-language">
            <div>
              <p className="section-kicker">{t("Giọng đọc")}</p>
              <h2 id="settings-language" className="mt-1 flex items-center gap-2 text-base font-bold text-slate-900">
                <Globe className="h-4 w-4 text-emerald-700" aria-hidden="true" /> {t("Ngôn ngữ & tốc độ")}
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
                  <Gauge className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" /> {t("Tốc độ đọc")}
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
              <p className="section-kicker">{t("Định vị")}</p>
              <h2 id="settings-gps" className="mt-1 flex items-center gap-2 text-base font-bold text-slate-900">
                <Sliders className="h-4 w-4 text-emerald-700" aria-hidden="true" /> {t("GPS & vùng kích hoạt")}
              </h2>
            </div>

            <div>
              <label htmlFor="gps-mode" className="field-label">{t("Độ nhạy GPS")}</label>
              <select
                id="gps-mode"
                value={settings.gpsMode}
                onChange={(e) => settings.setGpsMode(e.target.value as 'SAVER' | 'BALANCED' | 'ACCURATE')}
                className="field"
              >
                <option value="SAVER">{t("Tiết kiệm pin (15 giây, 80m)")}</option>
                <option value="BALANCED">{t("Cân bằng (5 giây, 50m)")}</option>
                <option value="ACCURATE">{t("Chính xác cao (2 giây, 30m)")}</option>
              </select>
            </div>

            <div>
              <label htmlFor="radius-multiplier" className="field-label">{t("Hệ số bán kính")}</label>
              <select
                id="radius-multiplier"
                value={settings.radiusMultiplier}
                onChange={(e) => settings.setRadiusMultiplier(parseFloat(e.target.value))}
                className="field"
              >
                <option value={0.5}>{t("×0.5 — kích hoạt sát điểm")}</option>
                <option value={1.0}>{t("×1.0 — mặc định")}</option>
                <option value={1.5}>{t("×1.5 — kích hoạt sớm")}</option>
              </select>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3.5">
              <div>
                <p className="text-xs font-bold text-slate-800">{t("Tự động phát")}</p>
                <p className="mt-0.5 text-[12px] text-slate-500">{t("Phát thuyết minh khi bước vào bán kính")}</p>
              </div>
              <button
                type="button"
                onClick={() => settings.setAutoPlay(!settings.autoPlay)}
                role="switch"
                aria-checked={settings.autoPlay}
                aria-label={t("Tự động phát khi đến gần")}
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
              <p className="section-kicker">{t("Riêng tư")}</p>
              <h2 id="settings-privacy" className="mt-1 flex items-center gap-2 text-base font-bold text-slate-900">
                <Shield className="h-4 w-4 text-emerald-700" aria-hidden="true" /> {t("Quyền riêng tư & mã ẩn danh")}
              </h2>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3.5">
              <div>
                <p className="text-xs font-bold text-slate-800">{t("Gửi vị trí ẩn danh")}</p>
                <p className="mt-0.5 text-[12px] text-slate-500">{t("Giúp cải thiện chất lượng điểm thuyết minh")}</p>
              </div>
              <button
                type="button"
                onClick={() => void handleConsentChange(!settings.analyticsConsent)}
                role="switch"
                aria-checked={settings.analyticsConsent}
                aria-label={t("Gửi vị trí ẩn danh")}
                className={`flex h-7 w-12 shrink-0 items-center rounded-full p-0.5 transition-colors ${
                  settings.analyticsConsent ? 'justify-end bg-emerald-700' : 'justify-start bg-slate-300'
                }`}
              >
                <span className="h-6 w-6 rounded-full bg-white shadow-sm" />
              </button>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 font-mono text-xs text-slate-600">
              <span className="mb-1 block font-sans text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">
                {t("Mã thiết bị ẩn danh")}
              </span>
              <span className="break-all">{deviceId}</span>
            </div>

            <div className="flex flex-col gap-2 pt-1 sm:flex-row">
              <button type="button" onClick={() => void handleResetDeviceId()} className="btn-secondary flex-1">
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> {t("Đổi mã mới")}
              </button>
              <button
                type="button"
                onClick={() => void handleDeleteData()}
                className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700 transition-colors hover:bg-rose-100"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> {t("Xóa dữ liệu của tôi")}
              </button>
            </div>
            {status && <p role="status" className="text-xs font-medium text-emerald-700">{status}</p>}
          </section>
        </div>
      </div>
    </div>
  );
}
