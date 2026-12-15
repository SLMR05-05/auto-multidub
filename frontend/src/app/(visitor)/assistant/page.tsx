'use client';

import { visitorTranslator, type VisitorMessage } from '@/i18n/visitor';
import { useVisitorTranslation } from '@/hooks/useVisitorTranslation';
import { useEffect, useRef, useState } from 'react';
import { useAssistantStore } from '@/stores/assistantStore';
import { useLanguageStore } from '@/stores/languageStore';
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition';
import {
  Mic,
  MicOff,
  Send,
  Volume2,
  Trash2,
  Sparkles,
  Languages,
  MessageSquare,
  ArrowRightLeft,
  ChevronRight,
  Bot,
  User,
  Upload,
} from 'lucide-react';

export default function AssistantPage() {
  const t = useVisitorTranslation();
  const [activeTab, setActiveTab] = useState<'CHAT' | 'TRANSLATE'>('CHAT');
  const [inputText, setInputText] = useState('');
  const [translateSource, setTranslateSource] = useState('vi');
  const [translateTarget, setTranslateTarget] = useState('en');
  const [sample, setSample] = useState<VisitorMessage | null>(null);
  const source = visitorTranslator(translateSource);
  const sourceText = sample ? source(sample) : '';
  const translatedResult = sample ? visitorTranslator(translateTarget)(sample) : '';
  const [sttError, setSttError] = useState('');

  const {
    messages,
    isListening,
    isThinking,
    isSpeaking,
    sendMessage,
    startListening,
    stopListening,
    clearConversation,
  } = useAssistantStore();

  const { getActiveLanguages } = useLanguageStore();
  const languages = getActiveLanguages();
  const { currentLang } = useLanguageStore();
  const speech = useSpeechRecognition(currentLang);

  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const container = messagesContainerRef.current;
    if (container) container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' });
  }, [messages, isThinking]);

  const handleSendText = () => {
    if (!inputText.trim()) return;
    sendMessage(inputText, undefined, currentLang);
    setInputText('');
  };

  const toggleMic = () => {
    if (speech.listening) {
      speech.stop();
      if (speech.transcript) sendMessage(speech.transcript, undefined, currentLang);
    } else {
      speech.start();
    }
  };

  useEffect(() => {
    if (speech.transcript) setInputText(speech.transcript);
  }, [speech.transcript]);

  useEffect(() => {
    setTranslateSource(currentLang);
    setTranslateTarget(currentLang === 'vi' ? 'en' : 'vi');
  }, [currentLang]);

  const topicPrompts = [
    { title: t("Lịch sử Bến Nhà Rồng"), prompt: t("Kể cho tôi nghe về lịch sử Bến Nhà Rồng và Bác Hồ ra đi tìm đường cứu nước") },
    { title: t("Ẩm thực Chợ Xóm Chiếu"), prompt: t("Chợ Xóm Chiếu có những quán ốc và món ăn vặt nào ngon nổi tiếng?") },
    { title: t("Tuyến xe buýt Quận 4"), prompt: t("Những tuyến xe buýt nào kết nối qua các di tích tại Quận 4?") },
    { title: t("Điểm tham quan gần đây"), prompt: t("Quanh vị trí của tôi có điểm tham quan nào trong bán kính 500m?") },
  ];

  const quickPhrases: VisitorMessage[] = [
    "Xin chào, món này bao nhiêu tiền một phần?",
    "Làm ơn cho tôi hỏi đường đi Bến Nhà Rồng?",
    "Xe buýt mấy giờ có chuyến kế tiếp?",
    "Chùa Vĩnh Hội mở cửa đến mấy giờ?",
    "Cho tôi xin hóa đơn thanh toán.",
    "Quanh đây có nhà vệ sinh công cộng không?",
  ];

  return (
    <div className="min-h-screen pb-28 pt-6 md:pt-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <header className="rise-in mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="eyebrow">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              {t("Hướng dẫn viên AI · Quận 4")}
            </p>
            <h1 className="mt-2 font-display text-[2rem] font-semibold leading-[1.1] tracking-tight text-slate-900 md:text-[2.5rem]">
              {t("Trợ lý Voice AI")}
            </h1>
            <p className="page-lede mt-2 max-w-xl">
              {t("Hỏi về lịch sử, văn hóa, ẩm thực hoặc đường đi. Trợ lý trả lời bằng giọng nói và văn bản — không cần tài khoản.")}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm" role="tablist" aria-label={t("Chế độ trợ lý")}>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'CHAT'}
                onClick={() => setActiveTab('CHAT')}
                className={`flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-colors ${
                  activeTab === 'CHAT' ? 'bg-emerald-700 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                {t("Hỏi đáp")}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'TRANSLATE'}
                onClick={() => setActiveTab('TRANSLATE')}
                className={`flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-colors ${
                  activeTab === 'TRANSLATE' ? 'bg-emerald-700 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Languages className="h-3.5 w-3.5" aria-hidden="true" />
                {t("Phiên dịch")}
              </button>
            </div>

            {activeTab === 'CHAT' && (
              <button
                type="button"
                onClick={clearConversation}
                aria-label={t("Xóa cuộc trò chuyện")}
                className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-white text-slate-500 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                title={t("Xóa cuộc trò chuyện")}
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </header>

        {activeTab === 'CHAT' && (
          <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-12">
            <aside className="hidden flex-col gap-4 md:col-span-4 md:flex">
              <div className="visitor-hero rounded-2xl border border-emerald-900/40 p-5 text-white shadow-soft">
                <div className="flex items-center gap-3">
                  <span className="grid h-12 w-12 place-items-center rounded-2xl bg-emerald-500 text-[#0d1f1a]">
                    <Bot className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="text-sm font-bold text-white">{t("Hướng dẫn viên AI Quận 4")}</h2>
                    <p className="flex items-center gap-1 text-[12px] text-emerald-300">
                      <span className={`h-2 w-2 rounded-full bg-emerald-400 ${isThinking ? 'animate-pulse' : ''}`} />
                      {t("Trợ lý giọng nói trực tuyến")}
                    </p>
                  </div>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-white/60">
                  {t("Được huấn luyện với dữ liệu lịch sử, văn hóa, ẩm thực và lộ trình xe buýt của ba phường Khánh Hội, Vĩnh Hội, Xóm Chiếu.")}
                </p>
              </div>

              <div className="surface-card p-5">
                <h2 className="section-kicker">{t("Chủ đề thường hỏi")}</h2>
                <div className="mt-3 space-y-1.5">
                  {topicPrompts.map((topic) => (
                    <button
                      key={topic.title}
                      type="button"
                      onClick={() => sendMessage(topic.prompt, undefined, currentLang)}
                      className="group flex w-full items-center justify-between gap-2 rounded-xl border border-slate-100 px-3 py-2.5 text-left text-xs font-medium text-slate-700 transition-colors hover:border-emerald-200 hover:bg-emerald-50/60 hover:text-emerald-900"
                    >
                      <span className="truncate">{topic.title}</span>
                      <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-500 transition-transform group-hover:translate-x-0.5 group-hover:text-emerald-700" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              </div>

              <p className="px-1 text-[12px] leading-relaxed text-slate-500">
                {t("Trợ lý có thể mắc lỗi. Hãy kiểm tra thông tin quan trọng trước khi sử dụng.")}
              </p>
            </aside>

            <section className="surface-card flex h-[52dvh] min-h-[360px] flex-col p-3 sm:p-5 md:col-span-8 md:h-[640px]" aria-label={t("Cuộc trò chuyện với trợ lý")}>
              <div ref={messagesContainerRef} className="flex-1 space-y-4 overflow-y-auto pr-1 scrollbar-thin" aria-live="polite">
                {messages.length === 0 && (
                  <div className="flex h-full flex-col items-center justify-center px-6 text-center">
                    <span className="grid h-16 w-16 place-items-center rounded-2xl bg-emerald-50 text-emerald-700">
                      <Sparkles className="h-7 w-7" aria-hidden="true" />
                    </span>
                    <h2 className="mt-4 font-display text-xl font-semibold text-slate-900">{t("Bạn muốn khám phá điều gì?")}</h2>
                    <p className="mt-1 max-w-sm text-sm text-slate-500">{t("Hỏi về một địa danh, món ăn hoặc tuyến xe buýt quanh Quận 4.")}</p>
                    <div className="mt-4 flex flex-wrap justify-center gap-2 md:hidden">
                      {topicPrompts.slice(0, 3).map((topic) => (
                        <button
                          key={topic.title}
                          type="button"
                          onClick={() => sendMessage(topic.prompt, undefined, currentLang)}
                          className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[12px] font-semibold text-slate-600"
                        >
                          {topic.title}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {messages.map((msg) => {
                  const isAi = msg.senderType === 'ASSISTANT';
                  return (
                    <div key={msg.id} className={`flex gap-2.5 ${isAi ? 'justify-start' : 'justify-end'}`}>
                      {isAi && (
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-emerald-700 text-white">
                          <Sparkles className="h-4 w-4" aria-hidden="true" />
                        </span>
                      )}

                      <div
                        className={`max-w-[86%] rounded-2xl px-4 py-3 text-[13px] leading-relaxed shadow-sm sm:max-w-[75%] ${
                          isAi
                            ? 'rounded-tl-md border border-slate-200 bg-slate-50 text-slate-700'
                            : 'rounded-tr-md bg-emerald-700 text-white'
                        }`}
                      >
                        <p>{isAi ? t.known(msg.content) : msg.content}</p>
                        {isAi && (
                          <div className="mt-2 flex items-center gap-1.5 border-t border-slate-200 pt-2 text-[11px] font-medium text-emerald-700">
                            <Volume2 className={`h-3.5 w-3.5 ${isSpeaking ? 'animate-pulse' : ''}`} aria-hidden="true" />
                            {t("Đã phát âm thanh")}
                          </div>
                        )}
                      </div>

                      {!isAi && (
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-slate-800 text-white">
                          <User className="h-4 w-4" aria-hidden="true" />
                        </span>
                      )}
                    </div>
                  );
                })}

                {isThinking && (
                  <div className="flex items-center gap-2.5 py-2 text-xs text-slate-500">
                    <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-50">
                      <Sparkles className="h-4 w-4 animate-pulse text-emerald-700" aria-hidden="true" />
                    </span>
                    <span className="animate-pulse">{t("Trợ lý đang tìm câu trả lời…")}</span>
                  </div>
                )}
              </div>

              <div className="mt-3 border-t border-slate-100 pt-3">
                <div className="mb-2 flex h-6 items-center justify-center gap-1">
                  {isListening || isSpeaking ? (
                    <>
                      <span className="h-4 w-1 animate-bounce rounded-full bg-emerald-500" />
                      <span className="h-6 w-1 animate-bounce rounded-full bg-clay-500 delay-75" />
                      <span className="h-5 w-1 animate-bounce rounded-full bg-emerald-600 delay-150" />
                      <span className="h-3 w-1 animate-bounce rounded-full bg-emerald-400 delay-100" />
                      <span className="h-5 w-1 animate-bounce rounded-full bg-clay-400 delay-200" />
                    </>
                  ) : (
                    <span className="text-[12px] font-medium text-slate-500">{t("Chạm micro để nói trực tiếp với AI")}</span>
                  )}
                </div>

                <div className="flex items-end gap-2">
                  <button
                    type="button"
                    onClick={toggleMic}
                    aria-label={isListening ? t("Dừng ghi âm") : t("Bắt đầu nói với trợ lý")}
                    className={`relative grid h-12 w-12 shrink-0 place-items-center rounded-full text-white shadow-sm transition ${
                      isListening ? 'scale-105 bg-rose-600' : 'bg-emerald-700 hover:-translate-y-0.5 hover:bg-emerald-800 active:translate-y-0'
                    }`}
                  >
                    {isListening ? <MicOff className="h-5 w-5" aria-hidden="true" /> : <Mic className="h-5 w-5" aria-hidden="true" />}
                  </button>

                  <div className="min-w-0 flex-1">
                    <label htmlFor="assistant-input" className="sr-only">{t("Nhập câu hỏi cho trợ lý")}</label>
                    <input
                      id="assistant-input"
                      type="text"
                      value={inputText}
                      onChange={(e) => setInputText(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleSendText()}
                      placeholder={t("Nhập câu hỏi của bạn…")}
                      className="field py-3"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handleSendText}
                    disabled={!inputText.trim()}
                    aria-label={t("Gửi câu hỏi")}
                    className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-slate-900 text-white transition-colors hover:bg-slate-800 disabled:opacity-40"
                  >
                    <Send className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="audio/*"
                    aria-label={t("Tải audio để chuyển thành văn bản")}
                    className="sr-only"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      try {
                        setSttError('');
                        const { transcribeAudio } = await import('@/services/assistant');
                        const text = await transcribeAudio(file, currentLang);
                        if (text) sendMessage(text, undefined, currentLang);
                      } catch (err) {
                        setSttError(err instanceof Error ? err.message : t("STT thất bại"));
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[12px] font-semibold text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
                  >
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    {t("Tải audio để chuyển thành văn bản")}
                  </button>
                  {sttError && <p role="alert" className="text-[12px] text-rose-600">{sttError}</p>}
                </div>
              </div>
            </section>
          </div>
        )}

        {activeTab === 'TRANSLATE' && (
          <div className="space-y-5">
            <div className="surface-card flex flex-col items-stretch gap-4 p-5 sm:flex-row sm:items-end">
              <div className="flex-1">
                <label htmlFor="translate-source" className="field-label">{t("Du khách nói")}</label>
                <select id="translate-source" value={translateSource} onChange={(e) => setTranslateSource(e.target.value)} className="field">
                  {languages.map((l) => (
                    <option key={l.code} value={l.code}>{l.nativeName} ({l.name})</option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={() => {
                  const temp = translateSource;
                  setTranslateSource(translateTarget);
                  setTranslateTarget(temp);
                }}
                className="mx-auto grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-slate-300 bg-white text-slate-600 transition-colors hover:bg-slate-50"
                aria-label={t("Đổi chiều ngôn ngữ")}
                title={t("Đổi chiều ngôn ngữ")}
              >
                <ArrowRightLeft className="h-4 w-4" aria-hidden="true" />
              </button>

              <div className="flex-1">
                <label htmlFor="translate-target" className="field-label">{t("Dịch sang")}</label>
                <select id="translate-target" value={translateTarget} onChange={(e) => setTranslateTarget(e.target.value)} className="field">
                  {languages.map((l) => (
                    <option key={l.code} value={l.code}>{l.nativeName} ({l.name})</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="surface-card flex h-72 flex-col justify-between p-5">
                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <span className="section-kicker">{t("Du khách phát biểu")}</span>
                    <span className="chip py-0.5 uppercase">{translateSource}</span>
                  </div>
                  <p className="min-h-[60px] text-sm italic leading-relaxed text-slate-600">
                    {sourceText ? `“${sourceText}”` : t("Nhấn micro hoặc chọn câu mẫu bên dưới để bắt đầu.")}
                  </p>
                </div>

                <div className="border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={() => setSample("Xin chào, đĩa cơm tấm này bao nhiêu tiền?")}
                    className="btn-primary w-full"
                  >
                    <Mic className="h-4 w-4" aria-hidden="true" />
                    {t("Thử câu mẫu")}
                  </button>
                </div>
              </div>

              <div className="surface-card flex h-72 flex-col justify-between p-5">
                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <span className="section-kicker">{t("Kết quả & phát loa")}</span>
                    <span className="chip py-0.5 uppercase">{translateTarget}</span>
                  </div>
                  <p className="min-h-[60px] text-base font-medium leading-relaxed text-slate-900">
                    {translatedResult || t("Bản dịch sẽ hiển thị tại đây và tự động phát âm thanh.")}
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      if (!translatedResult || typeof speechSynthesis === 'undefined') return;
                      const utterance = new SpeechSynthesisUtterance(translatedResult);
                      utterance.lang = translateTarget;
                      speechSynthesis.speak(utterance);
                    }}
                    disabled={!translatedResult}
                    className="btn-secondary"
                  >
                    <Volume2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                    {t("Phát lại")}
                  </button>
                  <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">Auto-TTS</span>
                </div>
              </div>
            </div>

            <div className="surface-card space-y-3 p-5">
              <h2 className="section-kicker">{t("Mẫu hội thoại thường dùng")}</h2>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {quickPhrases.map((phrase) => (
                  <button
                    key={phrase}
                    type="button"
                    onClick={() => setSample(phrase)}
                    className="flex items-start gap-2 rounded-xl border border-slate-200 bg-white p-3 text-left text-xs leading-relaxed text-slate-600 transition-colors hover:border-emerald-200 hover:bg-emerald-50/60 hover:text-emerald-900"
                  >
                    <MessageSquare className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden="true" />
                    {source(phrase)}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
