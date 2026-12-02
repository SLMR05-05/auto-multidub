import { requestCms } from './cms';

export interface AuditLogEntry {
  id: number;
  actorId: number | null;
  actorEmail: string | null;
  action: string;
  entityType: string;
  entityId: string | number | null;
  beforeData: string | null;
  afterData: string | null;
  createdAt: string;
}

export interface AuditLogPage {
  content: AuditLogEntry[];
  totalPages: number;
  totalElements: number;
}

export function listCmsAuditLogs(params: {
  actor?: string;
  entityType?: string;
  action?: string;
  from?: string;
  to?: string;
  page?: number;
  size?: number;
}, signal?: AbortSignal) {
  const query = new URLSearchParams();
  if (params.actor) query.set('actor', params.actor);
  if (params.entityType) query.set('entityType', params.entityType);
  if (params.action) query.set('action', params.action);
  if (params.from) query.set('from', params.from);
  if (params.to) query.set('to', params.to);
  if (params.page !== undefined) query.set('page', String(params.page));
  if (params.size !== undefined) query.set('size', String(params.size));
  const qs = query.toString();
  return requestCms<AuditLogPage>(`/audit-logs${qs ? `?${qs}` : ''}`, { signal });
}