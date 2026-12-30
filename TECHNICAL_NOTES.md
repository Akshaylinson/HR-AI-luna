# Technical overview

## Setup
Run `setupProject()` once from the Apps Script editor and authorize Drive, Forms, Sheets, Gmail, and UrlFetch. Then add a file-upload question manually in the created form editor. Store API keys as Script Properties. Clasp provides source synchronization, not authorization to a user's Workspace.

## AI models
Gemini is primary (`GEMINI_MODEL`, default `gemini-2.5-flash`); OpenRouter is an optional fallback (`OPENROUTER_MODEL`, default `openai/gpt-4o-mini`). Models and service terms can change; verify current availability and account billing before production.

## Extraction and fallback
Drive imports PDF/DOCX as Google Docs first. PDF gets a second Drive import configured for OCR when text is insufficient. DOCX uses `Utilities.unzip` and `XmlService` to extract `word/document.xml`. AI failures do not rerun extraction during a completed run; failed applications can be retried from Pending queue after review.

## Limits
File upload requires respondent Google sign-in. Import fidelity, OCR accuracy, quotas, execution windows, provider output compatibility, and candidate data processing terms vary. Email uses reservation logging to prevent duplicate decisions, with manual review required if an execution stops after reservation. The scoring weights and thresholds are configurable defaults, not universal hiring criteria.

## Next improvements
Add a bounded admin retry command, richer audit history for edits, provider-specific structured schemas, monitoring for trigger health, and a private test tenant with fictional applications.
