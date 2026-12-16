'use client';

import { useEffect, useRef, useState, useCallback } from 'react';

const RECOGNITION_LOCALES: Record<string, string> = {
  vi: 'vi-VN',
  en: 'en-US',
  'zh-CN': 'zh-CN',
  th: 'th-TH',
  hi: 'hi-IN',
  ko: 'ko-KR',
  ja: 'ja-JP',
};

export function useSpeechRecognition(langCode: string) {
  const recognitionRef = useRef<any>(null);
  const intendedRef = useRef(false);
  const retryRef = useRef(0);
  const retryPendingRef = useRef(false);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [transcript, setTranscript] = useState('');
  const [interim, setInterim] = useState('');
  const [listening, setListening] = useState(false);
  const [supported, setSupported] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    setSupported(!!SR);
    return () => {
      intendedRef.current = false;
      if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
      try { recognitionRef.current?.stop(); } catch { /* ignore */ }
      recognitionRef.current = null;
    };
  }, [langCode]);

  const launch = useCallback(() => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) return;
    // Fresh instance per utterance: a failed instance often stays broken in Chrome.
    const rec = new SR();
    recognitionRef.current = rec;
    rec.lang = RECOGNITION_LOCALES[langCode] ?? langCode;
    rec.maxAlternatives = 1;
    rec.interimResults = true;
    rec.continuous = false;
    rec.onstart = () => { if (recognitionRef.current === rec) setListening(true); };
    rec.onresult = (event: any) => {
      if (recognitionRef.current !== rec) return;
      let finalText = '';
      let interimText = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const t = event.results[i][0].transcript;
        if (event.results[i].isFinal) finalText += t;
        else interimText += t;
      }
      if (finalText) setTranscript((prev) => (prev + ' ' + finalText).trim());
      setInterim(interimText);
    };
    rec.onerror = (e: any) => {
      if (recognitionRef.current !== rec) return;
      const code: string = e.error || 'speech error';
      if (code === 'network' && retryRef.current < 1 && intendedRef.current) {
        retryRef.current += 1;
        retryPendingRef.current = true;
        retryTimerRef.current = setTimeout(() => {
          retryPendingRef.current = false;
          if (intendedRef.current) launch();
        }, 400);
        return;
      }
      if (code === 'no-speech' || code === 'aborted') {
        intendedRef.current = false;
        setListening(false);
        return;
      }
      intendedRef.current = false;
      setError(code);
      setListening(false);
    };
    rec.onend = () => {
      if (recognitionRef.current !== rec) return;
      setInterim('');
      recognitionRef.current = null;
      if (retryPendingRef.current) return; // retry launch already scheduled
      intendedRef.current = false;
      setListening(false);
    };
    try {
      rec.start();
    } catch {
      if (recognitionRef.current === rec) recognitionRef.current = null;
      intendedRef.current = false;
      setListening(false);
      setError('speech-start-error');
    }
  }, [langCode]);

  const start = useCallback(() => {
    if (intendedRef.current) return;
    if (typeof window === 'undefined') return;
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { setSupported(false); return; }
    setError('');
    retryRef.current = 0;
    retryPendingRef.current = false;
    // Start synchronously inside the click handler so mobile browsers keep the user gesture.
    // Transcript is kept across taps so dictation appends; the page clears it after sending.
    intendedRef.current = true;
    setListening(true);
    launch();
  }, [launch]);

  const stop = useCallback(() => {
    intendedRef.current = false;
    retryRef.current = 0;
    retryPendingRef.current = false;
    if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
    try { recognitionRef.current?.stop(); } catch { /* ignore */ }
    setListening(false);
  }, []);

  return { supported, listening, transcript, interim, error, start, stop, setTranscript };
}
