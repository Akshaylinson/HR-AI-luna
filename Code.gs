/** Initializes the CV screening workspace. Run setupProject once from the Apps Script editor. */
function setupProject() {
  const props = PropertiesService.getScriptProperties();
  const folders = setupDriveFolders();
  const spreadsheet = setupSpreadsheet();
  configureProjectProperties({folders: folders, spreadsheet: spreadsheet});
  setupJobDescriptions(spreadsheet);
  setupEmailTemplates(spreadsheet);
  setupSystemLogs(spreadsheet);
  const form = setupGoogleForm(spreadsheet);
  setupTriggers(spreadsheet);
  applySheetPresentation(spreadsheet);
  const validation = validateProjectSetup(spreadsheet, form);
  showProjectLinks();
  logSystem('', 'PROJECT_SETUP', 'Code.gs', validation.ok ? 'SUCCESS' : 'WARNING', JSON.stringify(validation));
  return validation;
}

function setupSpreadsheet() {
  const props = PropertiesService.getScriptProperties();
  let ss = props.getProperty('SPREADSHEET_ID') ? SpreadsheetApp.openById(props.getProperty('SPREADSHEET_ID')) : null;
  if (!ss) {
    ss = SpreadsheetApp.create('HR CV Screening - Applications');
    props.setProperty('SPREADSHEET_ID', ss.getId());
    const folderId = props.getProperty('PROJECT_FOLDER_ID');
    if (folderId) DriveApp.getFileById(ss.getId()).moveTo(DriveApp.getFolderById(folderId));
  }
  ensureSheet(ss, SHEETS.APPLICATIONS, APPLICATION_HEADERS);
  ensureSheet(ss, SHEETS.JOBS, JOB_HEADERS);
  ensureSheet(ss, SHEETS.TEMPLATES, TEMPLATE_HEADERS);
  ensureSheet(ss, SHEETS.LOGS, LOG_HEADERS);
  if (!ss.getSheetByName(SHEETS.ANALYTICS)) ss.insertSheet(SHEETS.ANALYTICS);
  return ss;
}

function setupDriveFolders() {
  const p = PropertiesService.getScriptProperties();
  let project = p.getProperty('PROJECT_FOLDER_ID') && DriveApp.getFolderById(p.getProperty('PROJECT_FOLDER_ID'));
  if (!project) { project = DriveApp.createFolder('HR CV Screening Project'); p.setProperty('PROJECT_FOLDER_ID', project.getId()); }
  let cv = p.getProperty('CV_FOLDER_ID') && DriveApp.getFolderById(p.getProperty('CV_FOLDER_ID'));
  if (!cv) { cv = project.createFolder('Candidate CVs'); p.setProperty('CV_FOLDER_ID', cv.getId()); }
  return {project: project, cv: cv};
}

function setupGoogleForm(ss) {
  const p = PropertiesService.getScriptProperties();
  let form = p.getProperty('FORM_ID') && FormApp.openById(p.getProperty('FORM_ID'));
  if (!form) {
    form = FormApp.create('Candidate Application - HR CV Screening');
    form.setDescription('Submit your application details and CV. Uploaded files require a Google sign-in.');
    form.addTextItem().setTitle(FORM_FIELDS.NAME).setRequired(true);
    const email = form.addTextItem().setTitle(FORM_FIELDS.EMAIL).setRequired(true);
    email.setValidation(FormApp.createTextValidation().requireTextIsEmail().build());
    form.addListItem().setTitle(FORM_FIELDS.POSITION).setChoiceValues(['CRM Executive', 'Junior Accountant']).setRequired(true);
    form.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());
    p.setProperty('FORM_ID', form.getId());
  } else if (form.getDestinationId() !== ss.getId()) form.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());
  p.setProperty('FORM_EDIT_URL', form.getEditUrl());
  p.setProperty('FORM_RESPONDER_URL', form.getPublishedUrl());
  // Apps Script's Forms service does not expose an add-file-upload method. Add that item manually.
  return form;
}

function setupJobDescriptions(ss) {
  const sh = ss.getSheetByName(SHEETS.JOBS); if (sh.getLastRow() > 1) return sh;
  const rows = [
    ['CRM Executive','2+ years in customer service or CRM','Any bachelor\'s degree','Good English; CRM software; Excel or Google Sheets','Arabic; Zoho CRM','Assess only evidence stated in the CV.','Active'],
    ['Junior Accountant','1+ year in accounting','B.Com or equivalent','Tally or Zoho Books; Excel; bank reconciliation','VAT knowledge; Arabic','Assess only evidence stated in the CV.','Active']
  ];
  sh.getRange(2,1,rows.length,JOB_HEADERS.length).setValues(rows); return sh;
}
function setupEmailTemplates(ss) {
  const sh = ss.getSheetByName(SHEETS.TEMPLATES); if (sh.getLastRow() > 1) return sh;
  const base = (headerColor, headerText, body) => `<!DOCTYPE html><html><body style="margin:0;padding:0;background:#f4f6f9;font-family:Arial,sans-serif">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6f9;padding:30px 0">
<tr><td align="center">
<table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:8px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08)">
<tr><td style="background:${headerColor};padding:28px 40px">
  <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:600">${headerText}</h1>
  <p style="margin:6px 0 0;color:rgba(255,255,255,0.85);font-size:13px">HR Recruitment Team</p>
</td></tr>
<tr><td style="padding:36px 40px">${body}</td></tr>
<tr><td style="background:#f8f9fa;padding:20px 40px;border-top:1px solid #e9ecef">
  <p style="margin:0;font-size:12px;color:#6c757d">This is an automated notification from our recruitment system. Please do not reply directly to this email.</p>
  <p style="margin:6px 0 0;font-size:12px;color:#6c757d">Reference: {{app_id}}</p>
</td></tr>
</table>
</td></tr></table>
</body></html>`;

  const shortlistBody = `
<p style="margin:0 0 16px;font-size:15px;color:#212529">Dear <strong>{{candidate_name}}</strong>,</p>
<p style="margin:0 0 16px;font-size:15px;color:#212529">We are delighted to inform you that, following a thorough review of your application, you have been <strong>shortlisted</strong> for the position of <strong>{{position}}</strong>.</p>
<div style="background:#e8f5e9;border-left:4px solid #2e7d32;padding:14px 18px;margin:20px 0;border-radius:0 4px 4px 0">
  <p style="margin:0;font-size:14px;color:#1b5e20"><strong>Next Steps:</strong> A member of our HR team will be in touch with you shortly to schedule an interview and provide further details about the selection process.</p>
</div>
<p style="margin:0 0 16px;font-size:15px;color:#212529">We encourage you to review the role requirements and prepare accordingly. Should you have any questions in the meantime, please feel free to reach out.</p>
<p style="margin:24px 0 4px;font-size:15px;color:#212529">We look forward to speaking with you.</p>
<p style="margin:0;font-size:15px;color:#212529">Warm regards,<br><strong>HR Recruitment Team</strong></p>`;

  const rejectBody = `
<p style="margin:0 0 16px;font-size:15px;color:#212529">Dear <strong>{{candidate_name}}</strong>,</p>
<p style="margin:0 0 16px;font-size:15px;color:#212529">Thank you for your interest in the <strong>{{position}}</strong> role and for taking the time to submit your application.</p>
<p style="margin:0 0 16px;font-size:15px;color:#212529">After careful consideration of your profile against our current requirements, we regret to inform you that we will not be moving forward with your application at this stage.</p>
<div style="background:#fff3e0;border-left:4px solid #e65100;padding:14px 18px;margin:20px 0;border-radius:0 4px 4px 0">
  <p style="margin:0;font-size:14px;color:#bf360c">This decision is not a reflection of your overall capabilities. We receive a high volume of applications and must select candidates whose experience most closely matches our immediate needs.</p>
</div>
<p style="margin:0 0 16px;font-size:15px;color:#212529">We wish you every success in your job search and future career endeavours. We encourage you to apply for future openings that match your profile.</p>
<p style="margin:24px 0 4px;font-size:15px;color:#212529">Kind regards,<br><strong>HR Recruitment Team</strong></p>`;

  const requestBody = `
<p style="margin:0 0 16px;font-size:15px;color:#212529">Dear <strong>{{candidate_name}}</strong>,</p>
<p style="margin:0 0 16px;font-size:15px;color:#212529">Thank you for applying for the <strong>{{position}}</strong> position. We have reviewed your application and are pleased with your profile.</p>
<div style="background:#e3f2fd;border-left:4px solid #1565c0;padding:14px 18px;margin:20px 0;border-radius:0 4px 4px 0">
  <p style="margin:0 0 8px;font-size:14px;color:#0d47a1"><strong>Action Required:</strong> To proceed with your application, we kindly request some additional information.</p>
  <p style="margin:0;font-size:14px;color:#0d47a1">Please reply to this email with the requested details at your earliest convenience so we can continue the evaluation process without delay.</p>
</div>
<p style="margin:0 0 16px;font-size:15px;color:#212529">We appreciate your prompt response and look forward to learning more about your experience.</p>
<p style="margin:24px 0 4px;font-size:15px;color:#212529">Best regards,<br><strong>HR Recruitment Team</strong></p>`;

  sh.getRange(2,1,3,4).setValues([
    ['Shortlist', 'Congratulations — You Have Been Shortlisted for {{position}}', base('#2e7d32','Application Update — {{position}}',shortlistBody), 'Active'],
    ['Reject',   'Update Regarding Your Application for {{position}}',           base('#c62828','Application Update — {{position}}',rejectBody),    'Active'],
    ['Request Info', 'Additional Information Required — {{position}} Application', base('#1565c0','Application Update — {{position}}',requestBody), 'Active']
  ]); return sh;
}
function setupSystemLogs(ss) { return ss.getSheetByName(SHEETS.LOGS); }
function configureProjectProperties(resources) {
  const p=PropertiesService.getScriptProperties();
  const scriptUrl='https://script.google.com/home/projects/'+ScriptApp.getScriptId()+'/edit';
  p.setProperties({SPREADSHEET_ID:resources.spreadsheet.getId(), PROJECT_FOLDER_ID:resources.folders.project.getId(), CV_FOLDER_ID:resources.folders.cv.getId(), SPREADSHEET_URL:resources.spreadsheet.getUrl(), PROJECT_FOLDER_URL:resources.folders.project.getUrl(), CV_FOLDER_URL:resources.folders.cv.getUrl(), SCRIPT_URL:scriptUrl, AI_PRIMARY_PROVIDER:p.getProperty('AI_PRIMARY_PROVIDER')||'gemini', AI_FALLBACK_ENABLED:p.getProperty('AI_FALLBACK_ENABLED')||'true', GEMINI_MODEL:p.getProperty('GEMINI_MODEL')||'gemini-2.5-flash', OPENROUTER_MODEL:p.getProperty('OPENROUTER_MODEL')||'openai/gpt-4o-mini', SCORE_HIGH_THRESHOLD:p.getProperty('SCORE_HIGH_THRESHOLD')||'80', SCORE_SUITABLE_THRESHOLD:p.getProperty('SCORE_SUITABLE_THRESHOLD')||'55', PROCESS_DUPLICATES:p.getProperty('PROCESS_DUPLICATES')||'false', MAX_CV_CHARS:p.getProperty('MAX_CV_CHARS')||'24000'},false);
}
function validateProjectSetup(ss,form) {
  const p=PropertiesService.getScriptProperties(), missing=[];
  [SHEETS.APPLICATIONS,SHEETS.JOBS,SHEETS.TEMPLATES,SHEETS.LOGS].forEach(n=>{if(!ss.getSheetByName(n))missing.push('sheet:'+n)});
  ['SPREADSHEET_ID','PROJECT_FOLDER_ID','CV_FOLDER_ID','FORM_ID'].forEach(k=>{if(!p.getProperty(k))missing.push('property:'+k)});
  const triggers=ScriptApp.getProjectTriggers().map(t=>t.getHandlerFunction());
  if(!triggers.includes('handleFormSubmit'))missing.push('trigger:handleFormSubmit');
  if(!triggers.includes('handleDecisionEdit'))missing.push('trigger:handleDecisionEdit');
  return {ok:missing.length===0,missing:missing,formHasUpload:form.getItems().some(i=>String(i.getType())==='FILE_UPLOAD')};
}
function showProjectLinks() {
  const p=PropertiesService.getScriptProperties(), sid=p.getProperty('SPREADSHEET_ID'), fid=p.getProperty('FORM_ID'), pid=p.getProperty('PROJECT_FOLDER_ID'), cid=p.getProperty('CV_FOLDER_ID');
  const links={formEditor:p.getProperty('FORM_EDIT_URL'),formRespondent:p.getProperty('FORM_RESPONDER_URL'),spreadsheet:p.getProperty('SPREADSHEET_URL')||(sid?'https://docs.google.com/spreadsheets/d/'+sid+'/edit':''),driveFolder:p.getProperty('PROJECT_FOLDER_URL')||(pid?'https://drive.google.com/drive/folders/'+pid:''),cvFolder:p.getProperty('CV_FOLDER_URL')||(cid?'https://drive.google.com/drive/folders/'+cid:''),appsScript:p.getProperty('SCRIPT_URL')||('https://script.google.com/home/projects/'+ScriptApp.getScriptId()+'/edit')};
  Logger.log(JSON.stringify(links,null,2)); try {SpreadsheetApp.getUi().alert('Project resources',JSON.stringify(links,null,2),SpreadsheetApp.getUi().ButtonSet.OK)} catch(e) {} return links;
}
function onOpen(){try{SpreadsheetApp.getUi().createMenu('CV Screening').addItem('Show project links','showProjectLinks').addItem('Process pending applications','processPendingApplications').addItem('Refresh Analytics','refreshAnalytics').addToUi()}catch(e){}}

/** Called by deploy-config.mjs through a deployed Apps Script API executable. */
function configureSecretProperties(values) {
  if (!values || typeof values !== 'object' || Array.isArray(values)) throw new Error('Expected a configuration object');
  const allowed = ['GEMINI_API_KEY','OPENROUTER_API_KEY','GEMINI_MODEL','OPENROUTER_MODEL','AI_PRIMARY_PROVIDER','AI_FALLBACK_ENABLED'];
  const clean = {}; Object.keys(values).forEach(k => { if (allowed.indexOf(k) < 0) throw new Error('Unsupported property: '+k); clean[k] = String(values[k]); });
  PropertiesService.getScriptProperties().setProperties(clean, false);
  return {saved: Object.keys(clean)};
}
