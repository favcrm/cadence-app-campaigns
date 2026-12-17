export const CAMPAIGN_CHANNELS = ["email", "sms", "whatsapp", "push"] as const;
export type CampaignChannel = (typeof CAMPAIGN_CHANNELS)[number];

export const CAMPAIGN_STATUSES = [
  "DRAFT",
  "SCHEDULED",
  "SENDING",
  "SENT",
  "PARTIALLY_SENT",
  "PAUSED",
  "CANCELLED",
  "FAILED",
] as const;
export type CampaignStatus = (typeof CAMPAIGN_STATUSES)[number];

export const CAMPAIGN_RECIPIENT_SOURCES = [
  "all",
  "segment",
  "individual",
  "csv",
  "list",
] as const;
export type CampaignRecipientSource = (typeof CAMPAIGN_RECIPIENT_SOURCES)[number];

export const SEGMENT_TYPES = ["DYNAMIC", "STATIC"] as const;
export type SegmentType = (typeof SEGMENT_TYPES)[number];

export const SEGMENT_CONDITION_TYPES = [
  "TOTAL_SPENDINGS",
  "TOTAL_POINTS",
  "TOTAL_STAMPS",
  "LAST_N_DAYS_SPENDINGS",
  "LAST_N_DAYS_POINTS",
  "VISIT_COUNT",
  "AVG_ORDER_VALUE",
  "DAYS_SINCE_LAST_ORDER",
  "DAYS_SINCE_JOINED",
  "PASS_STATUS",
  "CUSTOM_FIELD",
] as const;
export type SegmentConditionType = (typeof SEGMENT_CONDITION_TYPES)[number];

export const SEGMENT_OPERATORS = [
  "GT",
  "GTE",
  "LT",
  "LTE",
  "EQ",
  "NEQ",
  "IN",
  "NOT_IN",
  "CONTAINS",
  "BEFORE",
  "AFTER",
  "IS_EMPTY",
  "IS_NOT_EMPTY",
] as const;
export type SegmentOperator = (typeof SEGMENT_OPERATORS)[number];

export const TEMPLATE_CATEGORIES = ["MARKETING", "UTILITY", "AUTHENTICATION"] as const;
export type TemplateCategory = (typeof TEMPLATE_CATEGORIES)[number];

export const TEMPLATE_STATUSES = [
  "PENDING",
  "APPROVED",
  "REJECTED",
  "PAUSED",
  "DISABLED",
] as const;
export type TemplateStatus = (typeof TEMPLATE_STATUSES)[number];

export interface McpConnectionSummary {
  id: string;
  name: string;
  endpoint_url: string;
  status: string;
  oauth_scopes?: string[];
  revision?: number;
}

export type ConnectionStateKind =
  | "connected"
  | "unconnected"
  | "needs_reauth"
  | "ambiguous"
  | "refused";

export interface ConnectionResolution {
  state: ConnectionStateKind;
  connection: McpConnectionSummary | null;
  message?: string;
}

export interface CampaignDeliveryStats {
  sent: number;
  delivered: number;
  read: number;
  opened: number;
  clicked: number;
  bounced: number;
  failed: number;
  pending: number;
  total: number;
}

export interface CampaignAudienceExclusions {
  accountIds: string[];
  campaignIds: string[];
}

export interface CampaignSummary {
  id: string;
  name: string;
  channel: CampaignChannel;
  status: CampaignStatus;
  recipientCount: number;
  scheduledAt: string | null;
  sentAt: string | null;
  createdAt: string;
  estimatedCost: number | null;
  actualCost: number | null;
  deliveryStats: CampaignDeliveryStats;
}

export interface CampaignDetail extends CampaignSummary {
  recipientSource: CampaignRecipientSource;
  segmentId: string | null;
  recipientIds: string[];
  audienceExclusions: CampaignAudienceExclusions;
  channelConfig: Record<string, unknown> | null;
  errorMessage: string | null;
  deliveryRate: number | null;
  openRate: number | null;
  updatedAt: string | null;
}

export interface CampaignValidationPreview {
  recipientName: string | null;
  recipient: string | null;
  subject: string | null;
  htmlBody: string | null;
  plainTextBody: string | null;
  body: string | null;
}

export interface CampaignValidationResult {
  valid: boolean;
  recipientCount: number;
  errors: string[];
  preview: CampaignValidationPreview | null;
}

export interface SegmentCondition {
  type: string;
  operator: string;
  threshold?: number;
  days?: number;
  value?: string | number | boolean | null;
  values?: Array<string | number | boolean>;
  definitionId?: string;
  fieldName?: string;
  fieldType?: string;
}

export interface SegmentCriteria {
  operator: "AND" | "OR";
  conditions: SegmentCondition[];
}

export interface CustomerSegment {
  id: string;
  name: string;
  description: string | null;
  segmentType: SegmentType;
  criteria: SegmentCriteria | null;
  memberCount: number;
  color: string | null;
  createdAt: string;
  updatedAt: string | null;
}

export interface SegmentMember {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  totalSpendings: string | null;
  points: number | null;
}

export interface WhatsAppTemplate {
  id: string;
  name: string;
  templateName: string;
  category: TemplateCategory;
  language: string;
  status: TemplateStatus;
  body: string;
  createdAt: string;
}

export interface CreateCampaignInput {
  name: string;
  channel: CampaignChannel;
  recipientSource?: CampaignRecipientSource;
  segmentId?: string | null;
  recipientIds?: string[];
  audienceExclusions?: Partial<CampaignAudienceExclusions>;
  channelConfig?: Record<string, unknown>;
}

export interface UpdateCampaignInput {
  campaignId: string;
  name?: string;
  recipientSource?: CampaignRecipientSource;
  segmentId?: string | null;
  recipientIds?: string[];
  audienceExclusions?: Partial<CampaignAudienceExclusions>;
  channelConfig?: Record<string, unknown>;
}

export interface CreateSegmentInput {
  name: string;
  description?: string;
  segmentType?: SegmentType;
  criteria?: SegmentCriteria;
}

export interface UpdateSegmentInput {
  segmentId: string;
  name?: string;
  description?: string;
  segmentType?: SegmentType;
  criteria?: SegmentCriteria | null;
}

export interface CreateTemplateInput {
  name: string;
  category: TemplateCategory;
  message: string;
  language?: string;
  headerText?: string;
  footer?: string;
  variableSamples?: Record<string, string>;
}

export interface WriteOutcome<T = Record<string, unknown>> {
  ok: true;
  pendingApproval: boolean;
  approvalId: string | null;
  message: string | null;
  data: T;
}
