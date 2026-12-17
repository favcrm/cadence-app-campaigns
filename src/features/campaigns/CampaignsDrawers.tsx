import {
  Button,
  ConfirmDialog,
  Detail,
  DrawerShell,
  ErrorNotice,
  Field,
  Notice,
  Select,
} from "@cadence/screen-ui";
import { useEffect, useState, type FormEvent } from "react";
import { useUnsavedEdits } from "../../bridge/leave";
import {
  createFavcrmMcpAdapter,
  extractTemplatePlaceholders,
  type ConnectionTarget,
} from "../../domain/favcrm-mcp-adapter";
import {
  CAMPAIGN_CHANNELS,
  SEGMENT_CONDITION_TYPES,
  SEGMENT_OPERATORS,
  TEMPLATE_CATEGORIES,
  type CampaignChannel,
  type CampaignDetail,
  type CampaignRecipientSource,
  type CampaignSummary,
  type CampaignValidationResult,
  type CustomerSegment,
  type SegmentCondition,
  type SegmentCriteria,
  type SegmentMember,
  type SegmentType,
  type TemplateCategory,
  type WhatsAppTemplate,
  type WriteOutcome,
} from "../../domain/types";
import { useLocale } from "./locale";
import {
  CampaignStatusPill,
  ChannelPill,
  SegmentTypePill,
  TemplateStatusPill,
  formatShortDate,
} from "./uiParts";

type Adapter = ReturnType<typeof createFavcrmMcpAdapter>;

export function CampaignDetailDrawer({
  adapter,
  connection,
  campaign,
  canEdit,
  onClose,
  onEditDraft,
}: {
  adapter: Adapter;
  connection: ConnectionTarget;
  campaign: CampaignSummary;
  canEdit: boolean;
  onClose: () => void;
  onEditDraft: (detail: CampaignDetail) => void;
}) {
  const { t } = useLocale();
  const [detail, setDetail] = useState<CampaignDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(true);
  const [validating, setValidating] = useState(false);
  const [validation, setValidation] = useState<CampaignValidationResult | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoadingDetail(true);
    setErr(null);
    setValidation(null);
    adapter
      .getCampaign(connection, campaign.id)
      .then((d) => {
        if (active) setDetail(d);
      })
      .catch((e) => {
        if (active) setErr(e instanceof Error ? e.message : "Failed to load campaign details.");
      })
      .finally(() => {
        if (active) setLoadingDetail(false);
      });
    return () => {
      active = false;
    };
  }, [adapter, connection.id, campaign.id]);

  const handleValidate = async () => {
    if (validating) return;
    setValidating(true);
    setErr(null);
    try {
      const res = await adapter.validateCampaign(connection, campaign.id);
      setValidation(res);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Campaign validation failed.");
    } finally {
      setValidating(false);
    }
  };

  const shown = detail ?? campaign;
  const stats = shown.deliveryStats;

  return (
    <DrawerShell
      kind="campaign"
      label={shown.name}
      title={shown.name}
      subtitle={`${shown.id} · ${formatShortDate(shown.createdAt)}`}
      pills={
        <>
          <ChannelPill channel={shown.channel} />
          <CampaignStatusPill status={shown.status} />
        </>
      }
      onClose={onClose}
      secondary={
        <Button variant="secondary" size="sm" onClick={onClose}>
          {t.closeBtn}
        </Button>
      }
      tabs={[
        {
          id: "detail",
          label: t.campaignDetailTitle,
          panel: (
            <div className="cmp-form-stack">
              {err && <ErrorNotice>{err}</ErrorNotice>}
              <Detail
                label={shown.name}
                items={[
                  { key: "status", term: t.colStatus, value: shown.status },
                  {
                    key: "recipients",
                    term: t.colRecipients,
                    value: String(shown.recipientCount),
                  },
                  {
                    key: "source",
                    term: t.campaignRecipientSourceLabel,
                    value: detail?.recipientSource ?? (loadingDetail ? "..." : "—"),
                  },
                  {
                    key: "segment",
                    term: t.campaignSegmentLabel,
                    value: detail?.segmentId ?? "—",
                  },
                  {
                    key: "sentDelivered",
                    term: t.colDelivered,
                    value: `${stats.delivered} / ${stats.sent} (failed ${stats.failed})`,
                  },
                  {
                    key: "exclusions",
                    term: t.campaignExcludeCampaignsLabel,
                    value: detail
                      ? detail.audienceExclusions.campaignIds.join(", ") || "—"
                      : "—",
                  },
                ]}
              />

              <div className="cmp-action-bar">
                <Button variant="primary" size="sm" disabled={validating} onClick={handleValidate}>
                  {validating ? t.campaignValidating : t.campaignValidationBtn}
                </Button>
                {canEdit && shown.status === "DRAFT" && detail && (
                  <Button variant="secondary" size="sm" onClick={() => onEditDraft(detail)}>
                    {t.campaignEditDraftBtn}
                  </Button>
                )}
              </div>

              {validation && (
                <div className="cmp-panel-box">
                  <div className="cmp-row-between">
                    <h4>
                      {validation.valid
                        ? t.campaignValidationPassed
                        : t.campaignValidationFailed}
                    </h4>
                    <span className="cmp-mono">
                      {t.campaignEligibleCount}: {validation.recipientCount}
                    </span>
                  </div>
                  {validation.errors.length > 0 && (
                    <ul className="cmp-error-list">
                      {validation.errors.map((e, i) => (
                        <li key={i}>{e}</li>
                      ))}
                    </ul>
                  )}
                  {validation.preview && (
                    <div>
                      <p className="cmp-note-muted">
                        {t.campaignPreviewHeader}
                        {validation.preview.recipient
                          ? ` (${validation.preview.recipient})`
                          : ""}
                      </p>
                      <pre className="cmp-preview-body">
                        {validation.preview.subject
                          ? `Subject: ${validation.preview.subject}\n\n`
                          : ""}
                        {validation.preview.plainTextBody ??
                          validation.preview.body ??
                          validation.preview.htmlBody ??
                          ""}
                      </pre>
                    </div>
                  )}
                </div>
              )}

              <div className="cmp-boundary-callout">
                <strong>{t.campaignPortalHandoffTitle}</strong>
                <span>{t.campaignPortalHandoffBody}</span>
              </div>
            </div>
          ),
        },
      ]}
    />
  );
}

export function CampaignDraftDrawer({
  adapter,
  connection,
  editing,
  segments,
  campaigns,
  templates,
  prefillTemplate,
  onClose,
  onSaved,
}: {
  adapter: Adapter;
  connection: ConnectionTarget;
  editing: CampaignDetail | null;
  segments: CustomerSegment[];
  campaigns: CampaignSummary[];
  templates: WhatsAppTemplate[];
  prefillTemplate: WhatsAppTemplate | null;
  onClose: () => void;
  onSaved: (outcome: WriteOutcome<unknown>) => Promise<void>;
}) {
  const { t } = useLocale();
  const initialConfig = (editing?.channelConfig ?? {}) as Record<string, unknown>;
  const initialFields = {
    name: editing?.name ?? (prefillTemplate ? `${prefillTemplate.name} Draft` : ""),
    channel: (editing?.channel ?? (prefillTemplate ? "whatsapp" : "email")) as CampaignChannel,
    recipientSource: (editing?.recipientSource ?? "all") as CampaignRecipientSource,
    segmentId: editing?.segmentId ?? segments[0]?.id ?? "",
    recipientIdsText: (editing?.recipientIds ?? []).join(", "),
    excludeCampaignIdsText: (editing?.audienceExclusions.campaignIds ?? []).join(", "),
    subject: typeof initialConfig.subject === "string" ? initialConfig.subject : "",
    htmlBody: typeof initialConfig.htmlBody === "string" ? initialConfig.htmlBody : "",
    plainTextBody:
      typeof initialConfig.plainTextBody === "string" ? initialConfig.plainTextBody : "",
    smsBody: typeof initialConfig.body === "string" ? initialConfig.body : "",
    templateId:
      typeof initialConfig.templateId === "string"
        ? initialConfig.templateId
        : (prefillTemplate?.id ?? ""),
    waParamsText: Array.isArray(initialConfig.bodyParameters)
      ? (initialConfig.bodyParameters as string[]).join(", ")
      : "",
  };

  const [fields, setFields] = useState(initialFields);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useUnsavedEdits(initialFields, fields);

  const approvedTemplates = templates.filter((tpl) => tpl.status === "APPROVED");

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!fields.name.trim()) {
      setErr(t.nameRequiredError);
      return;
    }

    const parseCsv = (raw: string) =>
      raw
        .split(/[,\n]+/)
        .map((s) => s.trim())
        .filter(Boolean);

    const channelConfig: Record<string, unknown> =
      fields.channel === "email"
        ? {
            subject: fields.subject.trim(),
            htmlBody: fields.htmlBody,
            ...(fields.plainTextBody.trim() ? { plainTextBody: fields.plainTextBody.trim() } : {}),
          }
        : fields.channel === "whatsapp"
          ? {
              templateId: fields.templateId,
              ...(parseCsv(fields.waParamsText).length > 0
                ? { bodyParameters: parseCsv(fields.waParamsText) }
                : {}),
            }
          : { body: fields.smsBody };

    const excludedCampaigns = parseCsv(fields.excludeCampaignIdsText);
    const recipientIds = parseCsv(fields.recipientIdsText);

    setBusy(true);
    setErr(null);
    try {
      const outcome = editing
        ? await adapter.updateCampaign(connection, {
            campaignId: editing.id,
            name: fields.name.trim(),
            recipientSource: fields.recipientSource,
            segmentId: fields.recipientSource === "segment" ? fields.segmentId || null : null,
            ...(fields.recipientSource === "individual" ? { recipientIds } : {}),
            audienceExclusions: { accountIds: [], campaignIds: excludedCampaigns },
            channelConfig,
          })
        : await adapter.createCampaign(connection, {
            name: fields.name.trim(),
            channel: fields.channel,
            recipientSource: fields.recipientSource,
            ...(fields.recipientSource === "segment" && fields.segmentId
              ? { segmentId: fields.segmentId }
              : {}),
            ...(fields.recipientSource === "individual" ? { recipientIds } : {}),
            ...(excludedCampaigns.length > 0
              ? { audienceExclusions: { accountIds: [], campaignIds: excludedCampaigns } }
              : {}),
            channelConfig,
          });
      await onSaved(outcome);
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Failed to save DRAFT campaign.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <DrawerShell
      kind="campaign-draft"
      label={editing ? t.campaignEditTitle : t.campaignCreateTitle}
      title={editing ? t.campaignEditTitle : t.campaignCreateTitle}
      subtitle={t.campaignDraftGuardNote}
      onClose={onClose}
      secondary={
        <Button variant="secondary" size="sm" onClick={onClose}>
          {t.cancelBtn}
        </Button>
      }
      tabs={[
        {
          id: "form",
          label: editing ? t.campaignEditTitle : t.campaignCreateTitle,
          panel: (
            <form noValidate className="cmp-form-stack" onSubmit={handleSubmit}>
              {err && <ErrorNotice>{err}</ErrorNotice>}
              <Field label={t.campaignNameLabel} required>
                {(c) => (
                  <input
                    {...c}
                    className="field"
                    value={fields.name}
                    onChange={(e) => setFields((f) => ({ ...f, name: e.target.value }))}
                  />
                )}
              </Field>

              <div className="cmp-grid-2">
                <Field label={t.campaignChannelLabel}>
                  {(c) => (
                    <Select
                      id={c.id}
                      aria-label={t.campaignChannelLabel}
                      disabled={Boolean(editing)}
                      value={fields.channel}
                      onChange={(v) =>
                        setFields((f) => ({ ...f, channel: v as CampaignChannel }))
                      }
                      options={CAMPAIGN_CHANNELS.map((ch) => ({ value: ch, label: ch }))}
                    />
                  )}
                </Field>
                <Field label={t.campaignRecipientSourceLabel}>
                  {(c) => (
                    <Select
                      id={c.id}
                      aria-label={t.campaignRecipientSourceLabel}
                      value={fields.recipientSource}
                      onChange={(v) =>
                        setFields((f) => ({
                          ...f,
                          recipientSource: v as CampaignRecipientSource,
                        }))
                      }
                      options={[
                        { value: "all", label: t.sourceAll },
                        { value: "segment", label: t.sourceSegment },
                        { value: "individual", label: t.sourceIndividual },
                      ]}
                    />
                  )}
                </Field>
              </div>

              {fields.recipientSource === "segment" && (
                <Field label={t.campaignSegmentLabel}>
                  {(c) => (
                    <Select
                      id={c.id}
                      aria-label={t.campaignSegmentLabel}
                      value={fields.segmentId}
                      onChange={(v) => setFields((f) => ({ ...f, segmentId: v }))}
                      options={segments.map((s) => ({
                        value: s.id,
                        label: `${s.name} (${s.memberCount})`,
                      }))}
                    />
                  )}
                </Field>
              )}

              {fields.recipientSource === "individual" && (
                <Field label={t.campaignRecipientIdsLabel}>
                  {(c) => (
                    <textarea
                      {...c}
                      className="field"
                      rows={2}
                      value={fields.recipientIdsText}
                      onChange={(e) =>
                        setFields((f) => ({ ...f, recipientIdsText: e.target.value }))
                      }
                    />
                  )}
                </Field>
              )}

              <Field
                label={t.campaignExcludeCampaignsLabel}
                hint={campaigns.slice(0, 3).map((x) => x.id).join(", ")}
              >
                {(c) => (
                  <input
                    {...c}
                    className="field"
                    value={fields.excludeCampaignIdsText}
                    onChange={(e) =>
                      setFields((f) => ({ ...f, excludeCampaignIdsText: e.target.value }))
                    }
                  />
                )}
              </Field>

              {fields.channel === "email" && (
                <>
                  <Field label={t.campaignSubjectLabel}>
                    {(c) => (
                      <input
                        {...c}
                        className="field"
                        value={fields.subject}
                        onChange={(e) => setFields((f) => ({ ...f, subject: e.target.value }))}
                      />
                    )}
                  </Field>
                  <Field label={t.campaignHtmlBodyLabel}>
                    {(c) => (
                      <textarea
                        {...c}
                        className="field"
                        rows={4}
                        value={fields.htmlBody}
                        onChange={(e) => setFields((f) => ({ ...f, htmlBody: e.target.value }))}
                      />
                    )}
                  </Field>
                  <Field label={t.campaignPlainTextLabel}>
                    {(c) => (
                      <input
                        {...c}
                        className="field"
                        value={fields.plainTextBody}
                        onChange={(e) =>
                          setFields((f) => ({ ...f, plainTextBody: e.target.value }))
                        }
                      />
                    )}
                  </Field>
                </>
              )}

              {(fields.channel === "sms" || fields.channel === "push") && (
                <Field label={t.campaignSmsBodyLabel}>
                  {(c) => (
                    <textarea
                      {...c}
                      className="field"
                      rows={3}
                      value={fields.smsBody}
                      onChange={(e) => setFields((f) => ({ ...f, smsBody: e.target.value }))}
                    />
                  )}
                </Field>
              )}

              {fields.channel === "whatsapp" && (
                <>
                  {approvedTemplates.length === 0 ? (
                    <Notice>{t.campaignNoApprovedTemplates}</Notice>
                  ) : (
                    <Field label={t.campaignWaTemplateLabel}>
                      {(c) => (
                        <Select
                          id={c.id}
                          aria-label={t.campaignWaTemplateLabel}
                          value={fields.templateId}
                          onChange={(v) => setFields((f) => ({ ...f, templateId: v }))}
                          options={approvedTemplates.map((tpl) => ({
                            value: tpl.id,
                            label: `${tpl.name} (${tpl.language})`,
                          }))}
                        />
                      )}
                    </Field>
                  )}
                  <Field label={t.campaignWaBodyParamsLabel}>
                    {(c) => (
                      <input
                        {...c}
                        className="field"
                        value={fields.waParamsText}
                        onChange={(e) =>
                          setFields((f) => ({ ...f, waParamsText: e.target.value }))
                        }
                      />
                    )}
                  </Field>
                </>
              )}

              <div className="cmp-action-bar">
                <Button variant="primary" type="submit" disabled={busy}>
                  {busy ? t.savingBtn : t.campaignSaveDraftBtn}
                </Button>
              </div>
            </form>
          ),
        },
      ]}
    />
  );
}

export function SegmentDetailDrawer({
  adapter,
  connection,
  segment,
  canEdit,
  onClose,
  onEditSegment,
  onDeleted,
  onSavedMembers,
}: {
  adapter: Adapter;
  connection: ConnectionTarget;
  segment: CustomerSegment;
  canEdit: boolean;
  onClose: () => void;
  onEditSegment: (segment: CustomerSegment) => void;
  onDeleted: (outcome: WriteOutcome<unknown>) => Promise<void>;
  onSavedMembers: (outcome: WriteOutcome<unknown>) => Promise<void>;
}) {
  const { t } = useLocale();
  const [fresh, setFresh] = useState<CustomerSegment>(segment);
  const [members, setMembers] = useState<SegmentMember[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(true);
  const [staticIds, setStaticIds] = useState("");
  const [showStaticForm, setShowStaticForm] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoadingMembers(true);
    setErr(null);
    Promise.all([
      adapter.getSegment(connection, segment.id),
      adapter.getSegmentMembers(connection, segment.id, 15),
    ])
      .then(([seg, mems]) => {
        if (!active) return;
        if (seg) setFresh(seg);
        setMembers(mems.items);
        setStaticIds(mems.items.map((m) => m.id).join(", "));
      })
      .catch((e) => {
        if (active) setErr(e instanceof Error ? e.message : "Failed to load segment details.");
      })
      .finally(() => {
        if (active) setLoadingMembers(false);
      });
    return () => {
      active = false;
    };
  }, [adapter, connection.id, segment.id]);

  const handleSaveStatic = async (e: FormEvent) => {
    e.preventDefault();
    if (!canEdit || busy) return;
    const ids = staticIds
      .split(/[,\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    setBusy(true);
    setErr(null);
    try {
      const outcome = await adapter.setSegmentMembers(connection, fresh.id, ids);
      setShowStaticForm(false);
      await onSavedMembers(outcome);
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Failed to update static members.");
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!canEdit || busy) return;
    setBusy(true);
    setErr(null);
    try {
      const outcome = await adapter.deleteSegment(connection, fresh.id);
      setConfirmDelete(false);
      await onDeleted(outcome);
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Failed to delete segment.");
      setBusy(false);
    }
  };

  return (
    <>
      <DrawerShell
        kind="segment"
        label={fresh.name}
        title={fresh.name}
        subtitle={`${fresh.id} · ${formatShortDate(fresh.updatedAt ?? fresh.createdAt)}`}
        pills={
          <>
            <SegmentTypePill type={fresh.segmentType} />
            <span className="s-pill">{fresh.memberCount}</span>
          </>
        }
        onClose={onClose}
        secondary={
          <Button variant="secondary" size="sm" onClick={onClose}>
            {t.closeBtn}
          </Button>
        }
        tabs={[
          {
            id: "detail",
            label: t.segmentDetailTitle,
            panel: (
              <div className="cmp-form-stack">
                {err && <ErrorNotice>{err}</ErrorNotice>}
                <Detail
                  label={fresh.name}
                  items={[
                    { key: "type", term: t.colType, value: fresh.segmentType },
                    { key: "count", term: t.colMembers, value: String(fresh.memberCount) },
                    { key: "desc", term: t.segmentDescLabel, value: fresh.description ?? "—" },
                  ]}
                />

                {fresh.criteria && (
                  <div className="cmp-panel-box">
                    <h4>
                      {t.segmentCriteriaHeading} ({fresh.criteria.operator})
                    </h4>
                    {fresh.criteria.conditions.map((cond, idx) => (
                      <div key={idx} className="cmp-mono-muted">
                        {cond.type} {cond.operator}{" "}
                        {cond.threshold ?? cond.days ?? cond.value ?? ""}
                      </div>
                    ))}
                  </div>
                )}

                {canEdit && (
                  <div className="cmp-action-bar">
                    <Button variant="secondary" size="sm" onClick={() => onEditSegment(fresh)}>
                      {t.segmentEditBtn}
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setShowStaticForm((v) => !v)}
                    >
                      {t.segmentAssignMembersBtn}
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={busy}
                      onClick={() => setConfirmDelete(true)}
                    >
                      {t.segmentDeleteBtn}
                    </Button>
                  </div>
                )}

                {showStaticForm && canEdit && (
                  <form noValidate className="cmp-panel-box" onSubmit={handleSaveStatic}>
                    <h4>{t.segmentStaticIdsTitle}</h4>
                    <span className="cmp-note-muted">{t.segmentStaticIdsHint}</span>
                    <textarea
                      className="field"
                      rows={3}
                      aria-label={t.segmentStaticIdsTitle}
                      value={staticIds}
                      onChange={(e) => setStaticIds(e.target.value)}
                    />
                    <Button variant="primary" size="sm" type="submit" disabled={busy}>
                      {busy ? t.savingBtn : t.segmentSaveMembersBtn}
                    </Button>
                  </form>
                )}

                <div className="cmp-panel-box">
                  <h4>{t.segmentMembersHeading}</h4>
                  {loadingMembers ? (
                    <span className="cmp-note-muted">...</span>
                  ) : members.length === 0 ? (
                    <span className="cmp-note-muted">—</span>
                  ) : (
                    <table className="cmp-mini-table">
                      <thead>
                        <tr>
                          <th>Name</th>
                          <th>ID</th>
                          <th>Spend</th>
                        </tr>
                      </thead>
                      <tbody>
                        {members.map((m) => (
                          <tr key={m.id}>
                            <td>{m.name}</td>
                            <td className="cmp-mono-muted">{m.id}</td>
                            <td className="cmp-mono">{m.totalSpendings ?? "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            ),
          },
        ]}
      />
      {confirmDelete && (
        <ConfirmDialog
          title={t.segmentDeleteConfirmTitle}
          body={t.segmentDeleteConfirmBody}
          confirmLabel={t.segmentDeleteConfirmAction}
          pending={busy}
          error={err}
          onConfirm={handleConfirmDelete}
          onCancel={() => setConfirmDelete(false)}
        />
      )}
    </>
  );
}

export function SegmentFormDrawer({
  adapter,
  connection,
  editing,
  onClose,
  onSaved,
}: {
  adapter: Adapter;
  connection: ConnectionTarget;
  editing: CustomerSegment | null;
  onClose: () => void;
  onSaved: (outcome: WriteOutcome<unknown>) => Promise<void>;
}) {
  const { t } = useLocale();
  const initialConditions: SegmentCondition[] = editing?.criteria?.conditions.length
    ? editing.criteria.conditions
    : [{ type: "TOTAL_SPENDINGS", operator: "GTE", threshold: 1000 }];

  const initialFields = {
    name: editing?.name ?? "",
    description: editing?.description ?? "",
    segmentType: (editing?.segmentType ?? "DYNAMIC") as SegmentType,
    operator: (editing?.criteria?.operator ?? "AND") as "AND" | "OR",
    conditions: initialConditions,
  };

  const [fields, setFields] = useState(initialFields);
  const [previewCount, setPreviewCount] = useState<number | null>(null);
  const [previewBusy, setPreviewBusy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useUnsavedEdits(initialFields, fields);

  const buildCriteria = (): SegmentCriteria => ({
    operator: fields.operator,
    conditions: fields.conditions,
  });

  const handlePreview = async () => {
    if (previewBusy) return;
    setPreviewBusy(true);
    setErr(null);
    try {
      const count = await adapter.previewSegmentCount(connection, buildCriteria());
      setPreviewCount(count);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed to preview segment count.");
    } finally {
      setPreviewBusy(false);
    }
  };

  const updateCond = (idx: number, patch: Partial<SegmentCondition>) => {
    setFields((f) => ({
      ...f,
      conditions: f.conditions.map((c, i) => (i === idx ? { ...c, ...patch } : c)),
    }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!fields.name.trim()) {
      setErr(t.nameRequiredError);
      return;
    }
    setBusy(true);
    setErr(null);
    try {
      const outcome = editing
        ? await adapter.updateSegment(connection, {
            segmentId: editing.id,
            name: fields.name.trim(),
            description: fields.description.trim(),
            segmentType: fields.segmentType,
            criteria: fields.segmentType === "DYNAMIC" ? buildCriteria() : null,
          })
        : await adapter.createSegment(connection, {
            name: fields.name.trim(),
            ...(fields.description.trim() ? { description: fields.description.trim() } : {}),
            segmentType: fields.segmentType,
            ...(fields.segmentType === "DYNAMIC" ? { criteria: buildCriteria() } : {}),
          });
      await onSaved(outcome);
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Failed to save segment.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <DrawerShell
      kind="segment-form"
      label={editing ? t.segmentEditTitle : t.segmentCreateTitle}
      title={editing ? t.segmentEditTitle : t.segmentCreateTitle}
      onClose={onClose}
      secondary={
        <Button variant="secondary" size="sm" onClick={onClose}>
          {t.cancelBtn}
        </Button>
      }
      tabs={[
        {
          id: "form",
          label: editing ? t.segmentEditTitle : t.segmentCreateTitle,
          panel: (
            <form noValidate className="cmp-form-stack" onSubmit={handleSubmit}>
              {err && <ErrorNotice>{err}</ErrorNotice>}
              <Field label={t.segmentNameLabel} required>
                {(c) => (
                  <input
                    {...c}
                    className="field"
                    value={fields.name}
                    onChange={(e) => setFields((f) => ({ ...f, name: e.target.value }))}
                  />
                )}
              </Field>
              <Field label={t.segmentDescLabel}>
                {(c) => (
                  <input
                    {...c}
                    className="field"
                    value={fields.description}
                    onChange={(e) => setFields((f) => ({ ...f, description: e.target.value }))}
                  />
                )}
              </Field>
              <div className="cmp-grid-2">
                <Field label={t.segmentTypeLabel}>
                  {(c) => (
                    <Select
                      id={c.id}
                      aria-label={t.segmentTypeLabel}
                      value={fields.segmentType}
                      onChange={(v) =>
                        setFields((f) => ({ ...f, segmentType: v as SegmentType }))
                      }
                      options={[
                        { value: "DYNAMIC", label: t.segmentDynamic },
                        { value: "STATIC", label: t.segmentStatic },
                      ]}
                    />
                  )}
                </Field>
                {fields.segmentType === "DYNAMIC" && (
                  <Field label={t.segmentOperatorLabel}>
                    {(c) => (
                      <Select
                        id={c.id}
                        aria-label={t.segmentOperatorLabel}
                        value={fields.operator}
                        onChange={(v) =>
                          setFields((f) => ({ ...f, operator: v as "AND" | "OR" }))
                        }
                        options={[
                          { value: "AND", label: "AND" },
                          { value: "OR", label: "OR" },
                        ]}
                      />
                    )}
                  </Field>
                )}
              </div>

              {fields.segmentType === "DYNAMIC" && (
                <div className="cmp-panel-box">
                  <div className="cmp-row-between">
                    <h4>{t.segmentCriteriaHeading}</h4>
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={previewBusy}
                      onClick={handlePreview}
                    >
                      {previewBusy ? t.segmentPreviewing : t.segmentPreviewCountBtn}
                    </Button>
                  </div>
                  {previewCount !== null && (
                    <Notice>
                      {t.segmentMatchedCount}: <strong>{previewCount}</strong>
                    </Notice>
                  )}
                  {fields.conditions.map((cond, idx) => {
                    const isDays =
                      cond.type.includes("DAYS") || cond.type === "DAYS_SINCE_LAST_ORDER";
                    const numVal = isDays ? (cond.days ?? 30) : (cond.threshold ?? 0);
                    return (
                      <div key={idx} className="cmp-rule-row">
                        <Field label={t.segmentRuleMetricLabel}>
                          {(c) => (
                            <Select
                              id={c.id}
                              aria-label={t.segmentRuleMetricLabel}
                              value={cond.type}
                              onChange={(v) => updateCond(idx, { type: v })}
                              options={SEGMENT_CONDITION_TYPES.map((ct) => ({
                                value: ct,
                                label: ct,
                              }))}
                            />
                          )}
                        </Field>
                        <Field label={t.segmentRuleOpLabel}>
                          {(c) => (
                            <Select
                              id={c.id}
                              aria-label={t.segmentRuleOpLabel}
                              value={cond.operator}
                              onChange={(v) => updateCond(idx, { operator: v })}
                              options={SEGMENT_OPERATORS.map((op) => ({ value: op, label: op }))}
                            />
                          )}
                        </Field>
                        <Field label={t.segmentRuleValLabel}>
                          {(c) => (
                            <input
                              {...c}
                              className="field"
                              type="number"
                              value={String(numVal)}
                              onChange={(e) => {
                                const n = Number(e.target.value || 0);
                                updateCond(
                                  idx,
                                  isDays
                                    ? { days: n, threshold: undefined }
                                    : { threshold: n, days: undefined },
                                );
                              }}
                            />
                          )}
                        </Field>
                        {fields.conditions.length > 1 && (
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() =>
                              setFields((f) => ({
                                ...f,
                                conditions: f.conditions.filter((_, i) => i !== idx),
                              }))
                            }
                          >
                            ×
                          </Button>
                        )}
                      </div>
                    );
                  })}
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      setFields((f) => ({
                        ...f,
                        conditions: [
                          ...f.conditions,
                          { type: "VISIT_COUNT", operator: "GTE", threshold: 2 },
                        ],
                      }))
                    }
                  >
                    + {t.segmentAddRuleBtn}
                  </Button>
                </div>
              )}

              <div className="cmp-action-bar">
                <Button variant="primary" type="submit" disabled={busy}>
                  {busy ? t.savingBtn : t.saveBtn}
                </Button>
              </div>
            </form>
          ),
        },
      ]}
    />
  );
}

export function TemplateDetailDrawer({
  template,
  canDraftCampaign,
  onClose,
  onUseInDraft,
}: {
  template: WhatsAppTemplate;
  canDraftCampaign: boolean;
  onClose: () => void;
  onUseInDraft: (template: WhatsAppTemplate) => void;
}) {
  const { t } = useLocale();
  const placeholders = extractTemplatePlaceholders(template.body);

  return (
    <DrawerShell
      kind="template"
      label={template.name}
      title={template.name}
      subtitle={`${template.templateName} · ${formatShortDate(template.createdAt)}`}
      pills={<TemplateStatusPill status={template.status} />}
      onClose={onClose}
      secondary={
        <Button variant="secondary" size="sm" onClick={onClose}>
          {t.closeBtn}
        </Button>
      }
      tabs={[
        {
          id: "detail",
          label: t.templateDetailTitle,
          panel: (
            <div className="cmp-form-stack">
              <Detail
                label={template.name}
                items={[
                  { key: "cat", term: t.colCategory, value: template.category },
                  { key: "lang", term: t.colLanguage, value: template.language },
                  { key: "status", term: t.colStatus, value: template.status },
                  {
                    key: "vars",
                    term: "Placeholders",
                    value: placeholders.join(", ") || "None",
                  },
                ]}
              />
              <pre className="cmp-preview-body">{template.body}</pre>
              {canDraftCampaign && template.status === "APPROVED" && (
                <div>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => onUseInDraft(template)}
                  >
                    {t.templateDraftCampaignBtn}
                  </Button>
                </div>
              )}
              <div className="cmp-warn-callout">
                <strong>{t.templateMetaNoticeTitle}</strong>
                <span>{t.templateMetaNoticeBody}</span>
              </div>
            </div>
          ),
        },
      ]}
    />
  );
}

export function TemplateCreateDrawer({
  adapter,
  connection,
  onClose,
  onCreated,
}: {
  adapter: Adapter;
  connection: ConnectionTarget;
  onClose: () => void;
  onCreated: (outcome: WriteOutcome<unknown>) => Promise<void>;
}) {
  const { t } = useLocale();
  const initialFields = {
    name: "",
    category: "UTILITY" as TemplateCategory,
    language: "en_US",
    headerText: "",
    message: "",
    footer: "",
    variableSamplesJson: '{"1":"Alex"}',
  };
  const [fields, setFields] = useState(initialFields);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useUnsavedEdits(initialFields, fields);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!fields.name.trim()) {
      setErr(t.nameRequiredError);
      return;
    }
    if (!fields.message.trim()) {
      setErr(t.messageRequiredError);
      return;
    }
    let samples: Record<string, string> | undefined;
    if (fields.variableSamplesJson.trim()) {
      try {
        const parsed = JSON.parse(fields.variableSamplesJson) as unknown;
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
          setErr(t.invalidJsonError);
          return;
        }
        samples = parsed as Record<string, string>;
      } catch {
        setErr(t.invalidJsonError);
        return;
      }
    }

    setBusy(true);
    setErr(null);
    try {
      const outcome = await adapter.createTemplate(connection, {
        name: fields.name.trim(),
        category: fields.category,
        message: fields.message,
        ...(fields.language.trim() ? { language: fields.language.trim() } : {}),
        ...(fields.headerText.trim() ? { headerText: fields.headerText.trim() } : {}),
        ...(fields.footer.trim() ? { footer: fields.footer.trim() } : {}),
        ...(samples ? { variableSamples: samples } : {}),
      });
      await onCreated(outcome);
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Failed to submit WhatsApp template.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <DrawerShell
      kind="template-create"
      label={t.templateCreateTitle}
      title={t.templateCreateTitle}
      onClose={onClose}
      secondary={
        <Button variant="secondary" size="sm" onClick={onClose}>
          {t.cancelBtn}
        </Button>
      }
      tabs={[
        {
          id: "form",
          label: t.templateCreateTitle,
          panel: (
            <form noValidate className="cmp-form-stack" onSubmit={handleSubmit}>
              {err && <ErrorNotice>{err}</ErrorNotice>}
              <div className="cmp-warn-callout">
                <strong>{t.templateMetaNoticeTitle}</strong>
                <span>{t.templateMetaNoticeBody}</span>
              </div>
              <Field label={t.templateNameLabel} required>
                {(c) => (
                  <input
                    {...c}
                    className="field"
                    value={fields.name}
                    onChange={(e) => setFields((f) => ({ ...f, name: e.target.value }))}
                  />
                )}
              </Field>
              <div className="cmp-grid-2">
                <Field label={t.templateCategoryLabel}>
                  {(c) => (
                    <Select
                      id={c.id}
                      aria-label={t.templateCategoryLabel}
                      value={fields.category}
                      onChange={(v) =>
                        setFields((f) => ({ ...f, category: v as TemplateCategory }))
                      }
                      options={TEMPLATE_CATEGORIES.map((cat) => ({ value: cat, label: cat }))}
                    />
                  )}
                </Field>
                <Field label={t.templateLanguageLabel}>
                  {(c) => (
                    <input
                      {...c}
                      className="field"
                      value={fields.language}
                      onChange={(e) => setFields((f) => ({ ...f, language: e.target.value }))}
                    />
                  )}
                </Field>
              </div>
              <Field label={t.templateHeaderLabel}>
                {(c) => (
                  <input
                    {...c}
                    className="field"
                    value={fields.headerText}
                    onChange={(e) => setFields((f) => ({ ...f, headerText: e.target.value }))}
                  />
                )}
              </Field>
              <Field label={t.templateBodyLabel} required>
                {(c) => (
                  <textarea
                    {...c}
                    className="field"
                    rows={4}
                    value={fields.message}
                    onChange={(e) => setFields((f) => ({ ...f, message: e.target.value }))}
                  />
                )}
              </Field>
              <Field label={t.templateFooterLabel}>
                {(c) => (
                  <input
                    {...c}
                    className="field"
                    value={fields.footer}
                    onChange={(e) => setFields((f) => ({ ...f, footer: e.target.value }))}
                  />
                )}
              </Field>
              <Field label={t.templateSamplesLabel}>
                {(c) => (
                  <input
                    {...c}
                    className="field"
                    value={fields.variableSamplesJson}
                    onChange={(e) =>
                      setFields((f) => ({ ...f, variableSamplesJson: e.target.value }))
                    }
                  />
                )}
              </Field>
              <div className="cmp-action-bar">
                <Button variant="primary" type="submit" disabled={busy}>
                  {busy ? t.savingBtn : t.templateSubmitBtn}
                </Button>
              </div>
            </form>
          ),
        },
      ]}
    />
  );
}
