import { requestCms } from './cms';

export interface AiProvider {
  id: string;
  name: string;
  baseUrl: string;
  model: string;
  apiKeyMasked: string;
  temperature: number;
  maxTokens: number;
  enabled: boolean;
  active: boolean;
  updatedAt: string;
}

export interface AiProviderList {
  activeId: string | null;
  providers: AiProvider[];
}

export interface AiProviderInput {
  name: string;
  baseUrl: string;
  apiKey?: string;
  model: string;
  temperature: number;
  maxTokens: number;
  enabled: boolean;
}

export interface AiProviderTestResult {
  ok: boolean;
  latencyMs: number;
  message: string;
}

export function listAiProviders(signal?: AbortSignal) {
  return requestCms<AiProviderList>('/ai-providers', { signal });
}

export function createAiProvider(input: AiProviderInput) {
  return requestCms<AiProvider>('/ai-providers', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateAiProvider(id: string, input: AiProviderInput) {
  return requestCms<AiProvider>(`/ai-providers/${id}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

export function deleteAiProvider(id: string) {
  return requestCms<void>(`/ai-providers/${id}`, { method: 'DELETE' });
}

export function activateAiProvider(id: string) {
  return requestCms<AiProviderList>(`/ai-providers/${id}/activate`, { method: 'POST' });
}

export function testAiProvider(id: string) {
  return requestCms<AiProviderTestResult>(`/ai-providers/${id}/test`, { method: 'POST' });
}
