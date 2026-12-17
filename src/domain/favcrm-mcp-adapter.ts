import type { HostCall, Section } from "../bridge/services";
import type {
  CampaignAudienceExclusions,
  CampaignChannel,
  CampaignDeliveryStats,
  CampaignDetail,
  CampaignRecipientSource,
  CampaignStatus,
  CampaignSummary,
  CampaignValidationResult,
  ConnectionResolution,
  CreateCampaignInput,
  CreateSegmentInput,
  CreateTemplateInput,
  CustomerSegment,
  McpConnectionSummary,
  SegmentCondition,
  SegmentCriteria,
  SegmentMember,
  SegmentType,
  TemplateCategory,
  TemplateStatus,
  UpdateCampaignInput,
  UpdateSegmentInput,
  WhatsAppTemplate,
  WriteOutcome,
} from "./types";

export const FAVCRM_PUBLIC_MCP_ENDPOINT = "https://api.favcrm.io/mcp/oauth";
export const FAVCRM_CONNECTION_NAME = "FavCRM";
export const FAVCRM_CAMPAIGNS_READ_SCOPES = ["campaigns:read", "crm:read"] as const;
export const FAVCRM_CAMPAIGNS_SCOPES = [
  "campaigns:read",
  "campaigns:write",
  "crm:read",
  "crm:write",
] as const;

let keySeq = 0;
export function nextIdempotencyKey(prefix = "cmp"): string {
  keySeq += 1;
  const g = typeof globalThis !== "undefined" ? globalThis : undefined;
  const uuid =
    g && typeof g.crypto?.randomUUID === "function"
      ? g.crypto.randomUUID()
      : `${Date.now().toString(36)}-${keySeq}`;
  return `${prefix}-${uuid}`;
}

function activeScopes(connection: McpConnectionSummary | null): string[] {
  if (!connection || connection.status !== "active") return [];
  return Array.isArray(connection.oauth_scopes) ? connection.oauth_scopes : [];
}

export function hasCampaignsReadScope(connection: McpConnectionSummary | null): boolean {
  return activeScopes(connection).includes("campaigns:read");
}

export function hasCampaignsWriteScope(connection: McpConnectionSummary | null): boolean {
  return activeScopes(connection).includes("campaigns:write");
}

export function hasCrmReadScope(connection: McpConnectionSummary | null): boolean {
  return activeScopes(connection).includes("crm:read");
}

export function hasCrmWriteScope(connection: McpConnectionSummary | null): boolean {
  return activeScopes(connection).includes("crm:write");
}

export function hasAnyReadScope(connection: McpConnectionSummary | null): boolean {
  return hasCampaignsReadScope(connection) || hasCrmReadScope(connection);
}

export function hasFullWriteScopes(connection: McpConnectionSummary | null): boolean {
  return hasCampaignsWriteScope(connection) && hasCrmWriteScope(connection);
}

export function isModuleDisabledError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err ?? "");
  return /module.*disabled|campaign.*disabled|segment.*disabled|MODULE_DISABLED|not enabled|403|forbidden|insufficient.*scope/i.test(
    msg,
  );
}

function asRecord(v: unknown): Record<string, unknown> | null {
  return typeof v === "object" && v !== null && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : null;
}

function asString(v: unknown, fallback = ""): string {
  return typeof v === "string" ? v : v === null || v === undefined ? fallback : String(v);
}

function asNullableString(v: unknown): string | null {
  return typeof v === "string" && v.trim().length > 0 ? v.trim() : null;
}

function asNumber(v: unknown, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function asNullableNumber(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export function unwrapMcpToolResult(response: unknown): Record<string, unknown> {
  const root = asRecord(response);
  const result = asRecord(root?.result) ?? root;
  if (!result) throw new Error("Empty provider response");
  if (result.is_error === true || root?.is_error === true) {
    const content = Array.isArray(result.content) ? result.content : [];
    const text = content
      .map((item) => asRecord(item)?.text)
      .filter((t): t is string => typeof t === "string")
      .join(" ");
    throw new Error(text || "External provider returned an error");
  }
  const structured = asRecord(result.structured_content);
  if (structured) return structured;
  const content = Array.isArray(result.content) ? result.content : [];
  for (const item of content) {
    const entry = asRecord(item);
    if (entry && typeof entry.text === "string") {
      try {
        const parsed = JSON.parse(entry.text) as unknown;
        const obj = asRecord(parsed);
        if (obj) return obj;
        if (Array.isArray(parsed)) return { items: parsed };
      } catch {
        // ignore non-JSON text blocks
      }
    }
  }
  return result;
}

function extractArray(unwrapped: Record<string, unknown>, ...keys: string[]): unknown[] {
  if (Array.isArray(unwrapped.items)) return unwrapped.items;
  if (Array.isArray(unwrapped.data)) return unwrapped.data;
  const dataObj = asRecord(unwrapped.data);
  if (dataObj && Array.isArray(dataObj.items)) return dataObj.items;
  for (const k of keys) {
    if (dataObj && Array.isArray(dataObj[k])) return dataObj[k] as unknown[];
    if (Array.isArray(unwrapped[k])) return unwrapped[k] as unknown[];
  }
  return [];
}

function extractObject(unwrapped: Record<string, unknown>): Record<string, unknown> {
  return asRecord(unwrapped.data) ?? unwrapped;
}

function extractPendingApproval(unwrapped: Record<string, unknown>): {
  pending: boolean;
  approvalId: string | null;
  message: string | null;
} {
  const data = extractObject(unwrapped);
  const status = asString(data.status ?? unwrapped.status, "").toLowerCase();
  const approvalId = asNullableString(
    data.approvalId ??
      data.approval_id ??
      data.actionApprovalId ??
      unwrapped.approvalId ??
      unwrapped.approval_id,
  );
  const message = asNullableString(data.message ?? unwrapped.message ?? data.summary);
  return {
    pending:
      status === "pending_approval" ||
      status === "pending_review" ||
      unwrapped.pendingApproval === true ||
      Boolean(approvalId && status !== "executed" && status !== "completed"),
    approvalId,
    message,
  };
}

function normalizeChannel(raw: unknown): CampaignChannel {
  const s = asString(raw, "email").toLowerCase();
  if (s === "sms" || s === "whatsapp" || s === "push") return s;
  return "email";
}

function normalizeCampaignStatus(raw: unknown): CampaignStatus {
  const s = asString(raw, "DRAFT").toUpperCase();
  if (
    s === "SCHEDULED" ||
    s === "SENDING" ||
    s === "SENT" ||
    s === "PARTIALLY_SENT" ||
    s === "PAUSED" ||
    s === "CANCELLED" ||
    s === "FAILED"
  ) {
    return s;
  }
  return "DRAFT";
}

function normalizeRecipientSource(raw: unknown): CampaignRecipientSource {
  const s = asString(raw, "all").toLowerCase();
  if (s === "segment" || s === "individual" || s === "csv" || s === "list") return s;
  return "all";
}

function mapDeliveryStats(raw: unknown): CampaignDeliveryStats {
  const r = asRecord(raw) ?? {};
  return {
    sent: asNumber(r.sent, 0),
    delivered: asNumber(r.delivered, 0),
    read: asNumber(r.read, 0),
    opened: asNumber(r.opened, 0),
    clicked: asNumber(r.clicked, 0),
    bounced: asNumber(r.bounced, 0),
    failed: asNumber(r.failed, 0),
    pending: asNumber(r.pending, 0),
    total: asNumber(r.total, 0),
  };
}

function mapExclusions(raw: unknown): CampaignAudienceExclusions {
  const r = asRecord(raw) ?? {};
  const accountIds = Array.isArray(r.accountIds)
    ? r.accountIds.filter((x): x is string => typeof x === "string" && x.trim().length > 0)
    : [];
  const campaignIds = Array.isArray(r.campaignIds)
    ? r.campaignIds.filter((x): x is string => typeof x === "string" && x.trim().length > 0)
    : [];
  return { accountIds, campaignIds };
}

function mapCampaignSummary(raw: unknown): CampaignSummary | null {
  const r = asRecord(raw);
  const id = asNullableString(r?.id ?? r?.campaignId);
  if (!r || !id) return null;
  return {
    id,
    name: asString(r.name, `Campaign ${id}`),
    channel: normalizeChannel(r.channel),
    status: normalizeCampaignStatus(r.status),
    recipientCount: asNumber(r.recipientCount ?? r.recipient_count, 0),
    scheduledAt: asNullableString(r.scheduledAt ?? r.scheduled_at),
    sentAt: asNullableString(r.sentAt ?? r.sent_at),
    createdAt: asString(r.createdAt ?? r.created_at, ""),
    estimatedCost: asNullableNumber(r.estimatedCost ?? r.estimated_cost),
    actualCost: asNullableNumber(r.actualCost ?? r.actual_cost),
    deliveryStats: mapDeliveryStats(r.deliveryStats ?? r.delivery_stats),
  };
}

function mapCampaignDetail(raw: unknown): CampaignDetail | null {
  const base = mapCampaignSummary(raw);
  const r = asRecord(raw);
  if (!base || !r) return null;
  const channelConfig = asRecord(r.channelConfig ?? r.channel_config);
  const exclusionsRaw = r.audienceExclusions ?? r.audience_exclusions ?? channelConfig?.audienceExclusions;
  const recipientIds = Array.isArray(r.recipientIds ?? r.recipient_ids)
    ? ((r.recipientIds ?? r.recipient_ids) as unknown[]).filter(
        (x): x is string => typeof x === "string",
      )
    : [];
  const total = base.deliveryStats.total;
  const deliveryRate =
    asNullableNumber(r.deliveryRate) ??
    (total > 0 ? Math.round((base.deliveryStats.delivered / total) * 100) : null);
  const openRate =
    asNullableNumber(r.openRate) ??
    (total > 0 ? Math.round((base.deliveryStats.opened / total) * 100) : null);
  return {
    ...base,
    recipientSource: normalizeRecipientSource(r.recipientSource ?? r.recipient_source),
    segmentId: asNullableString(r.segmentId ?? r.segment_id),
    recipientIds,
    audienceExclusions: mapExclusions(exclusionsRaw),
    channelConfig,
    errorMessage: asNullableString(r.errorMessage ?? r.error_message),
    deliveryRate,
    openRate,
    updatedAt: asNullableString(r.updatedAt ?? r.updated_at),
  };
}

function normalizeSegmentType(raw: unknown): SegmentType {
  return asString(raw, "DYNAMIC").toUpperCase() === "STATIC" ? "STATIC" : "DYNAMIC";
}

function mapCriteria(raw: unknown): SegmentCriteria | null {
  const r = asRecord(raw);
  if (!r) return null;
  const op = asString(r.operator, "AND").toUpperCase() === "OR" ? "OR" : "AND";
  const rawConds = Array.isArray(r.conditions) ? r.conditions : [];
  const conditions: SegmentCondition[] = rawConds
    .map((c) => asRecord(c))
    .filter((c): c is Record<string, unknown> => c !== null && typeof c.type === "string")
    .map((c) => ({
      type: asString(c.type),
      operator: asString(c.operator, "GT"),
      ...(c.threshold !== undefined ? { threshold: asNumber(c.threshold) } : {}),
      ...(c.days !== undefined ? { days: asNumber(c.days) } : {}),
      ...(c.value !== undefined
        ? { value: c.value as string | number | boolean | null }
        : {}),
      ...(Array.isArray(c.values)
        ? { values: c.values as Array<string | number | boolean> }
        : {}),
      ...(typeof c.definitionId === "string" ? { definitionId: c.definitionId } : {}),
      ...(typeof c.fieldName === "string" ? { fieldName: c.fieldName } : {}),
      ...(typeof c.fieldType === "string" ? { fieldType: c.fieldType } : {}),
    }));
  return { operator: op, conditions };
}

function mapSegment(raw: unknown): CustomerSegment | null {
  const r = asRecord(raw);
  const id = asNullableString(r?.id ?? r?.segmentId);
  if (!r || !id) return null;
  return {
    id,
    name: asString(r.name, `Segment ${id}`),
    description: asNullableString(r.description),
    segmentType: normalizeSegmentType(r.segmentType ?? r.segment_type),
    criteria: mapCriteria(r.criteria),
    memberCount: asNumber(r.memberCount ?? r.member_count, 0),
    color: asNullableString(r.color),
    createdAt: asString(r.createdAt ?? r.created_at, ""),
    updatedAt: asNullableString(r.updatedAt ?? r.updated_at),
  };
}

function mapSegmentMember(raw: unknown): SegmentMember | null {
  const r = asRecord(raw);
  const id = asNullableString(r?.id ?? r?.accountId ?? r?.account_id);
  if (!r || !id) return null;
  return {
    id,
    name: asString(r.name ?? r.displayName, id),
    email: asNullableString(r.email),
    phone: asNullableString(r.phone),
    totalSpendings: asNullableString(r.totalSpendings ?? r.total_spendings),
    points: asNullableNumber(r.points),
  };
}

function normalizeTemplateCategory(raw: unknown): TemplateCategory {
  const s = asString(raw, "MARKETING").toUpperCase();
  if (s === "UTILITY" || s === "AUTHENTICATION") return s;
  return "MARKETING";
}

function normalizeTemplateStatus(raw: unknown): TemplateStatus {
  const s = asString(raw, "PENDING").toUpperCase();
  if (s === "APPROVED" || s === "REJECTED" || s === "PAUSED" || s === "DISABLED") return s;
  return "PENDING";
}

function mapTemplate(raw: unknown): WhatsAppTemplate | null {
  const r = asRecord(raw);
  const id = asNullableString(r?.id ?? r?.templateId);
  if (!r || !id) return null;
  return {
    id,
    name: asString(r.name, asString(r.templateName, id)),
    templateName: asString(r.templateName ?? r.template_name ?? r.name, id),
    category: normalizeTemplateCategory(r.category),
    language: asString(r.language, "en_US"),
    status: normalizeTemplateStatus(r.status),
    body: asString(r.body, ""),
    createdAt: asString(r.createdAt ?? r.created_at, ""),
  };
}

export function resolveFavCrmConnection(
  connections: readonly McpConnectionSummary[],
): ConnectionResolution {
  const normalized = connections.filter((c) => {
    const endpoint = String(c.endpoint_url ?? "").replace(/\/+$/, "");
    return endpoint === FAVCRM_PUBLIC_MCP_ENDPOINT;
  });
  if (normalized.length === 0) {
    return { state: "unconnected", connection: null };
  }
  const active = normalized.filter((c) => c.status === "active");
  if (active.length > 1) {
    return {
      state: "ambiguous",
      connection: active[0] ?? null,
      message: "Multiple active provider connectors match this workspace.",
    };
  }
  if (active.length === 1) {
    const conn = active[0];
    if (!hasAnyReadScope(conn)) {
      return { state: "needs_reauth", connection: conn };
    }
    return { state: "connected", connection: conn };
  }
  return { state: "needs_reauth", connection: normalized[0] ?? null };
}

export function filterCampaigns(
  campaigns: readonly CampaignSummary[],
  search: string,
  channelFilter: "all" | CampaignChannel,
): CampaignSummary[] {
  const q = search.trim().toLowerCase();
  return campaigns.filter((c) => {
    if (channelFilter !== "all" && c.channel !== channelFilter) return false;
    if (!q) return true;
    return c.name.toLowerCase().includes(q) || c.id.toLowerCase().includes(q);
  });
}

export function filterSegments(
  segments: readonly CustomerSegment[],
  search: string,
  typeFilter: "all" | SegmentType,
): CustomerSegment[] {
  const q = search.trim().toLowerCase();
  return segments.filter((s) => {
    if (typeFilter !== "all" && s.segmentType !== typeFilter) return false;
    if (!q) return true;
    return (
      s.name.toLowerCase().includes(q) ||
      s.id.toLowerCase().includes(q) ||
      (s.description ?? "").toLowerCase().includes(q)
    );
  });
}

export function filterTemplates(
  templates: readonly WhatsAppTemplate[],
  search: string,
  statusFilter: "all" | TemplateStatus,
): WhatsAppTemplate[] {
  const q = search.trim().toLowerCase();
  return templates.filter((t) => {
    if (statusFilter !== "all" && t.status !== statusFilter) return false;
    if (!q) return true;
    return (
      t.name.toLowerCase().includes(q) ||
      t.templateName.toLowerCase().includes(q) ||
      t.body.toLowerCase().includes(q)
    );
  });
}

export function extractTemplatePlaceholders(body: string): string[] {
  const seen = new Set<string>();
  const matches = body.match(/\{\{\d+\}\}/g) ?? [];
  for (const m of matches) seen.add(m);
  return [...seen];
}

export type ConnectionTarget = { id: string; revision?: number };

export function createFavcrmMcpAdapter(call: HostCall) {
  const runRead = async (
    target: ConnectionTarget,
    toolName: string,
    args: Record<string, unknown> = {},
  ): Promise<Record<string, unknown>> => {
    const raw = await call(
      "mcp.call",
      {
        connection_id: target.id,
        tool_name: "execute_tool",
        arguments: { toolName, arguments: args },
        ...(target.revision !== undefined ? { expected_revision: target.revision } : {}),
      },
      { keepAliveOnForbidden: true },
    );
    return unwrapMcpToolResult(raw);
  };

  const runWrite = async (
    target: ConnectionTarget,
    toolName: string,
    args: Record<string, unknown>,
    idempotencyPrefix: string,
  ): Promise<Record<string, unknown>> => {
    const idempotencyKey = nextIdempotencyKey(idempotencyPrefix);
    const raw = await call(
      "mcp.write",
      {
        connection_id: target.id,
        tool_name: "request_action",
        arguments: { toolName, arguments: args, idempotencyKey },
        ...(target.revision !== undefined ? { expected_revision: target.revision } : {}),
        idempotency_key: idempotencyKey,
      },
      { keepAliveOnForbidden: true },
    );
    return unwrapMcpToolResult(raw);
  };

  return {
    async listConnections(): Promise<ConnectionResolution> {
      try {
        const res = asRecord(
          await call(
            "mcp.connections.list",
            { endpoint_url: FAVCRM_PUBLIC_MCP_ENDPOINT },
            { keepAliveOnForbidden: true },
          ),
        );
        const rows = Array.isArray(res?.connections)
          ? (res.connections as McpConnectionSummary[])
          : [];
        return resolveFavCrmConnection(rows);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Could not check external connections.";
        return { state: "refused", connection: null, message: msg };
      }
    },

    /**
     * Intentionally omit connection_id when requesting required_scopes so
     * Cadence starts a clean OAuth step-up consent rather than reusing an old token.
     */
    async startConnect(section: Section, writeScopes = false, _connectionId?: string | null) {
      const scopes = writeScopes
        ? [...FAVCRM_CAMPAIGNS_SCOPES]
        : [...FAVCRM_CAMPAIGNS_READ_SCOPES];
      return await call(
        "mcp.connect",
        {
          endpoint_url: FAVCRM_PUBLIC_MCP_ENDPOINT,
          name: FAVCRM_CONNECTION_NAME,
          required_scopes: scopes,
          section,
        },
        { keepAliveOnForbidden: true },
      );
    },

    async listCampaigns(
      conn: ConnectionTarget,
      params: { channel?: CampaignChannel; search?: string; limit?: number } = {},
    ): Promise<{ items: CampaignSummary[]; total: number }> {
      const unwrapped = await runRead(conn, "list_campaigns", {
        ...(params.channel ? { channel: params.channel } : {}),
        ...(params.search?.trim() ? { search: params.search.trim() } : {}),
        limit: params.limit ?? 50,
      });
      const items = extractArray(unwrapped, "campaigns", "items", "rows")
        .map(mapCampaignSummary)
        .filter((c): c is CampaignSummary => c !== null);
      const rootObj = extractObject(unwrapped);
      return { items, total: asNumber(rootObj.total ?? unwrapped.total, items.length) };
    },

    async getCampaign(conn: ConnectionTarget, campaignId: string): Promise<CampaignDetail | null> {
      const unwrapped = await runRead(conn, "get_campaign", { campaignId });
      return mapCampaignDetail(extractObject(unwrapped));
    },

    async validateCampaign(
      conn: ConnectionTarget,
      campaignId: string,
    ): Promise<CampaignValidationResult | null> {
      const unwrapped = await runRead(conn, "validate_campaign", { campaignId });
      const data = extractObject(unwrapped);
      if (!data || Object.keys(data).length === 0) return null;
      const prev = asRecord(data.preview);
      return {
        valid: data.valid === true,
        recipientCount: asNumber(data.recipientCount ?? data.recipient_count, 0),
        errors: Array.isArray(data.errors)
          ? data.errors.filter((e): e is string => typeof e === "string")
          : [],
        preview: prev
          ? {
              recipientName: asNullableString(prev.recipientName),
              recipient: asNullableString(prev.recipient),
              subject: asNullableString(prev.subject),
              htmlBody: asNullableString(prev.htmlBody),
              plainTextBody: asNullableString(prev.plainTextBody),
              body: asNullableString(prev.body),
            }
          : null,
      };
    },

    /**
     * Always creates campaigns strictly in DRAFT mode without scheduledAt to honor
     * FavCRM OAuth draft-only autonomy guardrails.
     */
    async createCampaign(
      conn: ConnectionTarget,
      input: CreateCampaignInput,
    ): Promise<WriteOutcome<{ id: string }>> {
      const unwrapped = await runWrite(
        conn,
        "create_campaign",
        {
          name: input.name.trim(),
          channel: input.channel,
          status: "DRAFT",
          ...(input.recipientSource ? { recipientSource: input.recipientSource } : {}),
          ...(input.segmentId !== undefined ? { segmentId: input.segmentId } : {}),
          ...(input.recipientIds?.length ? { recipientIds: input.recipientIds } : {}),
          ...(input.audienceExclusions
            ? {
                audienceExclusions: {
                  accountIds: input.audienceExclusions.accountIds ?? [],
                  campaignIds: input.audienceExclusions.campaignIds ?? [],
                },
              }
            : {}),
          ...(input.channelConfig ? { channelConfig: input.channelConfig } : {}),
        },
        "cmp-create",
      );
      const approval = extractPendingApproval(unwrapped);
      const data = extractObject(unwrapped);
      return {
        ok: true,
        pendingApproval: approval.pending,
        approvalId: approval.approvalId,
        message: approval.message,
        data: { id: asString(data.id ?? data.campaignId, "") },
      };
    },

    /**
     * OAuth updates never set non-DRAFT status or scheduledAt.
     */
    async updateCampaign(
      conn: ConnectionTarget,
      input: UpdateCampaignInput,
    ): Promise<WriteOutcome<{ campaignId: string; updated: boolean }>> {
      const unwrapped = await runWrite(
        conn,
        "update_campaign",
        {
          campaignId: input.campaignId,
          status: "DRAFT",
          ...(input.name !== undefined ? { name: input.name.trim() } : {}),
          ...(input.recipientSource !== undefined
            ? { recipientSource: input.recipientSource }
            : {}),
          ...(input.segmentId !== undefined ? { segmentId: input.segmentId } : {}),
          ...(input.recipientIds !== undefined ? { recipientIds: input.recipientIds } : {}),
          ...(input.audienceExclusions !== undefined
            ? {
                audienceExclusions: {
                  accountIds: input.audienceExclusions.accountIds ?? [],
                  campaignIds: input.audienceExclusions.campaignIds ?? [],
                },
              }
            : {}),
          ...(input.channelConfig !== undefined ? { channelConfig: input.channelConfig } : {}),
        },
        "cmp-upd",
      );
      const approval = extractPendingApproval(unwrapped);
      const data = extractObject(unwrapped);
      return {
        ok: true,
        pendingApproval: approval.pending,
        approvalId: approval.approvalId,
        message: approval.message,
        data: {
          campaignId: asString(data.campaignId ?? input.campaignId, input.campaignId),
          updated: data.updated !== false,
        },
      };
    },

    async listSegments(
      conn: ConnectionTarget,
      params: { search?: string; limit?: number } = {},
    ): Promise<CustomerSegment[]> {
      const unwrapped = await runRead(conn, "list_segments", {
        ...(params.search?.trim() ? { search: params.search.trim() } : {}),
        limit: params.limit ?? 50,
      });
      return extractArray(unwrapped, "segments", "items", "rows")
        .map(mapSegment)
        .filter((s): s is CustomerSegment => s !== null);
    },

    async getSegment(conn: ConnectionTarget, segmentId: string): Promise<CustomerSegment | null> {
      const unwrapped = await runRead(conn, "get_segment", { segmentId });
      return mapSegment(extractObject(unwrapped));
    },

    async getSegmentMembers(
      conn: ConnectionTarget,
      segmentId: string,
      limit = 20,
    ): Promise<{ items: SegmentMember[]; total: number }> {
      const unwrapped = await runRead(conn, "get_segment_members", { segmentId, limit });
      const items = extractArray(unwrapped, "members", "items", "rows")
        .map(mapSegmentMember)
        .filter((m): m is SegmentMember => m !== null);
      const rootObj = extractObject(unwrapped);
      return { items, total: asNumber(rootObj.total ?? unwrapped.total, items.length) };
    },

    async previewSegmentCount(
      conn: ConnectionTarget,
      criteria: SegmentCriteria | null | undefined,
    ): Promise<number> {
      const unwrapped = await runRead(conn, "preview_segment_count", {
        criteria: criteria ?? null,
      });
      const data = extractObject(unwrapped);
      return asNumber(data.count ?? unwrapped.count, 0);
    },

    async createSegment(
      conn: ConnectionTarget,
      input: CreateSegmentInput,
    ): Promise<WriteOutcome<CustomerSegment | Record<string, unknown>>> {
      const unwrapped = await runWrite(
        conn,
        "create_segment",
        {
          name: input.name.trim(),
          ...(input.description?.trim() ? { description: input.description.trim() } : {}),
          ...(input.segmentType ? { segmentType: input.segmentType } : {}),
          ...(input.criteria ? { criteria: input.criteria } : {}),
        },
        "seg-create",
      );
      const approval = extractPendingApproval(unwrapped);
      const data = extractObject(unwrapped);
      return {
        ok: true,
        pendingApproval: approval.pending,
        approvalId: approval.approvalId,
        message: approval.message,
        data: mapSegment(data) ?? data,
      };
    },

    async updateSegment(
      conn: ConnectionTarget,
      input: UpdateSegmentInput,
    ): Promise<WriteOutcome<{ id: string }>> {
      const unwrapped = await runWrite(
        conn,
        "update_segment",
        {
          segmentId: input.segmentId,
          ...(input.name !== undefined ? { name: input.name.trim() } : {}),
          ...(input.description !== undefined ? { description: input.description.trim() } : {}),
          ...(input.segmentType !== undefined ? { segmentType: input.segmentType } : {}),
          ...(input.criteria !== undefined ? { criteria: input.criteria } : {}),
        },
        "seg-upd",
      );
      const approval = extractPendingApproval(unwrapped);
      const data = extractObject(unwrapped);
      return {
        ok: true,
        pendingApproval: approval.pending,
        approvalId: approval.approvalId,
        message: approval.message,
        data: { id: asString(data.id ?? input.segmentId, input.segmentId) },
      };
    },

    async setSegmentMembers(
      conn: ConnectionTarget,
      segmentId: string,
      accountIds: readonly string[],
    ): Promise<WriteOutcome<{ id: string; count: number }>> {
      const unwrapped = await runWrite(
        conn,
        "set_segment_members",
        { segmentId, accountIds: [...accountIds] },
        "seg-members",
      );
      const approval = extractPendingApproval(unwrapped);
      const data = extractObject(unwrapped);
      return {
        ok: true,
        pendingApproval: approval.pending,
        approvalId: approval.approvalId,
        message: approval.message,
        data: {
          id: asString(data.id ?? segmentId, segmentId),
          count: asNumber(data.count, accountIds.length),
        },
      };
    },

    async deleteSegment(
      conn: ConnectionTarget,
      segmentId: string,
    ): Promise<WriteOutcome<{ id: string; deleted: boolean }>> {
      const unwrapped = await runWrite(conn, "delete_segment", { segmentId }, "seg-del");
      const approval = extractPendingApproval(unwrapped);
      const data = extractObject(unwrapped);
      return {
        ok: true,
        pendingApproval: approval.pending,
        approvalId: approval.approvalId,
        message: approval.message,
        data: {
          id: asString(data.id ?? segmentId, segmentId),
          deleted: data.deleted !== false,
        },
      };
    },

    async listTemplates(
      conn: ConnectionTarget,
      limit = 50,
    ): Promise<WhatsAppTemplate[]> {
      const unwrapped = await runRead(conn, "list_templates", { limit });
      return extractArray(unwrapped, "templates", "items", "rows")
        .map(mapTemplate)
        .filter((t): t is WhatsAppTemplate => t !== null);
    },

    async createTemplate(
      conn: ConnectionTarget,
      input: CreateTemplateInput,
    ): Promise<WriteOutcome<{ id: string; templateName: string; status: TemplateStatus }>> {
      const unwrapped = await runWrite(
        conn,
        "create_template",
        {
          name: input.name.trim(),
          category: input.category,
          message: input.message,
          ...(input.language?.trim() ? { language: input.language.trim() } : {}),
          ...(input.headerText?.trim() ? { headerText: input.headerText.trim() } : {}),
          ...(input.footer?.trim() ? { footer: input.footer.trim() } : {}),
          ...(input.variableSamples && Object.keys(input.variableSamples).length > 0
            ? { variableSamples: input.variableSamples }
            : {}),
        },
        "tpl-create",
      );
      const approval = extractPendingApproval(unwrapped);
      const data = extractObject(unwrapped);
      return {
        ok: true,
        pendingApproval: approval.pending,
        approvalId: approval.approvalId,
        message: approval.message,
        data: {
          id: asString(data.id, ""),
          templateName: asString(data.templateName ?? data.template_name, ""),
          status: normalizeTemplateStatus(data.status ?? "PENDING"),
        },
      };
    },
  };
}
