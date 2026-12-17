---
name: campaign-drafting
description: Draft Email, WhatsApp, SMS, and Push campaigns strictly in DRAFT status, configure segment targeting and prior-campaign exclusions, and run validate_campaign pre-flight checks before Portal handoff.
---

# Campaign Drafting & Pre-Flight Validation

1. **Inspect existing campaigns first:** Call `list_campaigns` and `get_campaign` to review delivery stats, channel configuration, segment targets, and prior campaign IDs available for exclusion.
2. **Enforce DRAFT-only OAuth mutations:** `create_campaign` and `update_campaign` through FavCRM MCP OAuth accept `status: "DRAFT"` only and never accept `scheduledAt`. Scheduling and live broadcast execution are intentionally performed by the owner in the FavCRM Merchant Portal.
3. **Match channel config & exclusions cleanly:**
   - For `email`, provide `channelConfig: { subject, htmlBody, plainTextBody? }`.
   - For `whatsapp`, verify an `APPROVED` template via `list_templates` first and supply `templateId` plus any required template variables.
   - For `sms` or `push`, provide the channel body copy.
   - Use `audienceExclusions: { campaignIds, accountIds }` to avoid overlapping recent sends.
4. **Run pre-flight checks:** Call `validate_campaign` on any draft before handing back to the owner, summarizing `recipientCount`, any missing sender configuration errors, and the rendered message preview.
5. **Open in Chat Canvas:** After drafting or validating, call `canvas_open` with `app: "campaigns"`, `view: "campaigns"` for the queue overview, or `view: "campaign"`, `params: { id: "<campaignId>" }` for the side-by-side detail inspector.
