---
name: whatsapp-templates
description: Inspect Meta WhatsApp template approval status with list_templates, select APPROVED templates for campaigns, and submit compliant text templates for Meta review with variable samples.
---

# WhatsApp Templates & Meta Approval

1. **Check approval status first:** Always call `list_templates` and verify `status === "APPROVED"` before referencing any template ID in a `whatsapp` campaign. `PENDING` and `REJECTED` templates cannot be delivered.
2. **Follow Meta submission constraints:** `create_template` creates and immediately submits a text-only WhatsApp template (`MARKETING`, `UTILITY`, or `AUTHENTICATION`) with optional short header text, body containing sequential `{{1}}`, `{{2}}` placeholders, optional footer, and `variableSamples`. Interactive buttons must be added in the FavCRM portal.
3. **Respect Meta template allowance:** Warn the owner that submitting a template consumes the workspace's Meta template quota and remains unusable until Meta approves it.
4. **Open in Chat Canvas:** Use `canvas_open` with `app: "campaigns"`, `view: "templates"` or `view: "template"`, `params: { id: "<templateId>" }`.
