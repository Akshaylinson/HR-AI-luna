# 3–5 minute demonstration outline

Use only the six fictional CVs in `test-cvs/` and test inboxes controlled by the developer. Do not use real candidate records or external candidate addresses.

1. **0:00–0:35 — Architecture:** Show the modular Apps Script files and explain that `setupProject()` creates the core Google Workspace resources and triggers.
2. **0:35–1:15 — Intake:** Open the respondent form, show the four requested fields, and explain that the owner added the `Upload Your Updated Resume` file question manually because the supported Apps Script API cannot create it.
3. **1:15–2:05 — Extraction and AI:** Submit one fictional CV. Show extraction method/status and the score, evidence, and missing requirements in the Applications sheet. Point out the editable job description tab.
4. **2:05–2:45 — HR control:** Show the Pending default, then select a decision for a completed fictional application. Show the email status, timestamp, and System Logs event. Show that Pending sends nothing.
5. **2:45–3:30 — Reliability:** Show a duplicate row flagged, an extraction failure that remains isolated, and logs for provider fallback where one has been simulated.
6. **3:30–4:00 — Close:** Explain provider keys in Script Properties, Apps Script quotas, file-upload sign-in, and the limits documented in `TECHNICAL_NOTES.md`.

Record locally with a screen recorder. Blur account identifiers and any accidental non-test data. Do not include real inbox content.
