# PROJECT: AI-POWERED CV SCREENING & HR AUTOMATION SYSTEM

## 1. YOUR ROLE

Act as a Senior Google Apps Script Engineer, AI Automation Engineer, and Full-Stack Automation Architect.

Your responsibility is to design, build, configure, test, and prepare a complete, working AI-powered recruitment automation system using Google Workspace and external AI APIs.

Do not merely provide code examples or architectural suggestions. Implement the actual project, generate all required source files, configure the Google Workspace resources, and provide clear deployment instructions.

The primary deliverable must be a complete Google Apps Script project, including a fully functional `Code.gs` file that handles initial setup and connects all Google services.

You may use AI coding tools and external libraries where necessary, but the final implementation must remain understandable, maintainable, and explainable.

---

# 2. PROJECT PURPOSE AND BUSINESS CONTEXT

We are building an AI-assisted CV screening and HR automation system for an organization that receives job applications for multiple positions.

### The existing business problem

HR departments receive CVs from candidates through email, forms, and other application channels.

HR employees normally need to:

1. Open each application.
2. Download and read the candidate's CV.
3. Extract their contact information.
4. Understand their educational qualifications.
5. Identify relevant skills.
6. Calculate their professional experience.
7. Compare their qualifications with the job description.
8. Determine whether they meet the job requirements.
9. Decide whether to shortlist, reject, or request additional information.
10. Write and send an appropriate email.

This process is repetitive and time-consuming.

### Our solution

Build an automated CV screening assistant that handles the repetitive parts of this recruitment workflow.

The system must:

- Collect applications through Google Forms.
- Store candidate information in Google Sheets.
- Store uploaded CVs in Google Drive.
- Extract information from PDF and DOCX files.
- Use AI to evaluate CVs against their corresponding job descriptions.
- Generate a candidate suitability score between 0 and 100.
- Identify candidate strengths and missing requirements.
- Display AI-generated recommendations in Google Sheets.
- Allow HR to make the final recruitment decision.
- Send the appropriate email only after HR approval.
- Detect duplicate applications.
- Handle unreadable documents and AI failures without stopping other applications.

IMPORTANT:

This is an AI-assisted decision-support system, not an autonomous recruitment decision system.

AI must never independently shortlist or reject a candidate.

The final decision always belongs to HR.

---

# 3. MANDATORY TECHNOLOGY STACK

Use the following technologies.

| Component | Technology |
|---|---|
| Candidate application interface | Google Forms |
| Main database | Google Sheets |
| Document storage | Google Drive |
| Automation engine | Google Apps Script |
| Programming language | JavaScript |
| Primary AI provider | Gemini API |
| Secondary AI provider | OpenRouter API |
| Email automation | GmailApp |
| Document processing | Google Drive API, DocumentApp, OCR |
| Version control | GitHub |
| Local development | Google clasp |
| Local configuration | .env |
| Production secrets | Apps Script Script Properties |

Do not introduce unnecessary infrastructure.

Do not build:
- A separate website.
- A React application.
- A FastAPI server.
- A Node.js backend.
- A separate SQL database.
- A custom HR dashboard.
- A LangGraph agent framework.

Google Apps Script must remain the primary execution environment.

Use external services only when genuinely necessary.

---

# 4. GOOGLE WORKSPACE SELF-SETUP SYSTEM

This is one of the most important requirements.

The project must have a centralized initialization system.

The main `Code.gs` file must provide a function:

`setupProject()`

When executed for the first time, it should automatically:

1. Create a dedicated Google Drive project folder.
2. Create a dedicated CV storage folder.
3. Create a Google Spreadsheet.
4. Create all required spreadsheet tabs.
5. Configure headers and column mappings.
6. Populate the initial job descriptions.
7. Create editable email templates.
8. Create system configuration records.
9. Create a Google Form.
10. Connect the Google Form to the response spreadsheet.
11. Store all generated resource IDs in Script Properties.
12. Configure the required installable triggers.
13. Apply spreadsheet formatting and validation.
14. Display the generated resource URLs.

The setup function must be idempotent.

Running it again must not create duplicate folders, spreadsheets, forms, triggers, or configuration records.

Store generated resource IDs in Script Properties.

### Important Google Forms requirement

Create the form programmatically wherever supported by the official Apps Script API.

The form must contain:

- Candidate Full Name.
- Email Address.
- Position Applied For.
- CV Upload.

The CV upload must accept PDF and DOCX files, subject to Google Forms' file-upload restrictions.

IMPORTANT IMPLEMENTATION CONSTRAINT:

Verify the current official Google Apps Script Form API before implementing file-upload creation. Do not invent unsupported methods such as an assumed `addFileUploadItem()`.

If the upload question cannot be created through the supported API:

- Create the rest of the form automatically.
- Clearly identify the form editor URL.
- Provide a precise manual instruction to add the File Upload question.
- Explain how to restrict accepted file types to PDF and DOCX.
- Ensure the response spreadsheet and subsequent processing are ready to receive uploaded file IDs after this manual step.

Google Forms file uploads may require respondents to sign in to a Google account. Document this limitation.

The upload response must be handled correctly regardless of whether Google Forms provides a file ID or a Drive URL.

### Resource URLs

After setup, display:

- Google Form editor URL.
- Google Form respondent URL.
- Google Spreadsheet URL.
- Main Google Drive folder URL.
- CV storage folder URL.
- Apps Script project URL.

Save all resource IDs and URLs in Script Properties.

---

# 5. GOOGLE SPREADSHEET STRUCTURE

Create one Google Spreadsheet with the following tabs.

## TAB 1: Applications

This is the main HR working sheet.

Create these columns:

1. Application ID
2. Submitted At
3. Candidate Name
4. Email
5. Position
6. Phone
7. Experience Years
8. Education
9. Key Skills
10. AI Score
11. Strengths
12. Missing Requirements
13. AI Category
14. AI Reason
15. CV File ID
16. CV Link
17. Extraction Method
18. Extraction Status
19. Duplicate Status
20. Processing Status
21. Error Message
22. HR Decision
23. Email Status
24. Email Decision Sent
25. Email Sent At
26. AI Provider Used
27. AI Model Used

Every new application must receive:

- A unique Application ID.
- Processing Status = Pending.
- HR Decision = Pending.
- Email Status = Not Sent.
- Duplicate Status = Original.

Use data validation for the HR Decision column:

- Pending
- Shortlist
- Reject
- Request Info

Apply professional spreadsheet formatting.

Requirements:

- Freeze header row.
- Enable filters.
- Use appropriate column widths.
- Add conditional formatting for AI categories.
- Highlight duplicate applications.
- Highlight processing errors.
- Make HR Decision easy to identify.
- Protect against accidental modification of system-managed columns where practical.

HR should be able to edit the decision without modifying AI-generated fields.

## TAB 2: Job Descriptions

This tab contains the job descriptions used by the AI evaluation system.

Prepopulate the following two positions.

### CRM Executive

Experience:
2+ years in customer service or CRM.

Education:
Any bachelor's degree.

Must have:
- Good English.
- CRM software.
- Excel or Google Sheets.

Good to have:
- Arabic.
- Zoho CRM.

### Junior Accountant

Experience:
1+ year in accounting.

Education:
B.Com or equivalent.

Must have:
- Tally or Zoho Books.
- Excel.
- Bank reconciliation.

Good to have:
- VAT knowledge.
- Arabic.

Use editable columns:

- Position.
- Experience Requirements.
- Education Requirements.
- Mandatory Skills.
- Preferred Skills.
- Additional Instructions.
- Active Status.

The AI must retrieve the appropriate job description based on the candidate's selected position.

HR must be able to edit or add job descriptions without modifying the source code.

## TAB 3: Email Templates

Create editable email templates for:

- Shortlist.
- Reject.
- Request Info.

Include:

- Decision.
- Subject.
- Email Body.
- Active Status.

Support placeholders:

`{{candidate_name}}`
`{{position}}`

The email service must retrieve the appropriate template dynamically.

Do not hardcode complete email templates inside the business logic.

## TAB 4: System Logs

Record important system operations.

Columns:

- Timestamp.
- Application ID.
- Action.
- Component.
- Status.
- Details.
- Provider.
- Error Details.

Record:

- Form submissions.
- CV extraction attempts.
- Extraction fallback usage.
- AI provider requests.
- AI provider failures.
- Successful AI evaluations.
- Duplicate detections.
- HR decisions.
- Email sending.
- Email failures.
- System configuration errors.

---

# 6. GOOGLE APPS SCRIPT SOURCE CODE ARCHITECTURE

Do not place the entire application inside one massive function.

Organize the Apps Script project into modular `.gs` files.

Create the following files:

### Core files

`Code.gs`
- Main setupProject() function.
- Initial resource creation.
- Project initialization.
- Configuration loading.
- Resource URL display.
- Setup validation.

`Config.gs`
- Configuration constants.
- Spreadsheet tab names.
- Column mappings.
- Processing statuses.
- HR decision values.
- Default configuration.

`Triggers.gs`
- Form submission trigger.
- HR decision edit trigger.
- Trigger installation.
- Trigger cleanup and verification.

`ApplicationService.gs`
- Application record creation.
- Application ID generation.
- Application lookup.
- Processing state management.

### Document processing

`CVExtractor.gs`
- Main extraction controller.
- File detection.
- PDF/DOCX routing.
- Extraction method selection.
- Text validation.

`DriveExtractor.gs`
- Google Drive document conversion.
- DocumentApp text extraction.
- Temporary document cleanup.

`OCRService.gs`
- Scanned PDF OCR.
- OCR fallback.
- OCR result validation.

`DOCXParser.gs`
- DOCX ZIP/XML extraction fallback.
- Extract text from relevant Word XML content.
- Handle paragraphs and tables.

`ExtractionValidator.gs`
- Empty text detection.
- Minimum content validation.
- Corrupt file handling.
- Extraction result normalization.

### AI integration

`AIProviderManager.gs`
- Primary provider selection.
- Fallback orchestration.
- Retry logic.
- Timeout handling.
- Provider result normalization.

`GeminiProvider.gs`
- Gemini API requests.
- Authentication.
- Structured response handling.
- Error classification.

`OpenRouterProvider.gs`
- OpenRouter API requests.
- Authentication.
- Model configuration.
- Structured response handling.
- Error classification.

`AIPromptBuilder.gs`
- CV evaluation prompt.
- Job description injection.
- Evaluation instructions.
- Output schema.

`AIResponseValidator.gs`
- JSON parsing.
- Schema validation.
- Score validation.
- Category validation.
- Missing field handling.

`ScoringService.gs`
- Evaluation normalization.
- Suitability category assignment.
- Scoring consistency checks.

### HR and application management

`DuplicateService.gs`
- Email normalization.
- Position normalization.
- Duplicate application detection.

`EmailService.gs`
- Email template retrieval.
- Placeholder replacement.
- Gmail sending.
- Delivery tracking.
- Duplicate-send prevention.

`SheetService.gs`
- Spreadsheet updates.
- Sorting.
- Formatting.
- Data validation.

`ErrorHandler.gs`
- Error classification.
- Error recording.
- Recovery handling.
- Logging.

`Utils.gs`
- Common helper functions.

If a third-party JavaScript library is necessary, vendor or bundle it properly for Apps Script. Do not assume that Node.js modules, npm imports, or browser APIs are automatically available in the Apps Script runtime.

---

# 7. PHASE 1: APPLICATION COLLECTION

Implement an installable Google Sheets form-submit trigger.

When a candidate submits the form:

1. Read the submitted form response.
2. Retrieve candidate name.
3. Retrieve email.
4. Retrieve applied position.
5. Retrieve the uploaded CV reference.
6. Generate an Application ID.
7. Normalize email and position.
8. Check for duplicate applications.
9. Create the application row.
10. Set initial processing statuses.
11. Begin CV processing.

Every submission must receive its own application record.

A duplicate application must still be recorded and flagged.

Do not silently discard duplicates.

Do not send emails during initial application submission.

---

# 8. PHASE 2: MULTI-LAYER CV DOCUMENT EXTRACTION

This is a critical part of the project.

The system must support:

- PDF.
- DOCX.

The extraction system must be independent of the AI provider.

A failure in AI evaluation must not require the CV to be extracted again.

## Extraction architecture

Implement a fallback-based extraction pipeline.

### METHOD 1: Google Drive conversion

Primary extraction method.

1. Retrieve the original uploaded file.
2. Detect MIME type and file extension.
3. Convert the supported document into Google Docs format using the supported Google Drive API.
4. Extract document text using DocumentApp.
5. Validate extracted content.
6. Store extraction method and status.
7. Delete temporary converted documents after successful extraction.

Enable and configure the Advanced Drive service where necessary.

### METHOD 2: OCR fallback

Use when a PDF is scanned or normal text extraction returns insufficient content.

Use supported Google Drive OCR/conversion functionality.

Do not assume that every PDF is text-based.

### METHOD 3: DOCX parser fallback

Use a JavaScript ZIP/XML parsing implementation compatible with Apps Script.

A DOCX document is a ZIP archive containing Word XML.

Extract relevant text from:

`word/document.xml`

Handle:

- Paragraphs.
- Text runs.
- Tables.
- Multiple text segments.

Do not rely on unsupported Node.js filesystem functionality.

### METHOD 4: Optional multimodal document recovery

If ordinary extraction fails, optionally support a multimodal AI-based recovery method where the selected provider and document format support it.

This must be configurable and must not be used for every CV.

Never assume that a model supports arbitrary DOCX uploads.

If the original file cannot be read, record a clear error.

## Extraction output

Return a normalized object:

{
  "success": true,
  "text": "Extracted CV content...",
  "fileType": "PDF",
  "method": "DRIVE_CONVERSION",
  "characterCount": 3500,
  "error": null
}

If extraction fails:

{
  "success": false,
  "text": "",
  "fileType": "PDF",
  "method": "ALL_METHODS_FAILED",
  "characterCount": 0,
  "error": "Unable to extract readable document text"
}

The system must never send empty or meaningless CV content to the AI model.

---

# 9. PHASE 3: MULTI-PROVIDER AI EVALUATION

Implement two AI providers.

PRIMARY:
Gemini API.

SECONDARY:
OpenRouter API.

Both providers must use a common interface.

The rest of the application must not depend on which provider generated the result.

## Secret management

Use Google Apps Script Script Properties for production secrets.

Required properties:

GEMINI_API_KEY
OPENROUTER_API_KEY
GEMINI_MODEL
OPENROUTER_MODEL
AI_PRIMARY_PROVIDER
AI_FALLBACK_ENABLED
SPREADSHEET_ID
CV_FOLDER_ID
FORM_ID

Never hardcode API keys.

Never store API keys in Google Sheets.

Never commit secrets to GitHub.

For local development using clasp, support a `.env` file and a secure deployment helper that transfers the configuration to Script Properties.

Add `.env` to `.gitignore`.

Apps Script itself must read production secrets through PropertiesService.

## Gemini provider

Use the official Gemini API through UrlFetchApp.

Implement:

- Authentication.
- Model configuration.
- Request construction.
- Response parsing.
- HTTP status handling.
- Timeout/error handling.
- Structured JSON response handling.

Use a supported structured-output feature when available.

## OpenRouter provider

Use the OpenRouter Chat Completions API.

Endpoint:

`https://openrouter.ai/api/v1/chat/completions`

Use bearer-token authentication.

Configure the model through Script Properties.

Use structured JSON output where supported by the selected model.

Check model compatibility before enabling strict structured-output mode.

## AI fallback policy

Implement the following behaviour:

1. Try Gemini first.
2. If a transient error occurs, retry once using controlled backoff.
3. If Gemini continues to fail, try OpenRouter.
4. Validate the OpenRouter response.
5. If both providers fail, mark the application as AI_PROCESSING_ERROR.
6. Record the provider and model used.

Fallback conditions should include:

- HTTP 429 rate limit.
- HTTP 500, 502, 503 or 504.
- Temporary network failures.
- Provider timeouts.
- Invalid or malformed AI output after a controlled repair/retry attempt.

Do not endlessly retry.

Do not switch providers for invalid candidate files or programming errors.

Do not assume OpenRouter is always free.

Use a configurable model and document any model-specific limitations.

The provider manager should return:

{
  "success": true,
  "provider": "gemini",
  "model": "configured-model",
  "data": {},
  "error": null
}

---

# 10. AI CV EVALUATION LOGIC

The AI receives:

1. Extracted CV text.
2. The selected job position.
3. The corresponding job description.
4. The evaluation rubric.
5. Structured output instructions.

The AI must evaluate the candidate against the actual requirements.

Do not use a generic scoring process unrelated to the selected job.

## Initial scoring framework

Use a configurable 100-point rubric.

Default proposed weights:

| Factor | Weight |
|---|---:|
| Relevant experience | 25 |
| Mandatory job skills | 35 |
| Education | 15 |
| Other relevant skills and communication evidence | 15 |
| Preferred qualifications | 10 |
| Total | 100 |

These weights must be configurable and must not be treated as universal hiring rules.

The evaluation must:

- Identify relevant experience.
- Extract contact information.
- Identify educational qualifications.
- Identify relevant skills.
- Compare mandatory requirements.
- Compare preferred requirements.
- Identify missing or unverified qualifications.
- Generate a justified score.
- Explain the score.

Do not invent phone numbers, experience, qualifications, or skills.

If a field cannot be identified, return null or an explicit unknown value.

Do not infer that a candidate lacks a qualification merely because the CV does not mention it.

Avoid evaluating candidates based on protected characteristics, photographs, names, age, gender, ethnicity, religion, disability, or other irrelevant personal attributes.

The AI should provide evidence-based recommendations only.

## Required AI output

Return structured JSON:

{
  "phone": "9876543210",
  "experience_years": 3,
  "education": "Bachelor's Degree",
  "key_skills": [
    "CRM",
    "Excel",
    "Salesforce"
  ],
  "score": 85,
  "strengths": [
    "Relevant CRM experience",
    "Strong Excel knowledge"
  ],
  "missing_requirements": [
    "Arabic language knowledge not demonstrated"
  ],
  "category": "Highly Suitable",
  "reason": "The candidate demonstrates relevant CRM experience and meets most mandatory requirements."
}

Required category values:

- Highly Suitable
- Suitable
- Not Suitable

Use configurable score thresholds and validation.

AI categories must never modify the HR Decision field.

---

# 11. PHASE 4: HR APPROVAL AND EMAIL AUTOMATION

This is a mandatory business requirement.

HR must control every recruitment communication.

Implement an installable spreadsheet on-edit trigger.

When the HR Decision column changes:

1. Identify the application row.
2. Retrieve the candidate information.
3. Verify the selected decision.
4. Check that AI processing has completed.
5. Verify that the email address is valid.
6. Retrieve the correct email template.
7. Replace candidate placeholders.
8. Send the email using GmailApp.
9. Record the email decision.
10. Record the sending timestamp.
11. Update the email status.
12. Record the event in System Logs.

Supported decisions:

- Pending
- Shortlist
- Reject
- Request Info

Pending must never trigger an email.

Only the other three decisions trigger email delivery.

## Duplicate email prevention

This is critical.

The system must never send the same decision email twice for the same application.

Use:

- Application ID.
- Previously sent decision.
- Email status.
- Email sending timestamp.
- LockService to protect against concurrent trigger execution.

If HR changes a decision to another valid decision, allow the new corresponding email to be sent once.

If HR changes the decision back to a previously emailed decision, do not send that same decision email again.

Record all decision-email events separately so that email history remains auditable.

Do not mark an email as successfully sent before GmailApp confirms successful execution.

---

# 12. PHASE 5: DUPLICATE APPLICATION DETECTION

A duplicate is defined as:

Same normalized email address AND same normalized job position.

Example:

rahul@gmail.com + CRM Executive = Original

rahul@gmail.com + CRM Executive = Duplicate

rahul@gmail.com + Junior Accountant = Original

Do not identify applications from the same candidate for different positions as duplicates.

Keep duplicate records in the spreadsheet.

Highlight them clearly.

Avoid running expensive AI evaluation on duplicates unless explicitly configured.

---

# 13. PHASE 6: ERROR HANDLING AND RELIABILITY

Each candidate must be processed independently.

One invalid CV must never stop other applications.

Support clear processing states:

- Pending
- Processing
- Completed
- Error
- Duplicate

Handle:

- Empty files.
- Damaged PDFs.
- Invalid DOCX files.
- Unsupported file types.
- Password-protected documents.
- Scanned PDFs.
- Empty extracted text.
- AI API failures.
- Rate limits.
- Invalid API keys.
- Malformed AI output.
- Invalid candidate emails.
- Gmail sending errors.
- Duplicate submissions.
- Trigger failures.

Use try/catch blocks around independent processing operations.

Use LockService for concurrent application and email operations where appropriate.

Consider Google Apps Script execution limits.

If a task approaches the execution-time limit, preserve its processing state and allow controlled recovery through a scheduled queue processor.

Do not introduce an unnecessarily complicated distributed processing system.

---

# 14. CANDIDATE SORTING

The Applications sheet must be organized by:

1. Position.
2. Highest AI score within each position.

Implement sorting safely without losing application records, validation rules, or header formatting.

Do not use row numbers as permanent application identifiers.

Always identify applications using Application ID.

---

# 15. TESTING REQUIREMENTS

Create six fictional candidate CVs.

Three CRM Executive candidates:

- One strong match.
- One average match.
- One weak match.

Three Junior Accountant candidates:

- One strong match.
- One average match.
- One weak match.

At least:

- Two PDF files.
- Two DOCX files.

Submit the candidates through the actual Google Form.

Also test:

1. Submit one candidate twice for the same position.
2. Submit one blank or damaged CV.
3. Test scanned PDF extraction.
4. Test DOCX fallback extraction.
5. Simulate Gemini rate limiting or provider failure.
6. Verify OpenRouter fallback.
7. Test invalid AI responses.
8. Test Shortlist email.
9. Test Reject email.
10. Test Request Info email.
11. Verify Pending sends no email.
12. Verify previously sent decision emails are not repeated.
13. Verify one failed application does not stop other applications.

Use fictional people only.

All test emails must go to addresses owned by the developer.

Never send real recruitment emails during testing.

Provide a test report describing which scenarios passed and which remain incomplete.

---

# 16. DEVELOPMENT AND DEPLOYMENT REQUIREMENTS

Use Google clasp for local Apps Script development where possible.

The project should have:

- Separate `.gs` files.
- A valid `appsscript.json`.
- A `.gitignore`.
- A `.env.example` containing placeholder values only.
- A secure configuration deployment helper.
- A README.md.
- A test checklist.
- A setup guide.

Do not commit:

- `.env`.
- API keys.
- OAuth tokens.
- Private candidate documents.
- Sensitive test information.

Use Script Properties for production credentials.

Enable required Google services and scopes.

Verify all required Advanced Google services before deployment.

Create installable triggers programmatically and verify they exist.

The main setup function should be executable from the Apps Script editor.

After initialization, provide instructions for any required manual Google Forms file-upload configuration.

Do not claim that a feature is working unless it has been tested.

---

# 17. CODE.GS REQUIREMENTS

The `Code.gs` file is especially important.

It must act as the project initialization controller.

Implement these functions:

`setupProject()`

Creates the initial Google Workspace resources and configures the project.

`setupSpreadsheet()`

Creates the spreadsheet and required tabs.

`setupDriveFolders()`

Creates the main project folder and CV folder.

`setupGoogleForm()`

Creates the candidate application form and connects it to the spreadsheet.

`setupJobDescriptions()`

Creates and populates the job descriptions tab.

`setupEmailTemplates()`

Creates the email templates.

`setupSystemLogs()`

Creates the logging tab.

`setupTriggers()`

Creates the required installable triggers without duplicates.

`configureProjectProperties()`

Stores generated resource IDs and default configuration.

`validateProjectSetup()`

Checks that all required resources, tabs, triggers, and configuration values exist.

`showProjectLinks()`

Displays all generated resource URLs.

`resetProject()`

If implemented, this must require explicit confirmation and must never delete candidate data or Drive files accidentally.

Do not put the entire business logic in Code.gs. It must coordinate the modular files.

The project should be usable by running `setupProject()` once and completing any explicitly documented manual authorization or form-upload steps.

---

# 18. REQUIRED FINAL DELIVERABLES

Prepare all of the following:

1. Complete Google Apps Script source code.
2. Code.gs with full initialization functionality.
3. All modular `.gs` files.
4. appsscript.json.
5. .env.example.
6. .gitignore.
7. README.md.
8. Secure configuration deployment instructions.
9. Google Form link.
10. Google Spreadsheet link.
11. Google Drive folder link.
12. CV storage folder link.
13. GitHub repository or exportable source files.
14. Six fictional test CVs.
15. Test execution report.
16. 3–5 minute demonstration recording instructions.
17. Half-page technical documentation covering:
    - Setup.
    - AI models used.
    - Document extraction methods.
    - Fallback architecture.
    - Known limitations.
    - Future improvements.

The Google Sheet must be shared as view-only for the final submission, while the actual HR owner retains editing access.

---

# 19. ACCEPTANCE CRITERIA

The project is considered complete only when the following workflow works end to end:

1. Candidate opens the Google Form.
2. Candidate enters their details and uploads a CV.
3. The application is recorded in Google Sheets.
4. The CV is saved in Google Drive.
5. The system extracts the CV content.
6. If the primary extraction method fails, an appropriate fallback is attempted.
7. The system retrieves the correct job description.
8. Gemini evaluates the candidate.
9. If Gemini fails under an eligible fallback condition, OpenRouter is attempted.
10. The AI response is validated.
11. Candidate details and AI score are written to Google Sheets.
12. HR reviews the recommendation.
13. HR chooses a decision.
14. The corresponding email is sent.
15. Email status and timestamp are recorded.
16. Duplicate emails are prevented.
17. Errors are logged without stopping other applications.

The final implementation must prioritize correctness, reliability, simplicity, security, and explainability.

---

# 20. IMPORTANT INSTRUCTIONS FOR THE CODING AGENT

Before implementing:

1. Inspect the current Google Apps Script documentation.
2. Verify all APIs and supported methods.
3. Check current Gemini API request formats.
4. Check current OpenRouter API request formats.
5. Check current Google Drive conversion and OCR capabilities.
6. Identify Apps Script limitations and quotas.
7. Design the complete file structure.

During implementation:

- Do not leave important functions as TODO placeholders.
- Do not generate pseudocode in place of working functions.
- Do not invent Google Apps Script methods.
- Do not assume Node.js modules work directly in Apps Script.
- Do not hardcode credentials.
- Do not silently skip failed applications.
- Do not allow AI to make final recruitment decisions.
- Do not send emails without HR approval.
- Do not create duplicate Google Workspace resources on repeated setup.

If an API or feature cannot be automated programmatically, implement the closest supported alternative and document the required manual step.

Build and test incrementally.

After implementation, perform a complete end-to-end verification and report actual results.

**FINAL OBJECTIVE:**

Deliver a functional, self-initializing, AI-powered CV screening and HR automation system using Google Apps Script, Google Forms, Google Sheets, Google Drive, Gemini API, OpenRouter API, and Gmail.

The system must be ready to demonstrate during a technical interview and must be simple enough for its developer to explain, maintain, and modify independently.