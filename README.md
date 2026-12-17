# Campaigns, Templates & Segments — Powered by FavCRM

A generic marketing campaigns, customer segmentation, and WhatsApp message template console for Cadence workspaces, backed by FavCRM's public OAuth 2.1 + Streamable HTTP MCP endpoint (`https://api.favcrm.io/mcp/oauth`).

## Quick Start (Offline Preview)

```bash
bun install
bun run typecheck
bun run build
bun run verify
bun test
bun run package
bun run dev        # http://localhost:3195/dev/preview/
```

## Architecture

- **Sidebar Sections:** `campaigns`, `segments`, `templates` (`section_query: "campaigns"`, `default_section: "campaigns"`).
- **OAuth 2.1 Scopes:** Connects read-only (`campaigns:read`, `crm:read`) by default and steps up cleanly via OAuth when authorizing mutations (`campaigns:write`, `crm:write`).
- **Draft-First & Portal Handoff Guardrail:** OAuth creates/updates campaigns strictly in `DRAFT`, runs `validate_campaign` pre-flight previews, manages dynamic/static segments with live member counts, and submits WhatsApp templates for Meta approval. Scheduling and live broadcast execution stay in the FavCRM Merchant Portal.
- **Publish Target:** `favcrm/cadence-app-campaigns` (`app/app.md` + `app/screens/campaigns/*` + `app/skills/*`).
