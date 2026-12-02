import { requestCms } from './cms';

export interface AssistantStats {
  sessions: number;
  messages: number;
  userMessages: number;
  assistantMessages: number;
  languageDistribution: Record<string, number>;
}

export function getCmsAssistantStats(signal?: AbortSignal) {
  return requestCms<AssistantStats>('/assistant/stats', { signal });
}
export interface AssistantQuestion {
  text: string;
  count: number;
  languageCode: string | null;
  poiId: number | null;
  poiName: string | null;
}

export interface AssistantQuestionStats {
  items: AssistantQuestion[];
  byLanguage: Record<string, number>;
  byPoi: Record<string, number>;
}

export function getCmsAssistantQuestions(from?: string, to?: string, signal?: AbortSignal) {
  const query = new URLSearchParams();
  if (from) query.set('from', from);
  if (to) query.set('to', to);
  const qs = query.toString();
  return requestCms<AssistantQuestionStats>(`/assistant/questions${qs ? `?${qs}` : ''}`, { signal });
}
