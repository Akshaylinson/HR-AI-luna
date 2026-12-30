# Test checklist and status

Status at source-build stage: **not run against Google Workspace**. The source checkout has no Apps Script project ID, OAuth session, provider keys, upload form, or candidate-owned test inbox. Do not treat this as a passed end-to-end report.

After setup, use fictional candidates and inboxes owned by the developer. Validate:

- [ ] Six cases: strong/average/weak for CRM Executive and Junior Accountant.
- [ ] At least two PDF and two DOCX files; exercise text PDF and scanned PDF.
- [ ] Submit duplicate email + position; confirm second row is retained and flagged.
- [ ] Submit damaged/blank document and confirm other submissions continue.
- [ ] Confirm DOCX XML fallback and Drive OCR paths from System Logs.
- [ ] Simulate Gemini 429/5xx and verify configured OpenRouter fallback.
- [ ] Return invalid JSON and verify validation/fallback behavior.
- [ ] Pending causes no email; Shortlist, Reject, and Request Info each send once.
- [ ] Re-select a prior decision and verify System Logs prevent a duplicate send.
- [ ] Confirm sorting preserves all Application IDs and decision validation.

Record actual results, date, provider/model, and failure details here after running the live checklist.

## Source build checks performed

- Passed: Node.js syntax check across all `.gs` files concatenated as one Apps Script V8 source.
- Passed: Node.js syntax check for `deploy-config.mjs`.
- Passed: JSON parse check for `appsscript.json`.
- Generated: six fictional CV fixtures (three PDF, three DOCX).
- Not run: Drive conversion/OCR, Google Form response triggers, Gemini/OpenRouter requests, and Gmail delivery. Those require a live Apps Script project, authorized Google account, API credentials, manually added upload question, and a developer-owned test mailbox.
