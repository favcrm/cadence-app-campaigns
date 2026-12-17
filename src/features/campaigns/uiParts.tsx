import { Button, ErrorNotice, Notice } from "@cadence/screen-ui";
import type {
  CampaignChannel,
  CampaignStatus,
  ConnectionResolution,
  SegmentType,
  TemplateStatus,
} from "../../domain/types";
import { useLocale } from "./locale";

export type PillTone = "neutral" | "ok" | "warn" | "fail" | "info";

export function StatusPill({ tone = "neutral", label }: { tone?: PillTone; label: string }) {
  return (
    <span className="s-pill" data-tone={tone}>
      {label}
    </span>
  );
}

export function ChannelPill({ channel }: { channel: CampaignChannel }) {
  const { t } = useLocale();
  const label =
    channel === "email"
      ? t.channelEmail
      : channel === "sms"
        ? t.channelSms
        : channel === "whatsapp"
          ? t.channelWhatsapp
          : t.channelPush;
  return <StatusPill tone="info" label={label} />;
}

export function CampaignStatusPill({ status }: { status: CampaignStatus }) {
  const { t } = useLocale();
  const labelMap: Record<CampaignStatus, string> = {
    DRAFT: t.statusDraft,
    SCHEDULED: t.statusScheduled,
    SENDING: t.statusSending,
    SENT: t.statusSent,
    PARTIALLY_SENT: t.statusPartiallySent,
    PAUSED: t.statusPaused,
    CANCELLED: t.statusCancelled,
    FAILED: t.statusFailed,
  };
  const tone: PillTone =
    status === "SENT"
      ? "ok"
      : status === "SCHEDULED" || status === "SENDING"
        ? "info"
        : status === "FAILED" || status === "CANCELLED"
          ? "fail"
          : "warn";
  return <StatusPill tone={tone} label={labelMap[status]} />;
}

export function SegmentTypePill({ type }: { type: SegmentType }) {
  const { t } = useLocale();
  return (
    <StatusPill
      tone={type === "DYNAMIC" ? "info" : "neutral"}
      label={type === "DYNAMIC" ? t.segmentDynamic : t.segmentStatic}
    />
  );
}

export function TemplateStatusPill({ status }: { status: TemplateStatus }) {
  const { t } = useLocale();
  const labelMap: Record<TemplateStatus, string> = {
    APPROVED: t.tplApproved,
    PENDING: t.tplPending,
    REJECTED: t.tplRejected,
    PAUSED: t.tplPaused,
    DISABLED: t.tplDisabled,
  };
  const tone: PillTone =
    status === "APPROVED"
      ? "ok"
      : status === "REJECTED"
        ? "fail"
        : status === "PENDING"
          ? "warn"
          : "neutral";
  return <StatusPill tone={tone} label={labelMap[status]} />;
}

export function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  return iso.length >= 10 ? iso.slice(0, 10) : iso;
}

export function ConnectionBanner({
  resolution,
  canConnect,
  busy,
  error,
  onConnect,
  onRetry,
}: {
  resolution: ConnectionResolution;
  canConnect: boolean;
  busy: boolean;
  error: string | null;
  onConnect: (reconnectId?: string | null) => void;
  onRetry: () => void;
}) {
  const { t } = useLocale();

  if (resolution.state === "refused") {
    return (
      <div className="s-connect-card" role="region" aria-label={t.moduleDisabledTitle}>
        <h3>FavCRM</h3>
        <ErrorNotice>{error ?? resolution.message ?? t.moduleDisabledBody}</ErrorNotice>
        <Button variant="secondary" size="sm" disabled={busy} onClick={onRetry}>
          {t.refreshBtn}
        </Button>
      </div>
    );
  }

  if (resolution.state === "ambiguous") {
    return (
      <div className="s-connect-card" role="region" aria-label={t.ambiguousTitle}>
        <h3>{t.ambiguousTitle}</h3>
        <p>{t.ambiguousBody}</p>
        <Button variant="secondary" size="sm" disabled={busy} onClick={onRetry}>
          {t.refreshBtn}
        </Button>
      </div>
    );
  }

  if (resolution.state === "needs_reauth") {
    return (
      <div className="s-connect-card" role="region" aria-label={t.reauthTitle}>
        <h3>{t.reauthTitle}</h3>
        <p>{t.reauthBody}</p>
        {error && <ErrorNotice>{error}</ErrorNotice>}
        {canConnect && (
          <Button
            variant="primary"
            size="sm"
            disabled={busy}
            onClick={() => onConnect(resolution.connection?.id)}
          >
            {busy ? t.connectingBtn : t.reauthBtn}
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="s-connect-card" role="region" aria-label={t.connectTitle}>
      <h3>{t.connectTitle}</h3>
      <p>{t.connectBody}</p>
      {error && <ErrorNotice>{error}</ErrorNotice>}
      {canConnect && (
        <Button variant="primary" size="sm" disabled={busy} onClick={() => onConnect(null)}>
          {busy ? t.connectingBtn : t.connectBtn}
        </Button>
      )}
    </div>
  );
}

export function WriteScopeBanner({
  busy,
  onAuthorizeWrite,
}: {
  busy: boolean;
  onAuthorizeWrite: () => void;
}) {
  const { t } = useLocale();
  return (
    <Notice>
      <div className="cmp-row-between">
        <span className="cmp-note-muted">{t.readOnlyNotice}</span>
        <Button variant="primary" size="sm" disabled={busy} onClick={onAuthorizeWrite}>
          {busy ? t.connectingBtn : t.enableWriteBtn}
        </Button>
      </div>
    </Notice>
  );
}

export function MissingScopeCard({
  scopeName,
  canConnect,
  busy,
  onAuthorize,
}: {
  scopeName: string;
  canConnect: boolean;
  busy: boolean;
  onAuthorize: () => void;
}) {
  const { t } = useLocale();
  return (
    <div className="s-connect-card" role="region" aria-label={t.reauthTitle}>
      <h3>{t.reauthTitle}</h3>
      <p>{`${t.reauthBody} (${scopeName})`}</p>
      {canConnect && (
        <Button variant="primary" size="sm" disabled={busy} onClick={onAuthorize}>
          {busy ? t.connectingBtn : t.enableWriteBtn}
        </Button>
      )}
    </div>
  );
}

export function ModuleDisabledCard() {
  const { t } = useLocale();
  return (
    <div className="s-connect-card">
      <h3>{t.moduleDisabledTitle}</h3>
      <p>{t.moduleDisabledBody}</p>
    </div>
  );
}
