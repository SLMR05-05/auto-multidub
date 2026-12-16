'use client';

import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  KeyRound,
  Loader2,
  Pencil,
  Plus,
  Server,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import {
  activateAiProvider,
  createAiProvider,
  deleteAiProvider,
  listAiProviders,
  testAiProvider,
  updateAiProvider,
  type AiProvider,
  type AiProviderInput,
  type AiProviderList,
  type AiProviderTestResult,
} from '@/services/cmsAiProviders';

const PRESETS = [
  { label: 'OpenAI', baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
  { label: 'OpenRouter', baseUrl: 'https://openrouter.ai/api/v1', model: 'openai/gpt-4o-mini' },
  { label: 'Groq', baseUrl: 'https://api.groq.com/openai/v1', model: 'llama-3.3-70b-versatile' },
  { label: 'DeepSeek', baseUrl: 'https://api.deepseek.com/v1', model: 'deepseek-chat' },
  {
    label: 'Gemini',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    model: 'gemini-2.0-flash',
  },
];

const EMPTY_FORM: AiProviderInput = {
  name: '',
  baseUrl: '',
  apiKey: '',
  model: '',
  temperature: 0.6,
  maxTokens: 700,
  enabled: true,
};

type TestState = AiProviderTestResult | 'loading';

export default function CmsAiProvidersPage() {
  const [data, setData] = useState<AiProviderList | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AiProvider | null>(null);
  const [form, setForm] = useState<AiProviderInput>(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [tests, setTests] = useState<Record<string, TestState>>({});

  async function load() {
    setLoading(true);
    setError('');
    try {
      setData(await listAiProviders());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không tải được danh sách provider.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setModalOpen(true);
  }

  function openEdit(provider: AiProvider) {
    setEditing(provider);
    setForm({
      name: provider.name,
      baseUrl: provider.baseUrl,
      apiKey: '',
      model: provider.model,
      temperature: provider.temperature,
      maxTokens: provider.maxTokens,
      enabled: provider.enabled,
    });
    setFormError('');
    setModalOpen(true);
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      if (editing) {
        await updateAiProvider(editing.id, form);
      } else {
        await createAiProvider(form);
      }
      setModalOpen(false);
      await load();
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'Lưu provider thất bại.');
    } finally {
      setSaving(false);
    }
  }

  async function remove(provider: AiProvider) {
    if (!confirm(`Xóa provider ${provider.name}?`)) return;
    try {
      await deleteAiProvider(provider.id);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Xóa provider thất bại.');
    }
  }

  async function activate(provider: AiProvider) {
    try {
      setData(await activateAiProvider(provider.id));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Kích hoạt provider thất bại.');
    }
  }

  async function runTest(provider: AiProvider) {
    setTests((prev) => ({ ...prev, [provider.id]: 'loading' }));
    try {
      const result = await testAiProvider(provider.id);
      setTests((prev) => ({ ...prev, [provider.id]: result }));
    } catch (e) {
      setTests((prev) => ({
        ...prev,
        [provider.id]: {
          ok: false,
          latencyMs: 0,
          message: e instanceof Error ? e.message : 'Test thất bại.',
        },
      }));
    }
  }

  return (
    <div className="max-w-full space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold text-slate-900">
            <Bot className="h-5 w-5 text-emerald-600" />
            Nhà cung cấp AI
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            Cấu hình model cho trợ lý du lịch. Chỉ một provider được kích hoạt.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="flex min-h-[44px] items-center gap-1.5 self-start rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700 active:scale-95"
        >
          <Plus className="h-4 w-4" />
          Thêm provider
        </button>
      </div>

      <div className="flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <p>
          API key được lưu dạng plaintext trong <code className="font-mono">config/ai-providers.json</code>.
          Không commit file này; chỉ ADMIN được truy cập trang và file.
        </p>
      </div>

      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}

      {loading ? (
        <p role="status" className="text-sm text-slate-600">Đang tải provider…</p>
      ) : !data || data.providers.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Server className="mx-auto h-8 w-8 text-slate-400" aria-hidden="true" />
          <h2 className="mt-3 text-sm font-semibold text-slate-900">Chưa có provider</h2>
          <p className="mx-auto mt-1 max-w-md text-xs text-slate-500">
            Thêm một endpoint OpenAI-compatible, dán API key, test kết nối rồi kích hoạt để bật trợ lý AI.
          </p>
          <button type="button" onClick={openCreate} className="btn-primary mt-4">
            <Plus className="h-4 w-4" />
            Thêm provider đầu tiên
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Provider</th>
                <th className="px-4 py-3">Endpoint / model</th>
                <th className="px-4 py-3">API key</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3 text-right">Hành động</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.providers.map((provider) => {
                const test = tests[provider.id];
                return (
                  <tr key={provider.id} className="align-top">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">{provider.name}</div>
                      <div className="mt-0.5 text-[11px] text-slate-500">
                        Cập nhật {formatDate(provider.updatedAt)}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="max-w-[260px] truncate font-mono text-[11px] text-slate-600" title={provider.baseUrl}>
                        {provider.baseUrl}
                      </div>
                      <span className="mt-1 inline-flex rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-700">
                        {provider.model}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-600">
                        <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                        {provider.apiKeyMasked}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {provider.active ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-1 font-semibold text-emerald-800">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Đang dùng
                        </span>
                      ) : provider.enabled ? (
                        <span className="rounded-full bg-slate-100 px-2 py-1 font-semibold text-slate-600">Sẵn sàng</span>
                      ) : (
                        <span className="rounded-full bg-slate-200 px-2 py-1 font-semibold text-slate-500">Tắt</span>
                      )}
                      {test && test !== 'loading' && (
                        <div
                          role="status"
                          className={`mt-2 max-w-[220px] text-[11px] leading-relaxed ${test.ok ? 'text-emerald-700' : 'text-red-700'}`}
                          title={test.message}
                        >
                          {test.ok ? `OK · ${test.latencyMs} ms` : `Lỗi: ${test.message}`}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => void runTest(provider)}
                          disabled={test === 'loading'}
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1.5 font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
                        >
                          {test === 'loading' ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                          ) : (
                            <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          Test
                        </button>
                        {!provider.active && (
                          <button
                            type="button"
                            onClick={() => void activate(provider)}
                            disabled={!provider.enabled}
                            className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-emerald-300 px-2.5 py-1.5 font-semibold text-emerald-700 transition hover:bg-emerald-50 disabled:opacity-40"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Kích hoạt
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEdit(provider)}
                          aria-label={`Sửa ${provider.name}`}
                          className="grid h-9 w-9 place-items-center rounded-lg border border-slate-300 text-slate-600 transition hover:bg-slate-50"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void remove(provider)}
                          aria-label={`Xóa ${provider.name}`}
                          className="grid h-9 w-9 place-items-center rounded-lg border border-rose-200 text-rose-600 transition hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/50 p-4" role="presentation">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ai-provider-modal-title"
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-xl"
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h2 id="ai-provider-modal-title" className="text-base font-bold text-slate-900">
                  {editing ? 'Sửa provider' : 'Thêm provider'}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">OpenAI-compatible endpoint.</p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Đóng"
                className="grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {!editing && (
              <div className="mb-4 flex flex-wrap gap-1.5">
                {PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setForm((prev) => ({
                      ...prev,
                      baseUrl: preset.baseUrl,
                      model: preset.model,
                      name: prev.name || preset.label,
                    }))}
                    className="rounded-full border border-slate-300 px-2.5 py-1 text-[11px] font-semibold text-slate-600 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            )}

            <form onSubmit={submit} className="space-y-3">
              <Field label="Tên hiển thị" htmlFor="provider-name">
                <input
                  id="provider-name"
                  required
                  maxLength={100}
                  value={form.name}
                  onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                  className="field"
                  placeholder="OpenAI"
                />
              </Field>

              <Field label="Base URL" htmlFor="provider-base-url">
                <input
                  id="provider-base-url"
                  required
                  value={form.baseUrl}
                  onChange={(e) => setForm((prev) => ({ ...prev, baseUrl: e.target.value }))}
                  className="field font-mono text-xs"
                  placeholder="https://api.openai.com/v1"
                />
              </Field>

              <Field label="Model" htmlFor="provider-model">
                <input
                  id="provider-model"
                  required
                  maxLength={120}
                  value={form.model}
                  onChange={(e) => setForm((prev) => ({ ...prev, model: e.target.value }))}
                  className="field font-mono text-xs"
                  placeholder="gpt-4o-mini"
                />
              </Field>

              <Field
                label="API key"
                htmlFor="provider-api-key"
                hint={editing ? 'Để trống để giữ khóa hiện tại.' : undefined}
              >
                <input
                  id="provider-api-key"
                  type="password"
                  autoComplete="off"
                  required={!editing}
                  value={form.apiKey ?? ''}
                  onChange={(e) => setForm((prev) => ({ ...prev, apiKey: e.target.value }))}
                  className="field font-mono text-xs"
                  placeholder={editing ? '••••••••' : 'sk-...'}
                />
              </Field>

              <div className="grid grid-cols-2 gap-3">
                <Field label="Temperature" htmlFor="provider-temperature">
                  <input
                    id="provider-temperature"
                    type="number"
                    min={0}
                    max={2}
                    step={0.1}
                    value={form.temperature}
                    onChange={(e) => setForm((prev) => ({ ...prev, temperature: Number(e.target.value) }))}
                    className="field"
                  />
                </Field>
                <Field label="Max tokens" htmlFor="provider-max-tokens">
                  <input
                    id="provider-max-tokens"
                    type="number"
                    min={64}
                    max={4096}
                    step={1}
                    value={form.maxTokens}
                    onChange={(e) => setForm((prev) => ({ ...prev, maxTokens: Number(e.target.value) }))}
                    className="field"
                  />
                </Field>
              </div>

              <label className="flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 px-3 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={form.enabled}
                  onChange={(e) => setForm((prev) => ({ ...prev, enabled: e.target.checked }))}
                  className="h-4 w-4 accent-emerald-600"
                />
                Bật provider này
              </label>

              {formError && <p role="alert" className="text-sm text-red-700">{formError}</p>}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="btn-secondary min-h-[44px]"
                >
                  Hủy
                </button>
                <button type="submit" disabled={saving} className="btn-primary min-h-[44px]">
                  {saving ? 'Đang lưu…' : editing ? 'Lưu thay đổi' : 'Tạo provider'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function Field({ label, htmlFor, hint, children }: {
  label: string;
  htmlFor: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="field-label">{label}</label>
      {children}
      {hint && <p className="mt-1 text-[11px] text-slate-500">{hint}</p>}
    </div>
  );
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString('vi-VN');
}
