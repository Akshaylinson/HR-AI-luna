# Test checklist and status

## Automated local checks

Run `npm test` from the project root. The Node test suite loads the Apps Script source in a mocked runtime; it does not call Google services, AI providers, or Gmail.

Latest local result: **17 tests passed**. Coverage includes source/manifest consistency, form field parsing, input normalization and spreadsheet-formula neutralization, Drive ID/file type handling, AI response validation and provider retry/fallback rules, CV extraction fallback routing, duplicate detection, position/score sorting, new-row schema and decision validation, application completion/error paths, queue limits, HTML email escaping and duplicate-send reservations, HR decision and Analytics checkbox trigger paths, and a mocked dashboard refresh/layout check.

Additional fixture checks: all three DOCX fixtures pass ZIP integrity checks and their `word/document.xml` files parse as XML. All three PDF fixtures are readable one-page PDFs and `pdftotext` extracts more than the app's minimum usable-text threshold. These local checks do not exercise Google Drive conversion/OCR or the Apps Script DOCX XML runtime.

Security check: `npm audit --omit=dev` reports no runtime dependency vulnerabilities. Full `npm audit` reports 2 moderate findings in transitive `glob`/`minimatch` and 2 high findings in `zod` used by `@google/clasp` (development tooling only). `npm audit fix` cannot resolve them without the audit tool's suggested major downgrade of clasp from 3.x to 2.5.0, so that breaking downgrade was not applied. Recheck the dependency tree before the next toolchain upgrade.

## Live Google Workspace checklist

Live end-to-end checks are **not run** as part of the local suite. They require a controlled test spreadsheet/form, authorized Drive and Forms access, provider credentials, and a test inbox. Do not treat mocked checks as a live integration report. Use fictional candidates and inboxes owned by the tester:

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
