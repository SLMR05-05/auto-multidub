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