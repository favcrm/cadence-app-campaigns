import { Button, ErrorNotice, Loading, Notice } from "@cadence/screen-ui";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { onWrite, type Section } from "../../bridge/services";
import { scopeError, useCanvasReadOnly, useScope } from "../../bridge/scope";
import { clientFor } from "../../bridge/services";
import {
  createFavcrmMcpAdapter,
  hasCampaignsReadScope,
  hasCampaignsWriteScope,
  hasCrmReadScope,
  hasCrmWriteScope,
  isModuleDisabledError,
  type ConnectionTarget,
} from "../../domain/favcrm-mcp-adapter";
import type {
  CampaignDetail,
  CampaignSummary,
  ConnectionResolution,
  CustomerSegment,
  WhatsAppTemplate,
  WriteOutcome,
} from "../../domain/types";
import {
  CampaignDetailDrawer,
  CampaignDraftDrawer,
  SegmentDetailDrawer,
  SegmentFormDrawer,
  TemplateCreateDrawer,
  TemplateDetailDrawer,
} from "./CampaignsDrawers";
import { CampaignsLocaleProvider, useLocale } from "./locale";
import {
  ConnectionBanner,
  MissingScopeCard,
  ModuleDisabledCard,
  StatusPill,
  WriteScopeBanner,
} from "./uiParts";
import { CampaignsView, SegmentsView, TemplatesView } from "./Views";
import "./campaigns.css";

const HOST_PUSH_TIMEOUT_MS = 15000;

function initialLocale(): "en" | "zh-TW" {
  return typeof navigator !== "undefined" && /^zh\b/i.test(navigator.language ?? "")
    ? "zh-TW"
    : "en";
}

export default function CampaignsScreen() {
  const snapshot = useScope();
  const locale = useRef<"en" | "zh-TW">(initialLocale());
  if (snapshot) locale.current = snapshot.presentationLocale;
  return (
    <CampaignsLocaleProvider locale={locale.current}>
      <Mounted />
    </CampaignsLocaleProvider>
  );
}

function Mounted() {
  const { t } = useLocale();
  const snapshot = useScope();
  const canvas = useCanvasReadOnly();
  const [unreachable, setUnreachable] = useState(false);

  useEffect(() => {
    if (snapshot) return;
    const timer = setTimeout(() => setUnreachable(true), HOST_PUSH_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [snapshot]);

  const adapter = useMemo(
    () => (snapshot ? createFavcrmMcpAdapter(clientFor(snapshot.scope)) : null),
    [snapshot?.scope.installId, snapshot?.scope.digest],
  );

  const [connState, setConnState] = useState<ConnectionResolution | null>(null);
  const [loadErr, setLoadErr] = useState<string | null>(null);
  const [moduleDisabled, setModuleDisabled] = useState(false);
  const [noticeBanner, setNoticeBanner] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [connectBusy, setConnectBusy] = useState(false);

  const [campaigns, setCampaigns] = useState<CampaignSummary[]>([]);
  const [segments, setSegments] = useState<CustomerSegment[]>([]);
  const [templates, setTemplates] = useState<WhatsAppTemplate[]>([]);

  const [detailCampaign, setDetailCampaign] = useState<CampaignSummary | null>(null);
  const [draftCampaignOpen, setDraftCampaignOpen] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState<CampaignDetail | null>(null);
  const [prefillTemplate, setPrefillTemplate] = useState<WhatsAppTemplate | null>(null);

  const [detailSegment, setDetailSegment] = useState<CustomerSegment | null>(null);
  const [segmentFormOpen, setSegmentFormOpen] = useState(false);
  const [editingSegment, setEditingSegment] = useState<CustomerSegment | null>(null);

  const [detailTemplate, setDetailTemplate] = useState<WhatsAppTemplate | null>(null);
  const [templateCreateOpen, setTemplateCreateOpen] = useState(false);

  const activeSection: Section = snapshot?.route.section ?? "campaigns";
  const routeTargetId = snapshot?.route.params?.id ?? snapshot?.route.record_id ?? null;

  const campaignsRef = useRef<CampaignSummary[]>(campaigns);
  campaignsRef.current = campaigns;
  const segmentsRef = useRef<CustomerSegment[]>(segments);
  segmentsRef.current = segments;
  const templatesRef = useRef<WhatsAppTemplate[]>(templates);
  templatesRef.current = templates;
  const sectionRef = useRef<Section>(activeSection);
  sectionRef.current = activeSection;
  const routeTargetIdRef = useRef<string | null>(routeTargetId);
  routeTargetIdRef.current = routeTargetId;
  const requestSeqRef = useRef(0);
  const lastSectionKeyRef = useRef("");

  useEffect(() => {
    setDetailCampaign(null);
    setDetailSegment(null);
    setDetailTemplate(null);
  }, [activeSection]);

  const loadSection = useCallback(
    async (
      target: ConnectionTarget,
      resolution: ConnectionResolution,
      targetSection: Section,
      explicitTargetId: string | null = routeTargetIdRef.current,
    ) => {
      if (!adapter || !resolution.connection) return;
      const conn = resolution.connection;
      const canReadCampaigns = hasCampaignsReadScope(conn);
      const canReadCrm = hasCrmReadScope(conn);
      const seq = ++requestSeqRef.current;

      setBusy(true);
      setLoadErr(null);
      setModuleDisabled(false);

      try {
        if (targetSection === "campaigns" && canReadCampaigns) {
          const [cmpRes, segRes, tplRes] = await Promise.all([
            adapter.listCampaigns(target, { limit: 100 }),
            canReadCrm ? adapter.listSegments(target, { limit: 50 }).catch(() => []) : Promise.resolve([]),
            adapter.listTemplates(target, 50).catch(() => []),
          ]);
          if (seq !== requestSeqRef.current || sectionRef.current !== targetSection) return;
          setCampaigns(cmpRes.items);
          setSegments(segRes);
          setTemplates(tplRes);
          if (explicitTargetId) {
            const match = cmpRes.items.find((c) => c.id === explicitTargetId);
            if (match) {
              setDetailCampaign(match);
            } else {
              const direct = await adapter.getCampaign(target, explicitTargetId).catch(() => null);
              if (direct && seq === requestSeqRef.current && sectionRef.current === targetSection) {
                setDetailCampaign(direct);
              }
            }
          }
        } else if (targetSection === "segments" && canReadCrm) {
          const rows = await adapter.listSegments(target, { limit: 100 });
          if (seq !== requestSeqRef.current || sectionRef.current !== targetSection) return;
          setSegments(rows);
          if (explicitTargetId) {
            const match = rows.find((s) => s.id === explicitTargetId);
            if (match) {
              setDetailSegment(match);
            } else {
              const direct = await adapter.getSegment(target, explicitTargetId).catch(() => null);
              if (direct && seq === requestSeqRef.current && sectionRef.current === targetSection) {
                setDetailSegment(direct);
              }
            }
          }
        } else if (targetSection === "templates" && canReadCampaigns) {
          const rows = await adapter.listTemplates(target, 100);
          if (seq !== requestSeqRef.current || sectionRef.current !== targetSection) return;
          setTemplates(rows);
          if (explicitTargetId) {
            const match = rows.find((tpl) => tpl.id === explicitTargetId || tpl.templateName === explicitTargetId);
            if (match) setDetailTemplate(match);
          }
        }
      } catch (err) {
        if (seq !== requestSeqRef.current || sectionRef.current !== targetSection) return;
        if (isModuleDisabledError(err)) {
          setModuleDisabled(true);
        } else {
          setLoadErr(err instanceof Error ? err.message : "Failed to load FavCRM data.");
        }
      } finally {
        if (seq === requestSeqRef.current) setBusy(false);
      }
    },
    [adapter],
  );

  const refreshAll = useCallback(async () => {
    if (!adapter || !snapshot) return;
    setBusy(true);
    setLoadErr(null);
    const res = await adapter.listConnections();
    setConnState(res);
    if (res.state === "connected" && res.connection) {
      await loadSection(
        { id: res.connection.id, revision: res.connection.revision },
        res,
        sectionRef.current,
        routeTargetIdRef.current,
      );
    } else {
      setBusy(false);
    }
  }, [adapter, snapshot?.scope.installId, snapshot?.scope.digest, loadSection]);

  useEffect(() => {
    if (!adapter || !snapshot) return;
    const key = `${snapshot.scope.installId}:${snapshot.scope.digest}:${activeSection}:${routeTargetId ?? ""}`;
    if (key === lastSectionKeyRef.current) return;
    lastSectionKeyRef.current = key;
    if (connState?.state === "connected" && connState.connection) {
      void loadSection(
        { id: connState.connection.id, revision: connState.connection.revision },
        connState,
        activeSection,
        routeTargetId,
      );
    } else {
      void refreshAll();
    }
  }, [
    adapter,
    snapshot,
    activeSection,
    routeTargetId,
    connState?.state,
    connState?.connection?.id,
    connState?.connection?.revision,
    loadSection,
    refreshAll,
  ]);

  useEffect(() => onWrite(() => void refreshAll()), [refreshAll]);

  const handleConnect = async (writeScopes: boolean, reconnectId?: string | null) => {
    if (!adapter || connectBusy) return;
    setConnectBusy(true);
    setLoadErr(null);
    try {
      await adapter.startConnect(activeSection, writeScopes, reconnectId);
      await refreshAll();
    } catch (err) {
      setLoadErr(err instanceof Error ? err.message : "Could not start FavCRM authorization.");
    } finally {
      setConnectBusy(false);
    }
  };

  if (!snapshot) {
    if (unreachable) {
      return (
        <div className="app-outlet cmp-root">
          <ErrorNotice>{scopeError() ?? "Campaigns host frame could not initialize."}</ErrorNotice>
        </div>
      );
    }
    return (
      <div className="app-outlet cmp-root">
        <Loading>{t.loadingApp}</Loading>
      </div>
    );
  }

  const canConnect = snapshot.actions.includes("mcp.connect");
  const canCall = snapshot.actions.includes("mcp.call");
  const conn = connState?.connection ?? null;
  const connTarget: ConnectionTarget | null = conn ? { id: conn.id, revision: conn.revision } : null;
  const canCampaignsWrite = !canvas && hasCampaignsWriteScope(conn);
  const canCrmWrite = !canvas && hasCrmWriteScope(conn);
  const needsWriteUpgrade =
    !canvas &&
    connState?.state === "connected" &&
    (!hasCampaignsWriteScope(conn) || !hasCrmWriteScope(conn));

  const sectionReadMissing =
    connState?.state === "connected" &&
    ((activeSection === "segments" && !hasCrmReadScope(conn)) ||
      ((activeSection === "campaigns" || activeSection === "templates") &&
        !hasCampaignsReadScope(conn)));

  const onMutated = async (outcome: WriteOutcome<unknown>, defaultMsg: string) => {
    setDraftCampaignOpen(false);
    setEditingCampaign(null);
    setPrefillTemplate(null);
    setDetailCampaign(null);
    setSegmentFormOpen(false);
    setEditingSegment(null);
    setDetailSegment(null);
    setTemplateCreateOpen(false);
    setDetailTemplate(null);
    setNoticeBanner(
      outcome.pendingApproval
        ? `${t.approvalQueuedNotice}${outcome.approvalId ? ` (${outcome.approvalId})` : ""}`
        : outcome.message ?? defaultMsg,
    );
    await refreshAll();
  };

  const sectionTitle =
    activeSection === "segments"
      ? t.segmentsHeadline
      : activeSection === "templates"
        ? t.templatesHeadline
        : t.campaignsHeadline;
  const sectionSub =
    activeSection === "segments"
      ? t.segmentsSubhead
      : activeSection === "templates"
        ? t.templatesSubhead
        : t.campaignsSubhead;

  return (
    <div className="app-outlet cmp-root">
      <div className="cmp-row-between">
        <div>
          <div className="cmp-header-meta">
            <h2 className="cmp-title">{sectionTitle}</h2>
            <StatusPill tone="info" label={t.poweredBy} />
          </div>
          <p className="cmp-subtitle">{sectionSub}</p>
        </div>
        <div className="cmp-actions">
          {connState?.state === "connected" && !canvas && (
            <>
              {activeSection === "campaigns" && canCampaignsWrite && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    setEditingCampaign(null);
                    setPrefillTemplate(null);
                    setDraftCampaignOpen(true);
                  }}
                >
                  + {t.newCampaignBtn}
                </Button>
              )}
              {activeSection === "segments" && canCrmWrite && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    setEditingSegment(null);
                    setSegmentFormOpen(true);
                  }}
                >
                  + {t.newSegmentBtn}
                </Button>
              )}
              {activeSection === "templates" && canCampaignsWrite && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setTemplateCreateOpen(true)}
                >
                  + {t.newTemplateBtn}
                </Button>
              )}
            </>
          )}
          <Button variant="secondary" size="sm" disabled={busy || !canCall} onClick={() => void refreshAll()}>
            {t.refreshBtn}
          </Button>
        </div>
      </div>

      {noticeBanner && (
        <Notice>
          <div className="cmp-row-between">
            <span>{noticeBanner}</span>
            <Button variant="secondary" size="sm" onClick={() => setNoticeBanner(null)}>
              {t.closeBtn}
            </Button>
          </div>
        </Notice>
      )}

      {loadErr && <ErrorNotice>{loadErr}</ErrorNotice>}

      {connState && connState.state !== "connected" && (
        <ConnectionBanner
          resolution={connState}
          canConnect={canConnect}
          busy={connectBusy || busy}
          error={loadErr}
          onConnect={(id) => void handleConnect(false, id)}
          onRetry={() => void refreshAll()}
        />
      )}

      {needsWriteUpgrade && canConnect && (
        <WriteScopeBanner
          busy={connectBusy}
          onAuthorizeWrite={() => void handleConnect(true, conn?.id)}
        />
      )}

      {moduleDisabled && <ModuleDisabledCard />}

      {sectionReadMissing && (
        <MissingScopeCard
          scopeName={activeSection === "segments" ? "crm:read" : "campaigns:read"}
          canConnect={canConnect}
          busy={connectBusy}
          onAuthorize={() => void handleConnect(false, conn?.id)}
        />
      )}

      {connState?.state === "connected" && !moduleDisabled && !sectionReadMissing && (
        <>
          {busy &&
            campaigns.length === 0 &&
            segments.length === 0 &&
            templates.length === 0 && <Loading>{t.loadingApp}</Loading>}

          {activeSection === "campaigns" && (
            <CampaignsView campaigns={campaigns} onSelectCampaign={setDetailCampaign} />
          )}

          {activeSection === "segments" && (
            <SegmentsView segments={segments} onSelectSegment={setDetailSegment} />
          )}

          {activeSection === "templates" && (
            <TemplatesView
              templates={templates}
              canDraftCampaign={canCampaignsWrite}
              onSelectTemplate={setDetailTemplate}
              onUseInDraft={(tpl) => {
                setDetailTemplate(null);
                setEditingCampaign(null);
                setPrefillTemplate(tpl);
                setDraftCampaignOpen(true);
              }}
            />
          )}
        </>
      )}

      {adapter && connTarget && detailCampaign && (
        <CampaignDetailDrawer
          adapter={adapter}
          connection={connTarget}
          campaign={detailCampaign}
          canEdit={canCampaignsWrite}
          onClose={() => setDetailCampaign(null)}
          onEditDraft={(detail) => {
            setDetailCampaign(null);
            setPrefillTemplate(null);
            setEditingCampaign(detail);
            setDraftCampaignOpen(true);
          }}
        />
      )}

      {adapter && connTarget && draftCampaignOpen && (
        <CampaignDraftDrawer
          adapter={adapter}
          connection={connTarget}
          editing={editingCampaign}
          segments={segments}
          campaigns={campaigns}
          templates={templates}
          prefillTemplate={prefillTemplate}
          onClose={() => {
            setDraftCampaignOpen(false);
            setEditingCampaign(null);
            setPrefillTemplate(null);
          }}
          onSaved={(outcome) => onMutated(outcome, t.campaignCreatedMsg)}
        />
      )}

      {adapter && connTarget && detailSegment && (
        <SegmentDetailDrawer
          adapter={adapter}
          connection={connTarget}
          segment={detailSegment}
          canEdit={canCrmWrite}
          onClose={() => setDetailSegment(null)}
          onEditSegment={(seg) => {
            setDetailSegment(null);
            setEditingSegment(seg);
            setSegmentFormOpen(true);
          }}
          onDeleted={(outcome) => onMutated(outcome, t.segmentDeletedMsg)}
          onSavedMembers={(outcome) => onMutated(outcome, t.segmentSavedMsg)}
        />
      )}

      {adapter && connTarget && segmentFormOpen && (
        <SegmentFormDrawer
          adapter={adapter}
          connection={connTarget}
          editing={editingSegment}
          onClose={() => {
            setSegmentFormOpen(false);
            setEditingSegment(null);
          }}
          onSaved={(outcome) => onMutated(outcome, t.segmentSavedMsg)}
        />
      )}

      {detailTemplate && (
        <TemplateDetailDrawer
          template={detailTemplate}
          canDraftCampaign={canCampaignsWrite}
          onClose={() => setDetailTemplate(null)}
          onUseInDraft={(tpl) => {
            setDetailTemplate(null);
            setEditingCampaign(null);
            setPrefillTemplate(tpl);
            setDraftCampaignOpen(true);
          }}
        />
      )}

      {adapter && connTarget && templateCreateOpen && (
        <TemplateCreateDrawer
          adapter={adapter}
          connection={connTarget}
          onClose={() => setTemplateCreateOpen(false)}
          onCreated={(outcome) => onMutated(outcome, t.templateSubmittedMsg)}
        />
      )}
    </div>
  );
}
