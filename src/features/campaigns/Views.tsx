import { Button, DataTable, EmptyState } from "@cadence/screen-ui";
import { useState } from "react";
import {
  filterCampaigns,
  filterSegments,
  filterTemplates,
} from "../../domain/favcrm-mcp-adapter";
import {
  CAMPAIGN_CHANNELS,
  SEGMENT_TYPES,
  TEMPLATE_STATUSES,
  type CampaignChannel,
  type CampaignSummary,
  type CustomerSegment,
  type SegmentType,
  type TemplateStatus,
  type WhatsAppTemplate,
} from "../../domain/types";
import { useLocale } from "./locale";
import {
  CampaignStatusPill,
  ChannelPill,
  SegmentTypePill,
  TemplateStatusPill,
  formatShortDate,
} from "./uiParts";

export function CampaignsView({
  campaigns,
  onSelectCampaign,
}: {
  campaigns: CampaignSummary[];
  onSelectCampaign: (campaign: CampaignSummary) => void;
}) {
  const { t } = useLocale();
  const [search, setSearch] = useState("");
  const [channelFilter, setChannelFilter] = useState<"all" | CampaignChannel>("all");

  const filtered = filterCampaigns(campaigns, search, channelFilter);
  const draftCount = campaigns.filter((c) => c.status === "DRAFT").length;
  const sentCount = campaigns.filter(
    (c) => c.status === "SENT" || c.status === "SCHEDULED" || c.status === "SENDING",
  ).length;
  const deliveredTotal = campaigns.reduce((sum, c) => sum + c.deliveryStats.delivered, 0);

  return (
    <div className="s-list-region">
      <div className="s-kpi-strip">
        <div className="s-kpi-cell">
          <span className="s-kpi-label">{t.kpiTotalCampaigns}</span>
          <span className="s-kpi-value">{campaigns.length}</span>
        </div>
        <div className="s-kpi-cell">
          <span className="s-kpi-label">{t.kpiDraftCampaigns}</span>
          <span className="s-kpi-value">{draftCount}</span>
        </div>
        <div className="s-kpi-cell">
          <span className="s-kpi-label">{t.kpiSentCampaigns}</span>
          <span className="s-kpi-value">{sentCount}</span>
        </div>
        <div className="s-kpi-cell">
          <span className="s-kpi-label">{t.kpiAvgDeliveryRate}</span>
          <span className="s-kpi-value">{deliveredTotal.toLocaleString()}</span>
        </div>
      </div>

      <div className="s-toolbar">
        <div className="s-toolbar-search">
          <input
            className="field"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.searchCampaignsPlaceholder}
            aria-label={t.searchCampaignsPlaceholder}
          />
        </div>
        <div className="s-chips">
          <button
            type="button"
            className="s-chip"
            aria-pressed={channelFilter === "all"}
            onClick={() => setChannelFilter("all")}
          >
            {t.allChannels}
          </button>
          {CAMPAIGN_CHANNELS.map((ch) => (
            <button
              key={ch}
              type="button"
              className="s-chip"
              aria-pressed={channelFilter === ch}
              onClick={() => setChannelFilter(ch)}
            >
              {ch === "email"
                ? t.channelEmail
                : ch === "sms"
                  ? t.channelSms
                  : ch === "whatsapp"
                    ? t.channelWhatsapp
                    : t.channelPush}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState title={t.emptyCampaignsTitle}>{t.emptyCampaignsBody}</EmptyState>
      ) : (
        <DataTable<CampaignSummary>
          label={t.campaignsHeadline}
          rows={filtered}
          rowKey={(row) => row.id}
          columns={[
            {
              key: "campaign",
              header: t.colCampaign,
              cell: (row) => (
                <div className="cmp-cell-stack">
                  <button
                    type="button"
                    className="s-row-link"
                    onClick={() => onSelectCampaign(row)}
                  >
                    {row.name}
                  </button>
                  <span className="cmp-mono-muted">{row.id}</span>
                </div>
              ),
            },
            {
              key: "channel",
              header: t.colChannel,
              cell: (row) => <ChannelPill channel={row.channel} />,
            },
            {
              key: "status",
              header: t.colStatus,
              cell: (row) => <CampaignStatusPill status={row.status} />,
            },
            {
              key: "recipients",
              header: t.colRecipients,
              cell: (row) => <span className="cmp-mono">{row.recipientCount.toLocaleString()}</span>,
            },
            {
              key: "delivered",
              header: t.colDelivered,
              cell: (row) => (
                <span className="cmp-mono">
                  {row.deliveryStats.delivered.toLocaleString()}
                </span>
              ),
            },
            {
              key: "created",
              header: t.colCreated,
              cell: (row) => (
                <span className="cmp-mono-muted">{formatShortDate(row.createdAt)}</span>
              ),
            },
          ]}
        />
      )}
    </div>
  );
}

export function SegmentsView({
  segments,
  onSelectSegment,
}: {
  segments: CustomerSegment[];
  onSelectSegment: (segment: CustomerSegment) => void;
}) {
  const { t } = useLocale();
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | SegmentType>("all");

  const filtered = filterSegments(segments, search, typeFilter);
  const dynamicCount = segments.filter((s) => s.segmentType === "DYNAMIC").length;
  const staticCount = segments.filter((s) => s.segmentType === "STATIC").length;
  const largest = segments.reduce((max, s) => Math.max(max, s.memberCount), 0);

  return (
    <div className="s-list-region">
      <div className="s-kpi-strip">
        <div className="s-kpi-cell">
          <span className="s-kpi-label">{t.kpiTotalSegments}</span>
          <span className="s-kpi-value">{segments.length}</span>
        </div>
        <div className="s-kpi-cell">
          <span className="s-kpi-label">{t.kpiDynamicSegments}</span>
          <span className="s-kpi-value">{dynamicCount}</span>
        </div>
        <div className="s-kpi-cell">
          <span className="s-kpi-label">{t.kpiStaticSegments}</span>
          <span className="s-kpi-value">{staticCount}</span>
        </div>
        <div className="s-kpi-cell">
          <span className="s-kpi-label">{t.kpiLargestAudience}</span>
          <span className="s-kpi-value">{largest.toLocaleString()}</span>
        </div>
      </div>

      <div className="s-toolbar">
        <div className="s-toolbar-search">
          <input
            className="field"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.searchSegmentsPlaceholder}
            aria-label={t.searchSegmentsPlaceholder}
          />
        </div>
        <div className="s-chips">
          <button
            type="button"
            className="s-chip"
            aria-pressed={typeFilter === "all"}
            onClick={() => setTypeFilter("all")}
          >
            {t.allSegmentTypes}
          </button>
          {SEGMENT_TYPES.map((st) => (
            <button
              key={st}
              type="button"
              className="s-chip"
              aria-pressed={typeFilter === st}
              onClick={() => setTypeFilter(st)}
            >
              {st === "DYNAMIC" ? t.segmentDynamic : t.segmentStatic}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState title={t.emptySegmentsTitle}>{t.emptySegmentsBody}</EmptyState>
      ) : (
        <DataTable<CustomerSegment>
          label={t.segmentsHeadline}
          rows={filtered}
          rowKey={(row) => row.id}
          columns={[
            {
              key: "segment",
              header: t.colSegment,
              cell: (row) => (
                <div className="cmp-cell-stack">
                  <button
                    type="button"
                    className="s-row-link"
                    onClick={() => onSelectSegment(row)}
                  >
                    {row.name}
                  </button>
                  {row.description && (
                    <span className="cmp-note-muted">{row.description}</span>
                  )}
                </div>
              ),
            },
            {
              key: "type",
              header: t.colType,
              cell: (row) => <SegmentTypePill type={row.segmentType} />,
            },
            {
              key: "members",
              header: t.colMembers,
              cell: (row) => <span className="cmp-mono">{row.memberCount.toLocaleString()}</span>,
            },
            {
              key: "updated",
              header: t.colUpdated,
              cell: (row) => (
                <span className="cmp-mono-muted">
                  {formatShortDate(row.updatedAt ?? row.createdAt)}
                </span>
              ),
            },
          ]}
        />
      )}
    </div>
  );
}

export function TemplatesView({
  templates,
  canDraftCampaign,
  onSelectTemplate,
  onUseInDraft,
}: {
  templates: WhatsAppTemplate[];
  canDraftCampaign: boolean;
  onSelectTemplate: (template: WhatsAppTemplate) => void;
  onUseInDraft: (template: WhatsAppTemplate) => void;
}) {
  const { t } = useLocale();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | TemplateStatus>("all");

  const filtered = filterTemplates(templates, search, statusFilter);
  const approvedCount = templates.filter((x) => x.status === "APPROVED").length;
  const pendingCount = templates.filter((x) => x.status === "PENDING").length;
  const rejectedCount = templates.filter((x) => x.status === "REJECTED").length;

  return (
    <div className="s-list-region">
      <div className="s-kpi-strip">
        <div className="s-kpi-cell">
          <span className="s-kpi-label">{t.kpiTotalTemplates}</span>
          <span className="s-kpi-value">{templates.length}</span>
        </div>
        <div className="s-kpi-cell">
          <span className="s-kpi-label">{t.kpiApprovedTemplates}</span>
          <span className="s-kpi-value">{approvedCount}</span>
        </div>
        <div className="s-kpi-cell">
          <span className="s-kpi-label">{t.kpiPendingTemplates}</span>
          <span className="s-kpi-value">{pendingCount}</span>
        </div>
        <div className="s-kpi-cell">
          <span className="s-kpi-label">{t.kpiRejectedTemplates}</span>
          <span className="s-kpi-value">{rejectedCount}</span>
        </div>
      </div>

      <div className="s-toolbar">
        <div className="s-toolbar-search">
          <input
            className="field"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.searchTemplatesPlaceholder}
            aria-label={t.searchTemplatesPlaceholder}
          />
        </div>
        <div className="s-chips">
          <button
            type="button"
            className="s-chip"
            aria-pressed={statusFilter === "all"}
            onClick={() => setStatusFilter("all")}
          >
            {t.allTemplateStatuses}
          </button>
          {TEMPLATE_STATUSES.slice(0, 3).map((st) => (
            <button
              key={st}
              type="button"
              className="s-chip"
              aria-pressed={statusFilter === st}
              onClick={() => setStatusFilter(st)}
            >
              {st === "APPROVED"
                ? t.tplApproved
                : st === "PENDING"
                  ? t.tplPending
                  : t.tplRejected}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState title={t.emptyTemplatesTitle}>{t.emptyTemplatesBody}</EmptyState>
      ) : (
        <DataTable<WhatsAppTemplate>
          label={t.templatesHeadline}
          rows={filtered}
          rowKey={(row) => row.id}
          columns={[
            {
              key: "template",
              header: t.colTemplate,
              cell: (row) => (
                <div className="cmp-cell-stack">
                  <button
                    type="button"
                    className="s-row-link"
                    onClick={() => onSelectTemplate(row)}
                  >
                    {row.name}
                  </button>
                  <span className="cmp-mono-muted">{row.templateName}</span>
                </div>
              ),
            },
            {
              key: "category",
              header: t.colCategory,
              cell: (row) => <span className="cmp-mono-muted">{row.category}</span>,
            },
            {
              key: "language",
              header: t.colLanguage,
              cell: (row) => <span className="cmp-mono-muted">{row.language}</span>,
            },
            {
              key: "status",
              header: t.colStatus,
              cell: (row) => <TemplateStatusPill status={row.status} />,
            },
            {
              key: "body",
              header: t.colBody,
              cell: (row) => (
                <div className="cmp-row-between">
                  <span className="cmp-note-muted">
                    {row.body.length > 72 ? `${row.body.slice(0, 72)}...` : row.body}
                  </span>
                  {canDraftCampaign && row.status === "APPROVED" && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => onUseInDraft(row)}
                    >
                      {t.templateDraftCampaignBtn}
                    </Button>
                  )}
                </div>
              ),
            },
          ]}
        />
      )}
    </div>
  );
}
