# HR CV Screening and HR Automation (Apps Script)

This repository is a modular Google Apps Script project described in `core.md`. It creates a Form, Sheets workbook, Drive folders, triggers, extraction, AI scoring, and HR approved email flow. AI output is decision support. It never writes the HR Decision column.

## What happens

1. `setupProject()` creates resources and installable triggers.
2. A form response creates an Applications row, identifies same email + position duplicates, then processes a PDF/DOCX.
3. Drive conversion is attempted first. PDF conversion is retried using Drive import OCR; DOCX falls back to `Utilities.unzip` plus Word XML parsing.
4. Gemini is tried first, with a transient error retry. OpenRouter is tried after eligible failures if fallback is enabled.
5. HR reviews the result and chooses Shortlist, Reject, or Request Info. Gmail only sends after processing is complete.

## Set up and deploy

Prerequisites: a Google account that can create Forms/Drive/Sheets and authorize Gmail; Node.js; Google clasp. Open this folder in a terminal:

```sh
npm install
npx clasp login
cp .clasp.json.example .clasp.json
```

Create a standalone Apps Script project at `script.google.com`, copy its script ID into `.clasp.json`, then:

```sh
npx clasp push
```

For Script Properties helper use, set up the linked standard Cloud project and Apps Script API executable first. Authenticate ADC with the Apps Script scope supported by that project, set `APP_SCRIPT_DEPLOYMENT_ID`, then run `node deploy-config.mjs`.

The manifest enables the Drive advanced service. If the Apps Script editor requests the Drive API in the linked Cloud project, enable it there. Open the Apps Script project, select `setupProject`, run it and complete Google authorization. Setup is idempotent for resource IDs stored in Script Properties.

Add provider keys in Apps Script **Project Settings → Script Properties**. For the helper, install the dependencies, create and deploy an **API executable**, and configure Application Default Credentials for the same standard Google Cloud project linked to the script. Set `APP_SCRIPT_DEPLOYMENT_ID` in your shell and run `node deploy-config.mjs`; this sends selected `.env` values in an HTTPS API request and stores them in Script Properties. `deploy-config.mjs` does not print the values. The API executable and shared Cloud project are required by the Apps Script Execution API. Thresholds and queue settings can be set directly in Script Properties.

### Form upload manual step

The Apps Script Forms API has no supported method to add a file-upload question. Open the form editor link logged by setup, add a **File upload** question titled exactly `Upload Your Updated Resume`, restrict file types to **PDF** and **DOCX**, and choose file count/size. Google Forms requires candidate Google sign-in for file upload. The response destination and trigger are already configured. Keep the response column title identical to `Upload Your Updated Resume` so the trigger can read the uploaded file reference.

### Initial permissions and links

`setupProject()` logs the form editor/respondent links, spreadsheet, Drive folders, and Apps Script project. The running Google user owns these resources and must grant access to the HR team. To make the final spreadsheet view-only, share it as Viewer with the intended recipients; keep the HR owner as Editor. The setup script does not publish or share candidate data.

## Configuration

Script Properties: `GEMINI_API_KEY`, `OPENROUTER_API_KEY`, `GEMINI_MODEL`, `OPENROUTER_MODEL`, `AI_PRIMARY_PROVIDER`, `AI_FALLBACK_ENABLED`, `SPREADSHEET_ID`, `CV_FOLDER_ID`, `FORM_ID`. Optional: `PROCESS_DUPLICATES=false`, `MAX_CV_CHARS=24000`, `SCORE_HIGH_THRESHOLD=80`, `SCORE_SUITABLE_THRESHOLD=55`.

## Limits and operational notes

- Drive conversion and OCR are subject to Google import limits and document quality. The DOCX parser uses the Apps Script native ZIP/XML APIs and only reads `word/document.xml`.
- Apps Script execution time and API quotas apply. A 10-minute trigger retries up to five pending rows per run. New submissions begin processing immediately.
- Candidate content is sent to the configured AI API. Get appropriate organizational approval and configure provider data handling before use.
- Email deduplication uses System Logs with a reserved `EMAIL_DECISION_STARTED` event before Gmail send. This prevents repeat sends when a decision is selected again; an execution interruption after reservation may require HR/admin review rather than automatic resend.
- Setup cannot create a file-upload item or verify candidate submissions without Google authorization and the manual form editor step.

## Test checklist

See [`TESTING.md`](TESTING.md). No live Google Workspace or provider credentials are included, so no live end-to-end test report can be claimed from this source checkout.

## Source map

`Code.gs` initializes resources. `Triggers.gs` handles form/edit/queue triggers. `ApplicationService.gs` owns application lifecycle. `CVExtractor.gs`, `DriveExtractor.gs`, `OCRService.gs`, `DOCXParser.gs`, and `ExtractionValidator.gs` handle documents. `AIProviderManager.gs`, provider modules, prompt/schema/scoring modules handle AI. `DuplicateService.gs`, `EmailService.gs`, `SheetService.gs`, `ErrorHandler.gs`, and `Utils.gs` cover operations.
# HR-AI-luna
