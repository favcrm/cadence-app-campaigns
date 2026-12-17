import { describe, expect, test } from "bun:test";
import {
  createFavcrmMcpAdapter,
  extractTemplatePlaceholders,
  FAVCRM_CAMPAIGNS_READ_SCOPES,
  FAVCRM_CAMPAIGNS_SCOPES,
  FAVCRM_PUBLIC_MCP_ENDPOINT,
  filterCampaigns,
  filterSegments,
  filterTemplates,
  hasAnyReadScope,
  hasCampaignsReadScope,
  hasCampaignsWriteScope,
  hasCrmReadScope,
  hasCrmWriteScope,
  hasFullWriteScopes,
  isModuleDisabledError,
  resolveFavCrmConnection,
  unwrapMcpToolResult,
} from "../../src/domain/favcrm-mcp-adapter.ts";
import {
  createSyntheticCampaignsAdapter,
  SYNTHETIC_CAMPAIGNS,
  SYNTHETIC_CONNECTION_CAMPAIGNS_ONLY,
  SYNTHETIC_CONNECTION_FULL,
  SYNTHETIC_CONNECTION_READ_ONLY,
  SYNTHETIC_SEGMENTS,
  SYNTHETIC_TEMPLATES,
} from "../../src/domain/fixtures.ts";

describe("Campaigns FavCRM MCP adapter & domain helpers", () => {
  test("resolveFavCrmConnection handles unconnected, connected, read-only, campaigns-only, ambiguous, and needs_reauth", () => {
    expect(resolveFavCrmConnection([]).state).toBe("unconnected");
    expect(resolveFavCrmConnection([SYNTHETIC_CONNECTION_READ_ONLY]).state).toBe("connected");
    expect(resolveFavCrmConnection([SYNTHETIC_CONNECTION_CAMPAIGNS_ONLY]).state).toBe("connected");
    expect(
      resolveFavCrmConnection([{ ...SYNTHETIC_CONNECTION_FULL, oauth_scopes: [] }]).state,
    ).toBe("needs_reauth");
    expect(
      resolveFavCrmConnection([{ ...SYNTHETIC_CONNECTION_FULL, status: "revoked" }]).state,
    ).toBe("needs_reauth");
    expect(
      resolveFavCrmConnection([
        SYNTHETIC_CONNECTION_FULL,
        { ...SYNTHETIC_CONNECTION_READ_ONLY, id: "conn_second" },
      ]).state,
    ).toBe("ambiguous");

    expect(hasCampaignsReadScope(SYNTHETIC_CONNECTION_CAMPAIGNS_ONLY)).toBe(true);
    expect(hasCampaignsWriteScope(SYNTHETIC_CONNECTION_CAMPAIGNS_ONLY)).toBe(true);
    expect(hasCrmReadScope(SYNTHETIC_CONNECTION_CAMPAIGNS_ONLY)).toBe(false);
    expect(hasCrmWriteScope(SYNTHETIC_CONNECTION_CAMPAIGNS_ONLY)).toBe(false);
    expect(hasAnyReadScope(SYNTHETIC_CONNECTION_CAMPAIGNS_ONLY)).toBe(true);
    expect(hasFullWriteScopes(SYNTHETIC_CONNECTION_CAMPAIGNS_ONLY)).toBe(false);

    expect(hasFullWriteScopes(SYNTHETIC_CONNECTION_FULL)).toBe(true);
    expect(hasFullWriteScopes(SYNTHETIC_CONNECTION_READ_ONLY)).toBe(false);
  });

  test("startConnect omits connection_id when requesting read vs step-up write scopes", async () => {
    const calls = [];
    const adapter = createFavcrmMcpAdapter(async (verb, args) => {
      calls.push({ verb, args });
      return { started: true };
    });

    await adapter.startConnect("campaigns", false, "conn_existing_123");
    await adapter.startConnect("segments", true, "conn_existing_123");

    expect(calls).toHaveLength(2);
    expect(calls[0].verb).toBe("mcp.connect");
    expect(calls[0].args.endpoint_url).toBe(FAVCRM_PUBLIC_MCP_ENDPOINT);
    expect(calls[0].args.required_scopes).toEqual([...FAVCRM_CAMPAIGNS_READ_SCOPES]);
    expect("connection_id" in calls[0].args).toBe(false);

    expect(calls[1].args.required_scopes).toEqual([...FAVCRM_CAMPAIGNS_SCOPES]);
    expect(calls[1].args.section).toBe("segments");
    expect("connection_id" in calls[1].args).toBe(false);
  });

  test("unwrapMcpToolResult and isModuleDisabledError handle structured content, JSON text blocks, and errors", () => {
    expect(unwrapMcpToolResult({ result: { structured_content: { total: 4 } } })).toEqual({
      total: 4,
    });
    expect(
      unwrapMcpToolResult({
        result: { content: [{ type: "text", text: JSON.stringify([{ id: "seg-1" }]) }] },
      }),
    ).toEqual({ items: [{ id: "seg-1" }] });
    expect(() =>
      unwrapMcpToolResult({
        result: { is_error: true, content: [{ type: "text", text: "MODULE_DISABLED" }] },
      }),
    ).toThrow("MODULE_DISABLED");

    expect(isModuleDisabledError(new Error("Campaigns module is not enabled"))).toBe(true);
    expect(isModuleDisabledError(new Error("403 Forbidden: insufficient scope"))).toBe(true);
    expect(isModuleDisabledError(new Error("Network timeout"))).toBe(false);
  });

  test("adapter executes all 15 read and write tools and enforces DRAFT-only without scheduledAt", async () => {
    const synthetic = createSyntheticCampaignsAdapter({ readOnlyScope: false });
    const capturedWrites = [];
    const adapter = createFavcrmMcpAdapter(async (verb, args) => {
      if (verb === "mcp.connections.list") {
        return { connections: [SYNTHETIC_CONNECTION_FULL] };
      }
      if (verb === "mcp.call") {
        const inner = args.arguments;
        const result = synthetic.callTool(inner.toolName, inner.arguments);
        return { ok: !result.is_error, result };
      }
      if (verb === "mcp.write") {
        const inner = args.arguments;
        capturedWrites.push(inner);
        const result = synthetic.callTool(inner.toolName, inner.arguments);
        return { ok: !result.is_error, result };
      }
      throw new Error(`Unexpected verb: ${verb}`);
    });

    const connRes = await adapter.listConnections();
    expect(connRes.state).toBe("connected");

    const target = { id: SYNTHETIC_CONNECTION_FULL.id, revision: 4 };

    const { items: campaigns, total: campaignTotal } = await adapter.listCampaigns(target);
    expect(campaignTotal).toBeGreaterThanOrEqual(4);
    expect(campaigns.length).toBeGreaterThanOrEqual(4);

    const detail = await adapter.getCampaign(target, campaigns[0].id);
    expect(detail?.id).toBe(campaigns[0].id);

    const validation = await adapter.validateCampaign(target, campaigns[0].id);
    expect(validation).not.toBeNull();
    expect(typeof validation?.valid).toBe("boolean");

    const createdCamp = await adapter.createCampaign(target, {
      name: "Spring Member Appreciation",
      channel: "email",
      recipientSource: "segment",
      segmentId: "seg-vip-2026",
      channelConfig: { subject: "Spring Studio Invite" },
      // Even if a caller passed extra keys at runtime, adapter enforces DRAFT + omits scheduledAt
      ...({ status: "SENT", scheduledAt: "2026-12-30T10:00:00Z" }),
    });
    expect(createdCamp.ok).toBe(true);
    expect(createdCamp.data.id).toBeTruthy();

    const createCampCall = capturedWrites.find((w) => w.toolName === "create_campaign");
    expect(createCampCall.arguments.status).toBe("DRAFT");
    expect("scheduledAt" in createCampCall.arguments).toBe(false);

    const updatedCamp = await adapter.updateCampaign(target, {
      campaignId: createdCamp.data.id,
      name: "Spring Member Appreciation v2",
      ...({ status: "SCHEDULED", scheduledAt: "2026-12-30T10:00:00Z" }),
    });
    expect(updatedCamp.ok).toBe(true);
    expect(updatedCamp.data.updated).toBe(true);

    const updateCampCall = capturedWrites.find((w) => w.toolName === "update_campaign");
    expect(updateCampCall.arguments.status).toBe("DRAFT");
    expect("scheduledAt" in updateCampCall.arguments).toBe(false);

    const segments = await adapter.listSegments(target);
    expect(segments.length).toBeGreaterThanOrEqual(3);

    const segDetail = await adapter.getSegment(target, segments[0].id);
    expect(segDetail?.id).toBe(segments[0].id);

    const members = await adapter.getSegmentMembers(target, "seg-launch-list", 20);
    expect(members.items.length).toBeGreaterThanOrEqual(1);

    const previewCount = await adapter.previewSegmentCount(target, {
      operator: "AND",
      conditions: [{ type: "TOTAL_SPENDINGS", operator: "GTE", threshold: 1000 }],
    });
    expect(previewCount).toBeGreaterThan(0);

    const createdSeg = await adapter.createSegment(target, {
      name: "Holiday VIP Cohort",
      segmentType: "STATIC",
      description: "Curated holiday list",
    });
    expect(createdSeg.ok).toBe(true);
    const createdSegId = createdSeg.data.id;
    expect(createdSegId).toBeTruthy();

    const updatedSeg = await adapter.updateSegment(target, {
      segmentId: createdSegId,
      name: "Holiday VIP Cohort Updated",
    });
    expect(updatedSeg.ok).toBe(true);

    const setMembers = await adapter.setSegmentMembers(target, createdSegId, [
      "acct-demo-101",
      "acct-demo-102",
    ]);
    expect(setMembers.ok).toBe(true);
    expect(setMembers.data.count).toBe(2);

    const deletedSeg = await adapter.deleteSegment(target, createdSegId);
    expect(deletedSeg.ok).toBe(true);
    expect(deletedSeg.data.deleted).toBe(true);

    const templates = await adapter.listTemplates(target);
    expect(templates.length).toBeGreaterThanOrEqual(4);

    const createdTpl = await adapter.createTemplate(target, {
      name: "Private Viewing Reminder",
      category: "UTILITY",
      language: "en_US",
      message: "Hi {{1}}, your private viewing starts at {{2}}.",
      variableSamples: { "{{1}}": "Iris", "{{2}}": "3:00 PM" },
    });
    expect(createdTpl.ok).toBe(true);
    expect(createdTpl.data.status).toBe("PENDING");
  });

  test("synthetic adapter respects readOnlyScope and moduleDisabled guards", async () => {
    const readOnly = createSyntheticCampaignsAdapter({ readOnlyScope: true });
    const writeDenied = readOnly.callTool("create_campaign", { name: "Blocked" });
    expect(writeDenied.is_error).toBe(true);

    const disabled = createSyntheticCampaignsAdapter({ moduleDisabled: true });
    const modErr = disabled.callTool("list_campaigns", {});
    expect(modErr.is_error).toBe(true);
    expect(modErr.content[0].text).toMatch(/disabled/i);
  });

  test("filters and WhatsApp placeholder extraction behave predictably", () => {
    expect(filterCampaigns(SYNTHETIC_CAMPAIGNS, "winter", "email")).toHaveLength(1);
    expect(filterCampaigns(SYNTHETIC_CAMPAIGNS, "", "whatsapp")).toHaveLength(1);

    expect(filterSegments(SYNTHETIC_SEGMENTS, "win-back", "DYNAMIC")).toHaveLength(1);
    expect(filterSegments(SYNTHETIC_SEGMENTS, "", "STATIC")).toHaveLength(1);

    expect(filterTemplates(SYNTHETIC_TEMPLATES, "renewal", "APPROVED")).toHaveLength(1);
    expect(filterTemplates(SYNTHETIC_TEMPLATES, "", "REJECTED")).toHaveLength(1);

    expect(extractTemplatePlaceholders("Hi {{1}}, your order {{2}} arrives for {{1}}.")).toEqual([
      "{{1}}",
      "{{2}}",
    ]);
  });
});
