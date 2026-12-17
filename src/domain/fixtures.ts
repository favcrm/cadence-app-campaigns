import type {
  CampaignDetail,
  CustomerSegment,
  McpConnectionSummary,
  SegmentCriteria,
  SegmentMember,
  WhatsAppTemplate,
} from "./types";

export const SYNTHETIC_CONNECTION_FULL: McpConnectionSummary = {
  id: "conn_mcp_favcrm_synth",
  name: "FavCRM (Synthetic Demo)",
  endpoint_url: "https://api.favcrm.io/mcp/oauth",
  status: "active",
  oauth_scopes: ["campaigns:read", "campaigns:write", "crm:read", "crm:write"],
  revision: 4,
};

export const SYNTHETIC_CONNECTION_READ_ONLY: McpConnectionSummary = {
  ...SYNTHETIC_CONNECTION_FULL,
  oauth_scopes: ["campaigns:read", "crm:read"],
};

export const SYNTHETIC_CONNECTION_CAMPAIGNS_ONLY: McpConnectionSummary = {
  ...SYNTHETIC_CONNECTION_FULL,
  oauth_scopes: ["campaigns:read", "campaigns:write"],
};

export const SYNTHETIC_SEGMENTS: CustomerSegment[] = [
  {
    id: "seg-vip-2026",
    name: "VIP High-Spend Members",
    description: "Repeat buyers with cumulative spend >= 2000 HKD and 3+ visits",
    segmentType: "DYNAMIC",
    criteria: {
      operator: "AND",
      conditions: [
        { type: "TOTAL_SPENDINGS", operator: "GTE", threshold: 2000 },
        { type: "VISIT_COUNT", operator: "GTE", threshold: 3 },
      ],
    },
    memberCount: 240,
    color: "#38BDF8",
    createdAt: "2026-10-12T08:00:00Z",
    updatedAt: "2026-12-10T03:00:00Z",
  },
  {
    id: "seg-winback-60d",
    name: "60-Day Inactive Win-Back",
    description: "Members who have not placed an order in the past 60 days",
    segmentType: "DYNAMIC",
    criteria: {
      operator: "AND",
      conditions: [{ type: "DAYS_SINCE_LAST_ORDER", operator: "GT", days: 60 }],
    },
    memberCount: 390,
    color: "#FBBF24",
    createdAt: "2026-11-02T09:15:00Z",
    updatedAt: "2026-12-08T10:30:00Z",
  },
  {
    id: "seg-launch-list",
    name: "Seasonal Tasting Invitees",
    description: "Curated static invitee list for private studio preview",
    segmentType: "STATIC",
    criteria: null,
    memberCount: 3,
    color: "#34D399",
    createdAt: "2026-12-01T06:00:00Z",
    updatedAt: "2026-12-14T11:20:00Z",
  },
];

export const SYNTHETIC_SEGMENT_MEMBERS: Record<string, SegmentMember[]> = {
  "seg-vip-2026": [
    {
      id: "acct-demo-101",
      name: "Iris Ho (Demo)",
      email: "iris.ho@example.com",
      phone: "+852 9000 0101",
      totalSpendings: "4680.00",
      points: 1240,
    },
    {
      id: "acct-demo-102",
      name: "Jason Leung (Demo)",
      email: "jason.leung@example.com",
      phone: "+852 9000 0102",
      totalSpendings: "3120.00",
      points: 890,
    },
  ],
  "seg-winback-60d": [
    {
      id: "acct-demo-201",
      name: "May Tang (Demo)",
      email: "may.tang@example.com",
      phone: "+852 9000 0201",
      totalSpendings: "780.00",
      points: 160,
    },
  ],
  "seg-launch-list": [
    {
      id: "acct-demo-101",
      name: "Iris Ho (Demo)",
      email: "iris.ho@example.com",
      phone: "+852 9000 0101",
      totalSpendings: "4680.00",
      points: 1240,
    },
    {
      id: "acct-demo-302",
      name: "Leo Ng (Demo)",
      email: "leo.ng@example.com",
      phone: "+852 9000 0302",
      totalSpendings: "1450.00",
      points: 410,
    },
    {
      id: "acct-demo-303",
      name: "chloe.wu@example.com",
      email: "chloe.wu@example.com",
      phone: null,
      totalSpendings: "920.00",
      points: 230,
    },
  ],
};

export const SYNTHETIC_TEMPLATES: WhatsAppTemplate[] = [
  {
    id: "tpl-renewal-v2",
    name: "Membership Renewal Notice v2",
    templateName: "membership_renewal_notice_v2",
    category: "UTILITY",
    language: "zh_HK",
    status: "APPROVED",
    body: "Hi {{1}}, your workspace membership renews on {{2}}. Reply or visit your member pass to review perks.",
    createdAt: "2026-11-18T05:00:00Z",
  },
  {
    id: "tpl-winback-offer",
    name: "VIP Appreciation Voucher",
    templateName: "vip_appreciation_voucher",
    category: "MARKETING",
    language: "en_US",
    status: "APPROVED",
    body: "Hello {{1}}, enjoy privilege code {{2}} valid this week at our flagship studio.",
    createdAt: "2026-12-02T04:10:00Z",
  },
  {
    id: "tpl-holiday-drop",
    name: "Holiday Atelier Drop",
    templateName: "holiday_atelier_drop",
    category: "MARKETING",
    language: "en_US",
    status: "PENDING",
    body: "Hi {{1}}, early access to our seasonal release opens tomorrow at {{2}}.",
    createdAt: "2026-12-15T09:00:00Z",
  },
  {
    id: "tpl-promo-rejected",
    name: "All Caps Flash Sale",
    templateName: "all_caps_flash_sale",
    category: "MARKETING",
    language: "en_US",
    status: "REJECTED",
    body: "BUY NOW {{1}}!! Limited time offer.",
    createdAt: "2026-11-28T07:45:00Z",
  },
];

export const SYNTHETIC_CAMPAIGNS: CampaignDetail[] = [
  {
    id: "cmp-winter-vip-email",
    name: "Winter VIP Privilege Preview",
    channel: "email",
    status: "DRAFT",
    recipientSource: "segment",
    segmentId: "seg-vip-2026",
    recipientIds: [],
    recipientCount: 240,
    audienceExclusions: {
      accountIds: [],
      campaignIds: ["cmp-nov-vip-wa"],
    },
    channelConfig: {
      subject: "Your Winter VIP Studio Preview Invitation",
      htmlBody:
        "<p>Dear Member,</p><p>Private preview bookings are now open ahead of general release.</p>",
      plainTextBody: "Dear Member, Private preview bookings are now open.",
    },
    scheduledAt: null,
    sentAt: null,
    errorMessage: null,
    estimatedCost: null,
    actualCost: null,
    deliveryStats: {
      sent: 0,
      delivered: 0,
      read: 0,
      opened: 0,
      clicked: 0,
      bounced: 0,
      failed: 0,
      pending: 0,
      total: 0,
    },
    deliveryRate: null,
    openRate: null,
    createdAt: "2026-12-14T10:00:00Z",
    updatedAt: "2026-12-15T08:00:00Z",
  },
  {
    id: "cmp-nov-vip-wa",
    name: "November VIP Renewal Reminder",
    channel: "whatsapp",
    status: "SENT",
    recipientSource: "segment",
    segmentId: "seg-vip-2026",
    recipientIds: [],
    recipientCount: 224,
    audienceExclusions: { accountIds: [], campaignIds: [] },
    channelConfig: {
      templateId: "tpl-renewal-v2",
      bodyParameters: ["Member", "31 Dec 2026"],
    },
    scheduledAt: "2026-11-25T09:00:00Z",
    sentAt: "2026-11-25T09:01:00Z",
    errorMessage: null,
    estimatedCost: 4.48,
    actualCost: 4.42,
    deliveryStats: {
      sent: 224,
      delivered: 219,
      read: 184,
      opened: 184,
      clicked: 62,
      bounced: 0,
      failed: 5,
      pending: 0,
      total: 224,
    },
    deliveryRate: 98,
    openRate: 82,
    createdAt: "2026-11-20T04:00:00Z",
    updatedAt: "2026-11-25T09:10:00Z",
  },
  {
    id: "cmp-winback-sms",
    name: "60-Day Win-Back Privilege SMS",
    channel: "sms",
    status: "SCHEDULED",
    recipientSource: "segment",
    segmentId: "seg-winback-60d",
    recipientIds: [],
    recipientCount: 390,
    audienceExclusions: { accountIds: ["acct-demo-201"], campaignIds: [] },
    channelConfig: {
      body: "We miss seeing you at Demo Studio! Enjoy HKD 100 off your next visit with code WELCOME100.",
    },
    scheduledAt: "2026-12-20T10:00:00Z",
    sentAt: null,
    errorMessage: null,
    estimatedCost: 11.7,
    actualCost: null,
    deliveryStats: {
      sent: 0,
      delivered: 0,
      read: 0,
      opened: 0,
      clicked: 0,
      bounced: 0,
      failed: 0,
      pending: 390,
      total: 390,
    },
    deliveryRate: null,
    openRate: null,
    createdAt: "2026-12-12T07:30:00Z",
    updatedAt: "2026-12-13T09:00:00Z",
  },
  {
    id: "cmp-member-push",
    name: "Studio App New Arrival Alert",
    channel: "push",
    status: "SENT",
    recipientSource: "all",
    segmentId: null,
    recipientIds: [],
    recipientCount: 510,
    audienceExclusions: { accountIds: [], campaignIds: [] },
    channelConfig: {
      body: "Explore the Winter Capsule collection now live in your member portal.",
    },
    scheduledAt: "2026-12-05T08:00:00Z",
    sentAt: "2026-12-05T08:00:05Z",
    errorMessage: null,
    estimatedCost: null,
    actualCost: null,
    deliveryStats: {
      sent: 510,
      delivered: 492,
      read: 310,
      opened: 310,
      clicked: 95,
      bounced: 0,
      failed: 18,
      pending: 0,
      total: 510,
    },
    deliveryRate: 96,
    openRate: 61,
    createdAt: "2026-12-04T06:00:00Z",
    updatedAt: "2026-12-05T08:20:00Z",
  },
];

export interface SandboxCallResult {
  is_error?: boolean;
  structured_content?: Record<string, unknown>;
  content: Array<{ type: "text"; text: string }>;
}

export function createSyntheticCampaignsAdapter(
  options: { readOnlyScope?: boolean; moduleDisabled?: boolean } = {},
) {
  const campaigns = structuredClone(SYNTHETIC_CAMPAIGNS);
  const segments = structuredClone(SYNTHETIC_SEGMENTS);
  const membersMap = structuredClone(SYNTHETIC_SEGMENT_MEMBERS);
  const templates = structuredClone(SYNTHETIC_TEMPLATES);
  const readOnlyScope = options.readOnlyScope === true;
  const moduleDisabled = options.moduleDisabled === true;
  let seq = 100;

  const ok = (payload: Record<string, unknown>): SandboxCallResult => ({
    structured_content: payload,
    content: [{ type: "text", text: JSON.stringify(payload) }],
  });
  const fail = (message: string): SandboxCallResult => ({
    is_error: true,
    content: [{ type: "text", text: message }],
  });

  const estimateMatchCount = (criteria: SegmentCriteria | null | undefined): number => {
    if (!criteria || criteria.conditions.length === 0) return 510;
    return Math.max(12, Math.round(510 / (criteria.conditions.length + 1)));
  };

  return {
    callTool(toolName: string, args: Record<string, unknown> = {}): SandboxCallResult {
      if (moduleDisabled) {
        return fail("MODULE_DISABLED: Campaigns or CRM module is not enabled for this workspace.");
      }

      const isWrite = [
        "create_campaign",
        "update_campaign",
        "create_segment",
        "update_segment",
        "set_segment_members",
        "delete_segment",
        "create_template",
      ].includes(toolName);

      if (readOnlyScope && isWrite) {
        return fail("insufficient_scope: Campaigns & CRM write scopes are required.");
      }

      switch (toolName) {
        case "list_campaigns": {
          const channel = typeof args.channel === "string" ? args.channel : null;
          const search = typeof args.search === "string" ? args.search.trim().toLowerCase() : "";
          const filtered = campaigns.filter((c) => {
            if (channel && c.channel !== channel) return false;
            if (search && !c.name.toLowerCase().includes(search)) return false;
            return true;
          });
          return ok({ items: filtered, total: filtered.length });
        }
        case "get_campaign": {
          const found = campaigns.find((c) => c.id === args.campaignId);
          return ok(found ? { ...found } : {});
        }
        case "validate_campaign": {
          const found = campaigns.find((c) => c.id === args.campaignId);
          if (!found) return ok({});
          const seg = found.segmentId ? segments.find((s) => s.id === found.segmentId) : null;
          const count =
            found.recipientSource === "individual"
              ? Math.max(found.recipientIds.length, 1)
              : seg
                ? seg.memberCount
                : found.recipientCount || 240;
          const cfg = (found.channelConfig ?? {}) as Record<string, unknown>;
          const errors: string[] = [];
          if (found.channel === "email" && !String(cfg.subject ?? "").trim()) {
            errors.push("Email subject is empty");
          }
          if (found.channel === "whatsapp" && !String(cfg.templateId ?? "").trim()) {
            errors.push("WhatsApp campaigns require an approved template");
          }
          return ok({
            valid: errors.length === 0 && count > 0,
            recipientCount: count,
            errors,
            preview: {
              recipientName: "Iris Ho (Demo)",
              recipient: found.channel === "email" ? "i***@example.com" : "+852****0101",
              subject: typeof cfg.subject === "string" ? cfg.subject : null,
              htmlBody: typeof cfg.htmlBody === "string" ? cfg.htmlBody : null,
              plainTextBody: typeof cfg.plainTextBody === "string" ? cfg.plainTextBody : null,
              body: typeof cfg.body === "string" ? cfg.body : null,
            },
          });
        }
        case "create_campaign": {
          seq += 1;
          const id = `cmp-synth-${seq}`;
          const created: CampaignDetail = {
            id,
            name: String(args.name ?? `Draft ${seq}`),
            channel: (args.channel as CampaignDetail["channel"]) ?? "email",
            status: "DRAFT",
            recipientSource:
              (args.recipientSource as CampaignDetail["recipientSource"]) ?? "all",
            segmentId: typeof args.segmentId === "string" ? args.segmentId : null,
            recipientIds: Array.isArray(args.recipientIds)
              ? (args.recipientIds as string[])
              : [],
            recipientCount: 0,
            audienceExclusions: (args.audienceExclusions as CampaignDetail["audienceExclusions"]) ?? {
              accountIds: [],
              campaignIds: [],
            },
            channelConfig: (args.channelConfig as Record<string, unknown>) ?? {},
            scheduledAt: null,
            sentAt: null,
            errorMessage: null,
            estimatedCost: null,
            actualCost: null,
            deliveryStats: {
              sent: 0,
              delivered: 0,
              read: 0,
              opened: 0,
              clicked: 0,
              bounced: 0,
              failed: 0,
              pending: 0,
              total: 0,
            },
            deliveryRate: null,
            openRate: null,
            createdAt: "2026-12-17T00:00:00Z",
            updatedAt: "2026-12-17T00:00:00Z",
          };
          campaigns.unshift(created);
          return ok({ id });
        }
        case "update_campaign": {
          const found = campaigns.find((c) => c.id === args.campaignId);
          if (!found) return ok({ campaignId: args.campaignId, updated: false });
          if (typeof args.name === "string") found.name = args.name;
          if (typeof args.recipientSource === "string") {
            found.recipientSource = args.recipientSource as CampaignDetail["recipientSource"];
          }
          if (args.segmentId !== undefined) {
            found.segmentId = typeof args.segmentId === "string" ? args.segmentId : null;
          }
          if (Array.isArray(args.recipientIds)) found.recipientIds = args.recipientIds as string[];
          if (args.audienceExclusions) {
            found.audienceExclusions =
              args.audienceExclusions as CampaignDetail["audienceExclusions"];
          }
          if (args.channelConfig) {
            found.channelConfig = args.channelConfig as Record<string, unknown>;
          }
          found.updatedAt = "2026-12-17T00:05:00Z";
          return ok({ campaignId: found.id, updated: true });
        }
        case "list_segments": {
          const search = typeof args.search === "string" ? args.search.trim().toLowerCase() : "";
          const filtered = segments.filter((s) =>
            !search ? true : s.name.toLowerCase().includes(search),
          );
          return ok({ items: filtered, total: filtered.length });
        }
        case "get_segment": {
          const found = segments.find((s) => s.id === args.segmentId);
          return ok(found ? { ...found } : {});
        }
        case "get_segment_members": {
          const id = String(args.segmentId ?? "");
          const list = membersMap[id] ?? [];
          return ok({ items: list, total: list.length });
        }
        case "preview_segment_count": {
          const count = estimateMatchCount(args.criteria as SegmentCriteria | null | undefined);
          return ok({ count });
        }
        case "create_segment": {
          seq += 1;
          const criteria = (args.criteria as SegmentCriteria | undefined) ?? null;
          const created: CustomerSegment = {
            id: `seg-synth-${seq}`,
            name: String(args.name ?? `Segment ${seq}`),
            description: typeof args.description === "string" ? args.description : null,
            segmentType: args.segmentType === "STATIC" ? "STATIC" : "DYNAMIC",
            criteria,
            memberCount: args.segmentType === "STATIC" ? 0 : estimateMatchCount(criteria),
            color: "#38BDF8",
            createdAt: "2026-12-17T00:00:00Z",
            updatedAt: "2026-12-17T00:00:00Z",
          };
          segments.unshift(created);
          return ok({ ...created });
        }
        case "update_segment": {
          const found = segments.find((s) => s.id === args.segmentId);
          if (!found) return ok({ id: args.segmentId });
          if (typeof args.name === "string") found.name = args.name;
          if (typeof args.description === "string") found.description = args.description;
          if (args.segmentType === "STATIC" || args.segmentType === "DYNAMIC") {
            found.segmentType = args.segmentType;
          }
          if (args.criteria !== undefined) {
            found.criteria = (args.criteria as SegmentCriteria | null) ?? null;
            if (found.segmentType === "DYNAMIC") {
              found.memberCount = estimateMatchCount(found.criteria);
            }
          }
          found.updatedAt = "2026-12-17T00:05:00Z";
          return ok({ id: found.id });
        }
        case "set_segment_members": {
          const found = segments.find((s) => s.id === args.segmentId);
          const ids = Array.isArray(args.accountIds) ? (args.accountIds as string[]) : [];
          if (!found) return ok({ id: args.segmentId, count: 0 });
          found.segmentType = "STATIC";
          found.criteria = null;
          found.memberCount = ids.length;
          membersMap[found.id] = ids.map((id, i) => ({
            id,
            name: `Member ${i + 1} (${id})`,
            email: `${id}@example.com`,
            phone: null,
            totalSpendings: null,
            points: null,
          }));
          return ok({ id: found.id, count: ids.length });
        }
        case "delete_segment": {
          const idx = segments.findIndex((s) => s.id === args.segmentId);
          if (idx >= 0) segments.splice(idx, 1);
          return ok({ id: String(args.segmentId ?? ""), deleted: idx >= 0 });
        }
        case "list_templates": {
          return ok({ items: templates });
        }
        case "create_template": {
          seq += 1;
          const name = String(args.name ?? `template_${seq}`);
          const templateName = name
            .toLowerCase()
            .replace(/[^a-z0-9_]+/g, "_")
            .replace(/^_+|_+$/g, "");
          const tpl: WhatsAppTemplate = {
            id: `tpl-synth-${seq}`,
            name,
            templateName: templateName || `tpl_${seq}`,
            category: (args.category as WhatsAppTemplate["category"]) ?? "MARKETING",
            language: String(args.language ?? "en_US"),
            status: "PENDING",
            body: String(args.message ?? ""),
            createdAt: "2026-12-17T00:00:00Z",
          };
          templates.unshift(tpl);
          return ok({ id: tpl.id, templateName: tpl.templateName, status: tpl.status });
        }
        default:
          return fail(`Unknown synthetic tool: ${toolName}`);
      }
    },
  };
}
