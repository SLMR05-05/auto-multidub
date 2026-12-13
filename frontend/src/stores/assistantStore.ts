import { useSettingsStore } from '@/stores/settingsStore';
import { useLanguageStore } from '@/stores/languageStore';
import { create } from 'zustand';
import { ConversationMessage } from '@/types';

const API_ORIGIN = (process.env.NEXT_PUBLIC_API_ORIGIN ?? process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8080').replace(/\/+$/, '');

interface AssistantState {
  sessionId: number | null;
  messages: ConversationMessage[];
  isListening: boolean;
  isThinking: boolean;
  isSpeaking: boolean;

  startListening: () => void;
  stopListening: () => void;
  sendMessage: (text: string, currentPoiId?: number, langCode?: string) => Promise<void>;
  clearConversation: () => Promise<void>;
}

export const useAssistantStore = create<AssistantState>((set, get) => ({
  sessionId: null,
  messages: [
    {
      id: 1,
      sessionId: 1,
      senderType: 'ASSISTANT',
      inputType: 'TEXT',
      content: 'Xin chào! Tôi là Trợ lý du lịch ảo của bạn. Hãy chạm vào micro hoặc gõ câu hỏi.',
      createdAt: new Date().toISOString(),
    },
  ],
  isListening: false,
  isThinking: false,
  isSpeaking: false,

  startListening: () => set({ isListening: true }),
  stopListening: () => set({ isListening: false }),

  sendMessage: async (text: string, currentPoiId?: number, langCode = useLanguageStore.getState().currentLang) => {
    if (!text.trim()) return;

    const userMsg: ConversationMessage = {
      id: Date.now(),
      sessionId: get().sessionId ?? 1,
      senderType: 'USER',
      inputType: 'VOICE',
      content: text,
      createdAt: new Date().toISOString(),
    };

    set((state) => ({
      messages: [...state.messages, userMsg],
      isThinking: true,
      isListening: false,
    }));

    try {
      let sessionId = get().sessionId;
      if (!sessionId) {
        const res = await fetch(`${API_ORIGIN}/api/v1/app/assistant/sessions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ deviceId: localStorage.getItem('seminar.visitor.device_id'), languageCode: langCode, currentPoiId }),
        });
        const data = await res.json();
        sessionId = data.id;
        set({ sessionId });
      }

      const res = await fetch(`${API_ORIGIN}/api/v1/app/assistant/sessions/${sessionId}/messages/stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
        body: JSON.stringify({ text, currentPoiId, languageCode: langCode }),
      });

      // placeholder assistant message that we fill while streaming
      const placeholderId = Date.now() + 1;
      set((state) => ({
        messages: [...state.messages, {
          id: placeholderId,
          sessionId: sessionId ?? 1,
          senderType: 'ASSISTANT',
          inputType: 'TEXT',
          content: '',
          createdAt: new Date().toISOString(),
        }],
        isThinking: false,
        isSpeaking: true,
      }));

      const reader = res.body?.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let fullText = '';
      let currentEvent = 'message';
      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\\n');
          buffer = lines.pop() ?? '';
          for (const line of lines) {
            if (line.startsWith('event:')) { currentEvent = line.slice(6).trim(); continue; }
            if (!line.startsWith('data:')) continue;
            const payload = line.slice(5).trim();
            if (!payload) continue;
            if (currentEvent === 'token') {
              fullText += payload;
              set((state) => ({
                messages: state.messages.map((m) => m.id === placeholderId ? { ...m, content: fullText } : m),
              }));
            } else if (currentEvent === 'done') {
              // final id
            }
            currentEvent = 'message';
          }
        }
      }

      set((state) => ({
        messages: state.messages.map((m) => m.id === placeholderId ? { ...m, content: fullText || m.content } : m),
        isSpeaking: true,
      }));

      if (typeof window !== 'undefined' && 'speechSynthesis' in window && fullText) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(fullText);
        utterance.rate = useSettingsStore.getState().ttsSpeed;
        utterance.lang = useLanguageStore.getState().languages.find((item) => item.code === langCode)?.localeTts ?? langCode;
        utterance.onend = () => set({ isSpeaking: false });
        utterance.onerror = () => set({ isSpeaking: false });
        window.speechSynthesis.speak(utterance);
      } else {
        setTimeout(() => set({ isSpeaking: false }), 2000);
      }
    } catch {
      set((state) => ({
        messages: [...state.messages, {
          id: Date.now() + 2,
          sessionId: get().sessionId ?? 1,
          senderType: 'ASSISTANT',
          inputType: 'TEXT',
          content: 'Không kết nối được trợ lý. Vui lòng thử lại.',
          createdAt: new Date().toISOString(),
        }],
        isThinking: false,
        isSpeaking: false,
      }));
    }
  },

  clearConversation: async () => {
    const sessionId = get().sessionId;
    if (sessionId) {
      try { await fetch(`${API_ORIGIN}/api/v1/app/assistant/sessions/${sessionId}`, { method: 'DELETE' }); } catch { /* ignore */ }
    }
    set({ sessionId: null, messages: [] });
  },
}));