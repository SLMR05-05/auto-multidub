'use client';

import { useEffect, useState } from 'react';
import { useLanguageStore } from '@/stores/languageStore';
import { useSettingsStore } from '@/stores/settingsStore';
import { usePlayerStore } from '@/stores/playerStore';
import { getDeviceId } from '@/stores/playerStore';
import { apiUrl } from '@/services/api';
import {
  Settings, Globe, Gauge, Shield, RefreshCw, Trash2, Check, Sliders,
} from 'lucide-react';

export default function VisitorSettingsPage() {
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
    if (!confirm('Xóa toàn bộ dữ liệu ẩn danh?')) return;
    try {
      await fetch(apiUrl(`/api/v1/app/devices/${encodeURIComponent(deviceId)}/data`), { method: 'DELETE' });
    } catch { /* ignore */ }
    localStorage.removeItem('seminar.visitor.device_id');
    localStorage.removeItem('seminar.favorites');
    localStorage.removeItem('seminar.cooldowns');
    localStorage.removeItem('seminar.offline.downloaded');
    setStatus('Đã xóa toàn bộ dữ liệu ẩn danh khỏi thiết bị!');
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
    <div className="min-h-screen bg-slate-50/60 pb-28 pt-4 md:pt-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h1 className="text-xl md:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2.5">
            <Settings className="w-6 h-6 text-emerald-600" /> Cài đặt trải nghiệm
          </h1>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
          {/* Language & TTS */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-6">
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <Globe className="w-4 h-4 text-emerald-600" /> Ngôn ngữ & Tốc độ TTS
            </h2>
            <div className="grid grid-cols-2 gap-2.5">
              {languages.map((lang) => {
                const isSelected = currentLang === lang.code;
                return (
                  <button key={lang.code} onClick={() => setLanguage(lang.code)} aria-pressed={isSelected}
                    className={`flex items-center justify-between p-3 rounded-2xl border text-left transition-all ${isSelected ? 'border-emerald-500 bg-emerald-50/70 text-emerald-900 font-bold ring-2 ring-emerald-500/20' : 'border-slate-200 text-slate-700 hover:bg-slate-50'}`}>
                    <div>
                      <p className="text-xs font-bold">{lang.nativeName}</p>
                      <p className="text-[10px] text-slate-400 font-normal">{lang.name}</p>
                    </div>
                    {isSelected && <Check className="w-4 h-4 text-emerald-600 shrink-0" />}
                  </button>
                );
              })}
            </div>
            <div className="pt-4 border-t border-slate-100">
              <div className="flex justify-between items-center mb-2">
                <label htmlFor="tts-speed" className="text-xs font-bold text-slate-700">Tốc độ đọc TTS:</label>
                <span className="text-xs font-extrabold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md">{settings.ttsSpeed.toFixed(1)}x</span>
              </div>
              <input id="tts-speed" type="range" min="0.8" max="1.5" step="0.1" value={settings.ttsSpeed}
                onChange={(e) => settings.setTtsSpeed(parseFloat(e.target.value))}
                className="w-full accent-emerald-600 cursor-pointer" />
            </div>
          </div>

          {/* GPS & Radius */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4">
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <Sliders className="w-4 h-4 text-emerald-600" /> GPS & Geofence
            </h2>
            <div>
              <label htmlFor="gps-mode" className="text-xs font-bold text-slate-700 block mb-1">Độ nhạy GPS</label>
              <select id="gps-mode" value={settings.gpsMode} onChange={(e) => settings.setGpsMode(e.target.value as any)}
                className="w-full rounded-xl border px-3 py-2 text-sm">
                <option value="SAVER">Tiết kiệm pin (15s, 80m)</option>
                <option value="BALANCED">Cân bằng (5s, 50m)</option>
                <option value="ACCURATE">Chính xác cao (2s, 30m)</option>
              </select>
            </div>
            <div>
              <label htmlFor="radius-multiplier" className="text-xs font-bold text-slate-700 block mb-1">Hệ số bán kính</label>
              <select id="radius-multiplier" value={settings.radiusMultiplier} onChange={(e) => settings.setRadiusMultiplier(parseFloat(e.target.value))}
                className="w-full rounded-xl border px-3 py-2 text-sm">
                <option value={0.5}>×0.5</option>
                <option value={1.0}>×1.0</option>
                <option value={1.5}>×1.5</option>
              </select>
            </div>
            <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-100">
              <div>
                <p className="text-xs font-bold text-slate-800">Tự động phát</p>
                <p className="text-[11px] text-slate-500">GPS không tự phát khi tắt</p>
              </div>
              <button onClick={() => settings.setAutoPlay(!settings.autoPlay)}
                role="switch" aria-checked={settings.autoPlay} aria-label="Tự động phát khi đến gần"
                className={`w-10 h-6 flex items-center rounded-full p-1 transition-colors ${settings.autoPlay ? 'bg-emerald-600 justify-end' : 'bg-slate-300 justify-start'}`}>
                <div className="w-4 h-4 rounded-full bg-white shadow-xs"></div>
              </button>
            </div>
          </div>

          {/* Privacy */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4 md:col-span-2">
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <Shield className="w-4 h-4 text-emerald-600" /> Quyền riêng tư & Mã ẩn danh
            </h2>
            <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-100">
              <div>
                <p className="text-xs font-bold text-slate-800">Gửi vị trí ẩn danh</p>
                <p className="text-[11px] text-slate-500">Giúp cải thiện điểm tham quan</p>
              </div>
              <button onClick={() => void handleConsentChange(!settings.analyticsConsent)}
                role="switch" aria-checked={settings.analyticsConsent} aria-label="Gửi vị trí ẩn danh"
                className={`w-10 h-6 flex items-center rounded-full p-1 transition-colors ${settings.analyticsConsent ? 'bg-emerald-600 justify-end' : 'bg-slate-300 justify-start'}`}>
                <div className="w-4 h-4 rounded-full bg-white shadow-xs"></div>
              </button>
            </div>
            <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 text-xs text-slate-600 font-mono break-all">
              <span className="text-[10px] uppercase font-sans font-bold text-slate-400 block mb-1">Mã thiết bị ẩn danh:</span>
              {deviceId}
            </div>
            <div className="flex items-center gap-3 pt-1">
              <button onClick={() => void handleResetDeviceId()}
                className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-2xl border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-50 transition-colors">
                <RefreshCw className="w-3.5 h-3.5" /> <span>Đổi mã mới</span>
              </button>
              <button onClick={() => void handleDeleteData()}
                className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-2xl bg-rose-50 text-rose-700 text-xs font-bold hover:bg-rose-100 transition-colors">
                <Trash2 className="w-3.5 h-3.5" /> <span>Xóa dữ liệu của tôi</span>
              </button>
            </div>
            {status && <p role="status" className="text-xs font-medium text-emerald-700">{status}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}