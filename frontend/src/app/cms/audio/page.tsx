'use client';

import { useEffect, useRef, useState } from 'react';
import { Volume2, Upload, Play, Pause, Sparkles, FileAudio, CheckCircle } from 'lucide-react';
import { listCmsPois, getCmsPoiEditor, uploadPoiAudio, deletePoiAudio, type CmsPoi, type CmsPoiAudio } from '@/services/cmsPois';
import { listPublicLanguages } from '@/services/cmsLanguages';
import { apiUrl } from '@/services/api';
import { findVoice } from '@/utils/speechVoice';
import { mediaFileError } from '@/utils/poiEditor';
import LocalMediaPreview from '@/components/cms/LocalMediaPreview';
import type { Language } from '@/types';

const ttsSamples: Record<string, string> = {
  vi: 'Chào mừng quý khách đến với Thành phố Hồ Chí Minh. Mời quý khách cùng khám phá các di tích lịch sử.',
  en: 'Welcome to Ho Chi Minh City. Join us as we explore its historic landmarks.',
  'zh-CN': '欢迎来到胡志明市。让我们一起探索这里的历史遗迹。',
  th: 'ยินดีต้อนรับสู่เมืองโฮจิมินห์ ขอเชิญทุกท่านร่วมสำรวจสถานที่สำคัญทางประวัติศาสตร์',
  hi: 'हो ची मिन्ह शहर में आपका स्वागत है। आइए, यहाँ के ऐतिहासिक स्थलों को देखें।',
  ko: '호찌민시에 오신 것을 환영합니다. 함께 이곳의 역사 유적을 둘러보겠습니다.',
  ja: 'ホーチミン市へようこそ。この街の史跡を一緒に巡りましょう。',
  fr: 'Bienvenue à Hô Chi Minh-Ville. Partons à la découverte de ses sites historiques.',
};

export default function CmsAudioPage() {
  const [languages, setLanguages] = useState<Language[]>([]);

  const [poiList, setPoiList] = useState<CmsPoi[] | null>(null);
  const [poiLoadFailed, setPoiLoadFailed] = useState(false);
  const [uploadPoiId, setUploadPoiId] = useState('');
  const [uploadLanguage, setUploadLanguage] = useState('vi');
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadPending, setUploadPending] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [uploadNotice, setUploadNotice] = useState('');
  const [poiAudios, setPoiAudios] = useState<CmsPoiAudio[]>([]);
  const [activeTab, setActiveTab] = useState<'audio' | 'tts'>('audio');

  useEffect(() => {
    const controller = new AbortController();
    listPublicLanguages(controller.signal).then(setLanguages).catch(() => {
      if (!controller.signal.aborted) setUploadError('Không tải được danh sách ngôn ngữ.');
    });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setUploadFile(null); setPoiAudios([]); setUploadNotice(''); setUploadError('');
    if (uploadPoiId) getCmsPoiEditor(Number(uploadPoiId), controller.signal).then((data) => {
      if (!controller.signal.aborted) {
        setPoiAudios(data.audios);
      }
    }).catch((failure) => {
      if (!controller.signal.aborted) setUploadError(failure instanceof Error ? failure.message : 'Không tải được audio.');
    });
    return () => controller.abort();
  }, [uploadPoiId]);

  function chooseUpload(file?: File) {
    if (!file || uploadPending) return;
    const error = mediaFileError(file, 'audio');
    setUploadError(error ?? '');
    if (!error) setUploadFile(file);
  }

  async function upload() {
    if (!uploadFile || !uploadPoiId || uploadPending) return;
    setUploadPending(true); setUploadError(''); setUploadNotice('');
    try {
      const audio = await uploadPoiAudio(Number(uploadPoiId), uploadLanguage, uploadFile);
      setPoiAudios((current) => [...current.filter((item) => item.languageCode !== audio.languageCode), audio]);
      setUploadFile(null);
      setUploadNotice('Đã tải audio và gắn vào POI thành công.');
    } catch (failure) {
      setUploadError(failure instanceof Error ? failure.message : 'Không upload được audio.');
    } finally { setUploadPending(false); }
  }

  useEffect(() => {
    const controller = new AbortController();

    async function loadPois() {
      const pois: CmsPoi[] = [];
      let page = 0;
      let totalPages: number;
      do {
        const query = new URLSearchParams({ page: String(page) });
        const result = await listCmsPois(query, controller.signal);
        pois.push(...result.content);
        totalPages = result.totalPages;
        page += 1;
      } while (page < totalPages && !controller.signal.aborted);

      if (!controller.signal.aborted) {
        const active = pois.filter((poi) => poi.status !== 'ARCHIVED');
        setPoiList(active);
        setUploadPoiId(String(active[0]?.id ?? ''));
      }
    }

    loadPois().catch(() => {
      if (!controller.signal.aborted) setPoiLoadFailed(true);
    });
    return () => controller.abort();
  }, []);

  const [ttsLang, setTtsLang] = useState('vi');
  const [ttsDrafts, setTtsDrafts] = useState<Partial<Record<string, string>>>({});
  const ttsText = ttsDrafts[ttsLang] ?? ttsSamples[ttsLang] ?? '';
  const [ttsError, setTtsError] = useState('');
  const [ttsNotice, setTtsNotice] = useState('');
  const [isPlayingTts, setIsPlayingTts] = useState(false);

  const preview = useRef<SpeechSynthesisUtterance | null>(null);

  function stopPreview() {
    if (!preview.current) return;
    preview.current = null;
    window.speechSynthesis.cancel();
  }

  useEffect(() => stopPreview, []);

  async function handleTestTts() {
    if (preview.current) {
      stopPreview();
      setIsPlayingTts(false);
      setTtsNotice('');
      return;
    }
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
      setTtsError('Trình duyệt không hỗ trợ Web Speech API.');
      return;
    }

    const locale = languages.find((language) => language.code === ttsLang)?.localeTts || ttsLang;
    const utterance = new SpeechSynthesisUtterance(ttsText.trim());
    preview.current = utterance;
    setTtsError('');
    setTtsNotice('');
    setIsPlayingTts(true);

    const finish = (message = '') => {
      if (preview.current !== utterance) return;
      preview.current = null;
      setIsPlayingTts(false);
      setTtsError(message);
      setTtsNotice('');
    };
    const failed = () => finish('Không phát được giọng đọc (' + locale + '). Hãy thử lại hoặc chọn ngôn ngữ khác.');

    try {
      const voice = await findVoice(locale);
      if (preview.current !== utterance) return;
      if (!voice) {
        // No exact voice on this device: speak with the browser default
        // voice (Chrome may still pick a remote voice matching lang)
        // instead of failing silently.
        utterance.lang = locale;
        setTtsNotice(`Thiết bị chưa có giọng đúng ${locale}, đang dùng giọng mặc định của trình duyệt.`);
      } else {
        utterance.voice = voice;
        utterance.lang = voice.lang;
      }

      utterance.onend = () => finish();
      utterance.onerror = failed;
      const synth = window.speechSynthesis;
      if (synth.speaking || synth.pending) synth.cancel();
      if (synth.paused) synth.resume();
      synth.speak(utterance);
    } catch {
      failed();
    }
  }

  return (
    <div className="space-y-6 max-w-full">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <Volume2 className="w-5 h-5 text-emerald-600" />
          Kho Audio Thu Sẵn & Thử Nghiệm TTS
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Quản lý tập tin âm thanh hướng dẫn viên và kiểm tra giọng đọc nhân tạo đa ngôn ngữ
        </p>
      </div>

      <div role="tablist" aria-label="Audio và TTS" className="sticky -top-4 z-20 flex shrink-0 gap-2 border-b border-slate-200 bg-[#f7f4ec] md:-top-6 xl:-top-8">
        <button
          type="button" role="tab" aria-selected={activeTab === 'audio'}
          onClick={() => { stopPreview(); setIsPlayingTts(false); setActiveTab('audio'); }}
          className={`flex items-center gap-2 px-4 py-2.5 -mb-px border-b-2 text-sm font-bold transition-colors ${activeTab === 'audio' ? 'border-emerald-600 text-emerald-700' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
        >
          <FileAudio className="w-4 h-4" /> Tải Audio lên
        </button>
        <button
          type="button" role="tab" aria-selected={activeTab === 'tts'}
          onClick={() => setActiveTab('tts')}
          className={`flex items-center gap-2 px-4 py-2.5 -mb-px border-b-2 text-sm font-bold transition-colors ${activeTab === 'tts' ? 'border-emerald-600 text-emerald-700' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
        >
          <Sparkles className="w-4 h-4" /> TTS
        </button>
      </div>

      {activeTab === 'audio' && (
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <FileAudio className="w-4 h-4 text-emerald-600" />
              Tải lên Audio thu âm chất lượng cao
            </h2>
            <span className="text-[11px] text-slate-500 font-mono">Max 20MB / MP3, M4A, AAC</span>
          </div>

          <div className="space-y-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Gắn cho điểm POI</label>
              <select aria-label="POI nhận audio" value={uploadPoiId} onChange={(e) => setUploadPoiId(e.target.value)}
                disabled={uploadPending || !poiList?.length} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none">
                {!poiList?.length && (
                  <option value="">
                    {poiLoadFailed ? 'Không tải được danh sách POI' : poiList ? 'Chưa có điểm POI' : 'Đang tải danh sách POI…'}
                  </option>
                )}
                {poiList?.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Ngôn ngữ của bản thu âm</label>
              <select aria-label="Ngôn ngữ audio" value={uploadLanguage} onChange={(e) => setUploadLanguage(e.target.value)}
                disabled={uploadPending} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none">
                {languages.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.nativeName} ({l.code})
                  </option>
                ))}
              </select>
            </div>

            {/* Dropzone */}
            <label htmlFor="cms-audio-file" onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); chooseUpload(e.dataTransfer.files[0]); }}
              className="border-2 border-dashed border-slate-300 rounded-2xl p-6 flex flex-col items-center justify-center text-center hover:border-emerald-500 transition-colors bg-slate-50/50 cursor-pointer">
              <Upload className="w-8 h-8 text-slate-500 mb-2" />
              <p className="text-xs font-bold text-slate-700">Kéo thả file âm thanh hoặc bấm để chọn</p>
              <p className="text-[12px] text-slate-500 mt-1">Định dạng hỗ trợ: MP3, M4A, AAC (≤ 20 MB)</p>
              <input id="cms-audio-file" type="file" accept=".mp3,.m4a,.aac" disabled={uploadPending} className="sr-only"
                onChange={(e) => { chooseUpload(e.target.files?.[0]); e.target.value = ''; }} />
            </label>
            {uploadFile && <div><p className="text-sm">{uploadFile.name}</p><LocalMediaPreview file={uploadFile} kind="audio" /></div>}
            {poiAudios.length > 0 && (
              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="text-xs font-semibold text-slate-600">Audio hiện có của POI</p>
                {poiAudios.map((audio) => (
                  <div key={audio.languageCode} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white px-2 py-1.5 text-xs">
                    <span className="font-mono font-bold uppercase text-slate-700">{audio.languageCode}</span>
                    <span className="min-w-24 flex-1 truncate text-slate-500">{audio.fileName} · {Math.round(audio.durationSeconds)}s</span>
                    <audio src={apiUrl(audio.streamUrl)} controls preload="none" className="h-8 min-w-40 max-w-72 flex-1" />
                    <button
                      type="button"
                      onClick={async () => {
                        if (!window.confirm(`Xóa audio ${audio.languageCode}?`)) return;
                        try {
                          await deletePoiAudio(Number(uploadPoiId), audio.languageCode);
                          setPoiAudios((current) => current.filter((item) => item.languageCode !== audio.languageCode));
                          setUploadNotice(`Đã xóa audio ${audio.languageCode}.`);
                        } catch (failure) {
                          setUploadError(failure instanceof Error ? failure.message : 'Không xóa được audio.');
                        }
                      }}
                      className="rounded border border-rose-200 px-2 py-0.5 font-semibold text-rose-600 hover:bg-rose-50"
                    >
                      Xóa
                    </button>
                  </div>
                ))}
              </div>
            )}
            {uploadError && <p role="alert" className="text-sm text-red-700">{uploadError}</p>}
            {uploadNotice && <p role="status" className="text-sm text-emerald-800">{uploadNotice}</p>}

            <button
              disabled={!uploadPoiId || !uploadFile || uploadPending}
              onClick={() => void upload()}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm active:scale-98 transition"
            >
              {uploadPending ? 'Đang tải audio…' : 'Lưu & Tự động trích xuất thời lượng'}
            </button>
          </div>
        </div>
      )}

      {activeTab === 'tts' && (
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-600" />
              Sân chơi Thử giọng TTS (TTS Playground)
            </h2>
            <span className="text-[11px] text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded-full">
              Web Speech API
            </span>
          </div>

          <div className="space-y-3">
            <div>
              <label htmlFor="tts-language" className="text-xs font-semibold text-slate-700 block mb-1">Chọn ngôn ngữ thử nghiệm</label>
              <select
                id="tts-language"
                value={ttsLang}
                onChange={(e) => {
                  stopPreview();
                  setIsPlayingTts(false);
                  setTtsError('');
                  setTtsNotice('');
                  setTtsLang(e.target.value);
                }}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none"
              >
                {languages.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.nativeName} - Locale: {l.localeTts}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="tts-script" className="text-xs font-semibold text-slate-700 block mb-1">Nội dung kịch bản văn bản</label>
              <textarea
                id="tts-script"
                rows={4}
                value={ttsText}
                onChange={(e) => setTtsDrafts({ ...ttsDrafts, [ttsLang]: e.target.value })}
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 leading-relaxed"
              ></textarea>
            </div>

            {ttsError && <p role="alert" className="text-xs text-red-700">{ttsError}</p>}
            {ttsNotice && <p role="status" className="text-xs text-amber-700">{ttsNotice}</p>}
            <button
              onClick={handleTestTts}
              disabled={!isPlayingTts && !ttsText.trim()}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold text-xs shadow-md shadow-emerald-500/20 flex items-center justify-center gap-2 active:scale-98 transition"
            >
              {isPlayingTts ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
              {isPlayingTts ? 'Dừng đọc' : 'Nghe thử giọng đọc nhân tạo'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
