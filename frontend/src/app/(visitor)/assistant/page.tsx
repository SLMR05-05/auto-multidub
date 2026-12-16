'use client';

import { useEffect, useRef, useState } from 'react';
import { useAssistantStore } from '@/stores/assistantStore';
import { useLanguageStore } from '@/stores/languageStore';
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition';
import { useVisitorI18n } from '@/hooks/useVisitorI18n';
import {
  Mic,
  MicOff,
  ArrowUp,
  Volume2,
  Sparkles,
  User,
  Upload,
} from 'lucide-react';

export default function AssistantPage() {
  const { t } = useVisitorI18n();
  const [inputText, setInputText] = useState('');
  const [sttError, setSttError] = useState('');

  const {
    messages,
    isListening,
    isThinking,
    isSpeaking,
    sendMessage,
  } = useAssistantStore();

  const { currentLang } = useLanguageStore();
  const speech = useSpeechRecognition(currentLang);
  const [voiceMode, setVoiceMode] = useState<'sr' | 'recorder'>('sr');
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

  // Brave blocks the browser speech service; go straight to server transcription there.
  useEffect(() => {
    const brave = (navigator as any).brave;
    if (brave?.isBrave) {
      brave.isBrave().then((isBrave: boolean) => { if (isBrave) setVoiceMode('recorder'); }).catch(() => {});
    }
  }, []);

  const startRecorder = async () => {
    try {
      setSttError('');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mimeType = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus']
        .find((type) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(type));
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      chunksRef.current = [];
      recorder.ondataavailable = (event) => { if (event.data.size > 0) chunksRef.current.push(event.data); };
      recorder.onstop = async () => {
        streamRef.current?.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        recorderRef.current = null;
        setRecording(false);
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        chunksRef.current = [];
        if (blob.size === 0) return;
        setTranscribing(true);
        try {
          const ext = blob.type.includes('mp4') ? 'mp4' : blob.type.includes('ogg') ? 'ogg' : 'webm';
          const { transcribeAudio } = await import('@/services/assistant');
          const text = await transcribeAudio(new File([blob], `dictation.${ext}`, { type: blob.type }), currentLang);
          if (text) setInputText(text);
        } catch {
          setSttError(t('assistantSttFail'));
        } finally {
          setTranscribing(false);
        }
      };
      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      setSttError(t('assistantMicDenied'));
    }
  };

  const stopRecorder = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') recorderRef.current.stop();
  };

  useEffect(() => () => {
    try { recorderRef.current?.stop(); } catch { /* ignore */ }
    streamRef.current?.getTracks().forEach((track) => track.stop());
  }, []);

  // Browser recognition unreachable (e.g. Brave): fall through to server transcription automatically.
  useEffect(() => {
    if (speech.error === 'network' && voiceMode === 'sr') {
      setVoiceMode('recorder');
      setSttError('');
      void startRecorder();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [speech.error, voiceMode]);

  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const container = messagesContainerRef.current;
    if (container) container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' });
  }, [messages, isThinking]);

  const handleSendText = () => {
    if (!inputText.trim()) return;
    sendMessage(inputText, undefined, currentLang, { speak: false, inputType: 'TEXT' });
    setInputText('');
    speech.setTranscript('');
  };

  const toggleMic = () => {
    if (voiceMode === 'recorder') {
      if (recording) stopRecorder();
      else void startRecorder();
      return;
    }
    if (speech.listening) {
      // Dictation only: recognized text already lives in the input; user sends when ready.
      speech.stop();
      return;
    }
    if (!speech.supported) {
      setVoiceMode('recorder');
      void startRecorder();
      return;
    }
    setSttError('');
    speech.start();
  };

  useEffect(() => {
    if (speech.transcript) setInputText(speech.transcript);
  }, [speech.transcript]);

  return (
    <div className="flex h-[calc(100dvh_-_8rem_-_env(safe-area-inset-bottom))] flex-col overflow-hidden md:h-[calc(100dvh_-_4.25rem)]">
      <div className="flex min-h-0 w-full flex-1 flex-col">
        <h1 className="sr-only">{t('assistantTitle')}</h1>
        <section className="flex min-h-0 flex-1 flex-col overflow-hidden bg-white" aria-label={t('assistantChatAria')}>
          <div ref={messagesContainerRef} className="min-h-0 flex-1 overflow-y-auto scrollbar-thin [overscroll-behavior:contain]" aria-live="polite">
            <div className="mx-auto w-full max-w-3xl space-y-4 px-3 py-3 sm:px-5">
              {messages.length === 0 && (
                <div className="flex min-h-[320px] flex-col items-center justify-center px-2 py-8 text-center">
                  <span className="visitor-hero grid h-16 w-16 place-items-center rounded-full text-emerald-300 shadow-soft">
                    <Sparkles className="h-7 w-7" aria-hidden="true" />
                  </span>
                  <h2 className="mt-4 font-display text-xl font-semibold text-slate-900">{t('assistantEmptyTitle')}</h2>
                  <p className="mt-1 max-w-sm text-sm leading-relaxed text-slate-500">{t('assistantEmptyDesc')}</p>
                </div>
              )}

              {messages.map((msg) => {
                const isAi = msg.senderType === 'ASSISTANT';
                return (
                  <div key={msg.id} className={`flex gap-2.5 ${isAi ? 'justify-start' : 'justify-end'}`}>
                    {isAi && (
                      <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-emerald-700 text-white shadow-sm">
                        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    )}

                    <div
                      className={`min-w-0 max-w-[85%] rounded-2xl px-4 py-3 text-[15px] leading-relaxed shadow-sm sm:max-w-[78%] ${
                        isAi
                          ? 'rounded-tl-md border border-slate-200/80 bg-[#f8f6f0] text-slate-700'
                          : 'rounded-tr-md bg-emerald-700 text-white'
                      }`}
                    >
                      <p className="break-words">{msg.id === 1 && isAi ? t('assistantGreeting') : msg.content}</p>
                      {isAi && msg.spoken && (
                        <div className="mt-2 flex items-center gap-1.5 border-t border-slate-200 pt-2 text-[11px] font-medium text-emerald-700">
                          <Volume2 className={`h-3.5 w-3.5 ${isSpeaking ? 'animate-pulse' : ''}`} aria-hidden="true" />
                          {t('assistantSpoken')}
                        </div>
                      )}
                    </div>

                    {!isAi && (
                      <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-slate-800 text-white">
                        <User className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    )}
                  </div>
                );
              })}

              {isThinking && (
                <div className="flex items-center gap-2.5 py-2 text-xs text-slate-500">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-emerald-50">
                    <Sparkles className="h-3.5 w-3.5 animate-pulse text-emerald-700" aria-hidden="true" />
                  </span>
                  <span className="animate-pulse">{t('assistantThinking')}</span>
                </div>
              )}
            </div>
          </div>

          <div className="mx-auto w-full max-w-3xl shrink-0 border-t border-slate-100 px-3 pb-3 pt-3 sm:px-5 sm:pb-4">
            <div className="mb-2 flex min-h-6 items-center justify-center gap-2 px-2" aria-live="polite">
              {speech.error && voiceMode === 'sr' ? (
                <span className="truncate text-[12px] font-medium text-rose-600">
                  {speech.error === 'not-allowed' || speech.error === 'service-not-allowed'
                    ? t('assistantMicDenied')
                    : speech.error === 'network'
                      ? t('assistantMicNetwork')
                      : speech.error === 'no-speech'
                        ? t('assistantMicNoSpeech')
                        : t('assistantSttFail')}
                </span>
              ) : speech.listening || recording || transcribing || isListening || isSpeaking ? (
                <>
                  <span className="flex shrink-0 items-center gap-1" aria-hidden="true">
                    <span className="h-4 w-1 animate-bounce rounded-full bg-emerald-500" />
                    <span className="h-6 w-1 animate-bounce rounded-full bg-clay-500 delay-75" />
                    <span className="h-5 w-1 animate-bounce rounded-full bg-emerald-600 delay-150" />
                    <span className="h-3 w-1 animate-bounce rounded-full bg-emerald-400 delay-100" />
                    <span className="h-5 w-1 animate-bounce rounded-full bg-clay-400 delay-200" />
                  </span>
                  <span className="min-w-0 truncate text-[12px] font-medium text-slate-500">
                    {transcribing
                      ? t('assistantThinking')
                      : speech.interim || (isSpeaking && !speech.listening && !recording ? t('assistantSpoken') : t('assistantMicHint'))}
                  </span>
                </>
              ) : (
                <span className="truncate text-[12px] font-medium text-slate-500">{t('assistantMicHint')}</span>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*"
              aria-label={t('assistantUploadAria')}
              className="sr-only"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                try {
                  setSttError('');
                  const { transcribeAudio } = await import('@/services/assistant');
                  const text = await transcribeAudio(file, currentLang);
                  if (text) setInputText(text);
                } catch (err) {
                  setSttError(err instanceof Error ? err.message : t('assistantSttFail'));
                }
              }}
            />

            <div
              className={`flex items-center gap-1.5 rounded-[1.75rem] border bg-white p-1.5 shadow-sm transition-colors focus-within:border-emerald-600 focus-within:ring-2 focus-within:ring-emerald-600/15 ${
                speech.listening || recording ? 'border-rose-300' : 'border-slate-300'
              }`}
            >
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label={t('assistantUploadAria')}
                title={t('assistantUpload')}
                className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
              >
                <Upload className="h-5 w-5" aria-hidden="true" />
              </button>

              <div className="min-w-0 flex-1">
                <label htmlFor="assistant-input" className="sr-only">{t('assistantInputLabel')}</label>
                <input
                  id="assistant-input"
                  name="assistantMessage"
                  type="text"
                  autoComplete="off"
                  enterKeyHint="send"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendText()}
                  placeholder={t('assistantInputPlaceholder')}
                  className="w-full bg-transparent px-1.5 py-2.5 text-base text-slate-900 outline-none placeholder:text-slate-400"
                />
              </div>

              <button
                type="button"
                onClick={toggleMic}
                aria-label={speech.listening || recording ? t('assistantStopMic') : t('assistantStartMic')}
                aria-pressed={speech.listening || recording}
                className={`relative grid h-11 w-11 shrink-0 place-items-center rounded-full text-white shadow-sm transition-transform ${
                  speech.listening || recording
                    ? 'scale-105 bg-rose-600'
                    : 'bg-emerald-700 hover:-translate-y-0.5 hover:bg-emerald-800 active:translate-y-0'
                }`}
              >
                {speech.listening || recording ? <MicOff className="h-5 w-5" aria-hidden="true" /> : <Mic className="h-5 w-5" aria-hidden="true" />}
              </button>

              <button
                type="button"
                onClick={handleSendText}
                disabled={!inputText.trim()}
                aria-label={t('poiSendAria')}
                className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-emerald-700 text-white shadow-sm transition-colors hover:bg-emerald-800 disabled:bg-slate-200 disabled:text-slate-400"
              >
                <ArrowUp className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {sttError && (
              <p role="alert" className="mt-2 px-1 text-[12px] leading-relaxed text-rose-600">
                {sttError}
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
