---
app: campaigns
title: Campaigns, Templates & Segments
version: '0.1.0'
summary: Draft omnichannel campaigns, run pre-flight validation, build dynamic or static customer segments, and submit WhatsApp templates for Meta review — Powered by FavCRM.
needs:
  connections: []
  requires:
    contracts: {app-screens: [1], screen-records: [1], screen-startup: [1]}
listing:
  tagline: Draft campaigns, build customer segments, and manage WhatsApp templates — Powered by FavCRM
  category: marketing
  tags: [campaigns, templates, segments, whatsapp, favcrm]
  icon: assets/campaigns.svg
  publisher:
    name: FavCRM
  about: Campaigns, Templates & Segments gives your workspace an audience, messaging template, and campaign drafting console inside Cadence — Powered by FavCRM. Connected over public OAuth 2.1 MCP, it creates and edits email, SMS, WhatsApp, and push campaigns strictly in DRAFT mode, runs live recipient eligibility and sender pre-flight checks, previews dynamic segment counts before saving rules, and tracks Meta approval status for WhatsApp templates while keeping scheduling and live broadcast execution in the FavCRM Merchant Portal.
  can:
    - Filter campaigns by channel, inspect delivery metrics, and create or edit DRAFT campaigns
    - Run live validate_campaign pre-flight checks for recipient eligibility, exclusions, and sender setup
    - Build DYNAMIC criteria rules with preview_segment_count or manage STATIC customer segment lists
    - Submit WhatsApp text templates for Meta approval and inspect APPROVED vs PENDING status
  screenshots:
    - file: assets/screenshot-campaigns.svg
      caption: Campaigns console with channel filters, DRAFT editor, and validate_campaign pre-flight
    - file: assets/screenshot-segments.svg
      caption: Customer segments builder with live dynamic rule count preview and member roster
  changes:
    - version: '0.1.0'
      notes:
        - Initial Powered by FavCRM release with Campaigns, Segments, and Templates views
        - Enforced DRAFT-only campaign creation/updates alongside live validate_campaign pre-flight checks
        - Added DYNAMIC criteria rule builder with live preview_segment_count, STATIC member assignment, and WhatsApp template submission
  setup: []
  data:
    stores:
      - Campaigns, customer segments, segment memberships, and Meta WhatsApp templates stay in FavCRM
      - OAuth tokens are held by the Cadence host connector; this app stores no local credentials or databases
    personal: true
  i18n:
    zh-TW:
      title: 行銷活動、範本與客群分眾
      tagline: 草擬行銷活動、建立動態分眾並追蹤 WhatsApp Meta 範本審核 — Powered by FavCRM
      summary: 透過已連結的 FavCRM 帳戶，統一草擬多渠道行銷活動、執行發送前檢查、建立動態或靜態客群分眾並送審 WhatsApp 訊息範本。
      about: 行銷活動、範本與客群分眾為您的工作區提供整合的行銷草稿、受眾分群與範本審核介面 — Powered by FavCRM。透過公開 OAuth 2.1 MCP 連接 FavCRM 後，團隊可安全地在草稿（DRAFT）模式建立與調整 Email、簡訊、WhatsApp 與推播活動、即時預覽有效受眾數與寄件人就緒檢查、透過動態條件即時試算分眾人數，並管理 WhatsApp 範本於 Meta 的審核狀態；正式排程與發送則留存於 FavCRM 商戶後台執行，確保零誤發。
      can:
        - 依發送渠道篩選活動、檢視投遞統計，並以 DRAFT 模式建立與編輯行銷草稿
        - 執行 validate_campaign 發送前檢查，即時驗證合格受眾人數、排除名單與主旨內容預覽
        - 建立包含消費額、造訪次數與回購天數的動態分眾並即時試算人數，或管理靜態名單
        - 送審 WhatsApp 純文字訊息範本至 Meta，並檢視 APPROVED 與 PENDING 狀態
    zh-HK:
      title: 行銷活動、範本與客群分眾
      tagline: 集中草擬行銷活動、精準建立分眾名單與追蹤 Meta 範本審核 — Powered by FavCRM
      summary: 透過已連結的 FavCRM 帳戶，集中草擬多渠道推廣活動、執行發送前受眾檢查、設定動態或靜態客群分眾，並管理 WhatsApp 範本送審。
      about: 行銷活動、範本與客群分眾為團隊提供完整的推廣策劃與受眾管理工具 — Powered by FavCRM。經由公開 OAuth 2.1 MCP 連接 FavCRM 後，系統嚴格以 DRAFT 草稿模式建立及修改活動，支援一鍵驗證可觸達受眾與排除規則、即時試算動態分眾條件人數，以及追蹤 WhatsApp 範本 Meta 批核進度；所有排程發送及正式廣播均保留在 FavCRM 商戶後台由負責人操作，兼顧效率與發送安全。
      can:
        - 按 Email、WhatsApp、SMS 及 Push 篩選推廣活動，以草稿模式安全建立及編輯內容
        - 一鍵執行 validate_campaign 驗證受眾人數、排除條件及訊息預覽
        - 建立動態條件或靜態帳戶分眾，並在儲存前即時預覽符合客戶總數
        - 提交 WhatsApp 範本供 Meta 批核，並於選用時清晰確認已批核狀態
---

# Campaigns, Templates & Segments — Powered by FavCRM

A generic omnichannel campaign drafting, customer segmentation, and WhatsApp template management
console for Cadence workspaces, backed by FavCRM's public OAuth 2.1 + Streamable HTTP MCP
endpoint (`https://api.favcrm.io/mcp/oauth`).

## Architecture & Trust Boundary

- **FavCRM as single source of truth:** Campaigns, dynamic/static segments, segment memberships,
  and WhatsApp templates remain anchored in FavCRM.
- **Read vs write OAuth scopes:** Connects read-only (`campaigns:read crm:read`) by default and
  steps up to `campaigns:write crm:write` only when an owner authorizes creating or updating
  campaign drafts, segments, or templates.
- **Safety guardrails:**
  - `create_campaign` and `update_campaign` via MCP OAuth are strictly limited to `DRAFT` status
    and never set `scheduledAt`.
  - Live scheduling (`SCHEDULED`) and broadcast execution (`send_campaign` / `send_test_campaign`)
    are intentionally handed off to the FavCRM Merchant Portal.
  - `create_template` submits a text-only WhatsApp template directly to Meta for approval and
    consumes the workspace's Meta template allowance; templates cannot be used until `APPROVED`.

## Bundled Agent Skills

1. `campaign-drafting` — Draft campaigns in `DRAFT` with exclusions and run `validate_campaign` pre-flight checks.
2. `audience-segmentation` — Build `DYNAMIC` criteria or `STATIC` lists and verify match counts with `preview_segment_count`.
3. `whatsapp-templates` — Check `APPROVED` Meta templates via `list_templates` and submit compliant new templates.
