'use client';

import { useEffect, useRef, useState } from 'react';
import { Volume2, Upload, Play, Pause, Sparkles, FileAudio, CheckCircle } from 'lucide-react';
import { listCmsPois, getCmsPoiEditor, uploadPoiAudio, deletePoiAudio, type CmsPoi, type CmsPoiAudio } from '@/services/cmsPois';
import { listPublicLanguages } from '@/services/cmsLanguages';
import { apiUrl } from '@/services/api';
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
  const [uploadedAudio, setUploadedAudio] = useState<CmsPoiAudio | null>(null);
  const [poiAudios, setPoiAudios] = useState<CmsPoiAudio[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    listPublicLanguages(controller.signal).then(setLanguages).catch(() => {
      if (!controller.signal.aborted) setUploadError('Không tải được danh sách ngôn ngữ.');
    });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setUploadFile(null); setUploadedAudio(null); setPoiAudios([]); setUploadNotice(''); setUploadError('');
    if (uploadPoiId) getCmsPoiEditor(Number(uploadPoiId), controller.signal).then((data) => {
      if (!controller.signal.aborted) {
        setPoiAudios(data.audios);
        setUploadedAudio(data.audios.find((audio) => audio.languageCode === uploadLanguage) ?? null);
      }
    }).catch((failure) => {
      if (!controller.signal.aborted) setUploadError(failure instanceof Error ? failure.message : 'Không tải được audio.');
    });
    return () => controller.abort();
  }, [uploadPoiId, uploadLanguage]);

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
      setUploadedAudio(audio);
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
  const [isPlayingTts, setIsPlayingTts] = useState(false);

  const piper = useRef<{ request: AbortController; audio?: HTMLAudioElement; url?: string } | null>(null);

  function stopPiper() {
    const preview = piper.current;
    if (!preview) return;
    piper.current = null;
    preview.request.abort();
    preview.audio?.pause();
    if (preview.url) URL.revokeObjectURL(preview.url);
  }

  useEffect(() => stopPiper, []);

  async function playVietnamese() {
    const preview: NonNullable<typeof piper.current> = { request: new AbortController() };
    piper.current = preview;
    setTtsError('');
    setIsPlayingTts(true);
    const finish = (error = '') => {
      if (piper.current !== preview) return;
      stopPiper();
      setIsPlayingTts(false);
      setTtsError(error);
    };
    try {
      const response = await fetch('/api/tts-vi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: ttsText }),
        signal: preview.request.signal,
      });
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(body?.error || 'Không gọi được Piper.');
      }
      const audioFile = await response.blob();
      if (piper.current !== preview) return;
      preview.url = URL.createObjectURL(audioFile);
      preview.audio = new Audio(preview.url);
      preview.audio.onended = () => finish();
      preview.audio.onerror = () => finish('Không phát được âm thanh tiếng Việt.');
      await preview.audio.play();
    } catch (error) {
      finish(error instanceof Error ? error.message : 'Không phát được giọng tiếng Việt.');
    }
  }

  const handleTestTts = () => {
    if (ttsLang === 'vi') {
      if (piper.current) {
        stopPiper();
        setIsPlayingTts(false);
      } else {
        void playVietnamese();
      }
      return;
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      if (isPlayingTts) {
        setIsPlayingTts(false);
        return;
      }
      const u = new SpeechSynthesisUtterance(ttsText);
      const locale = languages.find((language) => language.code === ttsLang)?.localeTts ?? ttsLang;
      const normalize = (tag: string) => tag.replace(/_/g, '-').toLowerCase();
      const target = normalize(locale);
      const voices = window.speechSynthesis.getVoices();
      const voice = voices.find((item) => normalize(item.lang) === target)
        ?? voices.find((item) => normalize(item.lang).split('-')[0] === target.split('-')[0]);

      if (!voice) {
        setIsPlayingTts(false);
        setTtsError('Trình duyệt chưa có giọng đọc phù hợp (' + locale + '). Hãy kiểm tra giọng nói trên thiết bị hoặc thử lại sau khi danh sách giọng đã tải.');
        return;
      }

      setTtsError('');
      u.voice = voice;
      u.lang = voice.lang;
      setIsPlayingTts(true);
      u.onend = () => setIsPlayingTts(false);
      u.onerror = () => setIsPlayingTts(false);
      window.speechSynthesis.speak(u);
    } else {
      setTtsError('Trình duyệt không hỗ trợ Web Speech Synthesis.');
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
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

      {/* Grid: Left = Pre-recorded audio, Right = TTS Playground */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upload Audio File */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <FileAudio className="w-4 h-4 text-emerald-600" />
              Tải lên Audio thu âm chất lượng cao
            </h2>
            <span className="text-[10px] text-slate-400 font-mono">Max 20MB / MP3, M4A, AAC</span>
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
              <Upload className="w-8 h-8 text-slate-400 mb-2" />
              <p className="text-xs font-bold text-slate-700">Kéo thả file âm thanh hoặc bấm để chọn</p>
              <p className="text-[11px] text-slate-400 mt-1">Định dạng hỗ trợ: MP3, M4A, AAC (≤ 20 MB)</p>
              <input id="cms-audio-file" type="file" accept=".mp3,.m4a,.aac" disabled={uploadPending} className="sr-only"
                onChange={(e) => { chooseUpload(e.target.files?.[0]); e.target.value = ''; }} />
            </label>
            {uploadFile && <div><p className="text-sm">{uploadFile.name}</p><LocalMediaPreview file={uploadFile} kind="audio" /></div>}
            {poiAudios.length > 0 && (
              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="text-xs font-semibold text-slate-600">Audio hiện có của POI</p>
                {poiAudios.map((audio) => (
                  <div key={audio.languageCode} className="flex items-center justify-between gap-2 rounded-lg bg-white px-2 py-1.5 text-xs">
                    <span className="font-mono font-bold uppercase text-slate-700">{audio.languageCode}</span>
                    <span className="min-w-0 flex-1 truncate text-slate-500">{audio.fileName}</span>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!window.confirm(`Xóa audio ${audio.languageCode}?`)) return;
                        try {
                          await deletePoiAudio(Number(uploadPoiId), audio.languageCode);
                          setPoiAudios((current) => current.filter((item) => item.languageCode !== audio.languageCode));
                          if (uploadedAudio?.languageCode === audio.languageCode) setUploadedAudio(null);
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
            {uploadedAudio && <div className="space-y-1">
              <p className="text-sm">{uploadedAudio.fileName} · {uploadedAudio.durationSeconds}s</p>
              <audio key={uploadedAudio.checksumSha256} src={apiUrl(uploadedAudio.streamUrl)} controls className="w-full" />
            </div>}
            {uploadError && <p role="alert" className="text-sm text-red-700">{uploadError}</p>}
            {uploadNotice && <p role="status" className="text-sm text-emerald-800">{uploadNotice}</p>}

            <button
              disabled={!uploadPoiId || !uploadFile || uploadPending}
              onClick={() => void upload()}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm active:scale-98 transition-all"
            >
              {uploadPending ? 'Đang tải audio…' : 'Lưu & Tự động trích xuất thời lượng'}
            </button>
          </div>
        </div>

        {/* TTS Playground */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-600" />
              Sân chơi Thử giọng TTS (TTS Playground)
            </h2>
            <span className="text-[10px] text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded-full">
              Piper / Web Speech
            </span>
          </div>

          <div className="space-y-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Chọn ngôn ngữ thử nghiệm</label>
              <select
                value={ttsLang}
                onChange={(e) => {
                  stopPiper();
                  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
                  setIsPlayingTts(false);
                  setTtsError('');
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
            <button
              onClick={handleTestTts}
              disabled={!isPlayingTts && !ttsText.trim()}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold text-xs shadow-md shadow-emerald-500/20 flex items-center justify-center gap-2 active:scale-98 transition-all"
            >
              {isPlayingTts ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
              {isPlayingTts ? 'Dừng đọc' : 'Nghe thử giọng đọc nhân tạo'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
