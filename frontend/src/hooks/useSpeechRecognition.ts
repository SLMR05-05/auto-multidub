'use client';

import { useEffect, useRef, useState, useCallback } from 'react';

export function useSpeechRecognition(langCode: string) {
  const recognitionRef = useRef<any>(null);
  const [transcript, setTranscript] = useState('');
  const [interim, setInterim] = useState('');
  const [listening, setListening] = useState(false);
  const [supported, setSupported] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { setSupported(false); return; }
    setSupported(true);
    const rec = new SR();
    rec.lang = langCode === 'vi' ? 'vi-VN' : langCode === 'zh-CN' ? 'zh-CN' : `${langCode}-${langCode.toUpperCase()}`;
    rec.interimResults = true;
    rec.continuous = false;
    rec.onresult = (event: any) => {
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
    rec.onerror = (e: any) => { setError(e.error || 'speech error'); setListening(false); };
    rec.onend = () => { setListening(false); setInterim(''); };
    recognitionRef.current = rec;
    return () => { try { rec.stop(); } catch { /* ignore */ } };
  }, [langCode]);

  const start = useCallback(() => {
    if (!recognitionRef.current) return;
    setTranscript('');
    setInterim('');
    setError('');
    try { recognitionRef.current.start(); setListening(true); } catch { /* ignore */ }
  }, []);

  const stop = useCallback(() => {
    try { recognitionRef.current?.stop(); } catch { /* ignore */ }
    setListening(false);
  }, []);

  return { supported, listening, transcript, interim, error, start, stop, setTranscript };
}