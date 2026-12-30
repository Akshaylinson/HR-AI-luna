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
  sh.getRange(2,1,3,4).setValues([
    ['Shortlist','Update on your {{position}} application','Hello {{candidate_name}},\n\nWe are pleased to let you know that we would like to move forward with your application for {{position}}. Our team will contact you with next steps.\n\nRegards,\nHR Team','Active'],
    ['Reject','Update on your {{position}} application','Hello {{candidate_name}},\n\nThank you for applying for {{position}}. After review, we will not be moving forward with your application at this time.\n\nRegards,\nHR Team','Active'],
    ['Request Info','More information about your {{position}} application','Hello {{candidate_name}},\n\nWe are reviewing your application for {{position}} and would appreciate some additional information. Please reply to this email.\n\nRegards,\nHR Team','Active']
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
function onOpen(){try{SpreadsheetApp.getUi().createMenu('CV Screening').addItem('Show project links','showProjectLinks').addItem('Process pending applications','processPendingApplications').addToUi()}catch(e){}}

/** Called by deploy-config.mjs through a deployed Apps Script API executable. */
function configureSecretProperties(values) {
  if (!values || typeof values !== 'object' || Array.isArray(values)) throw new Error('Expected a configuration object');
  const allowed = ['GEMINI_API_KEY','OPENROUTER_API_KEY','GEMINI_MODEL','OPENROUTER_MODEL','AI_PRIMARY_PROVIDER','AI_FALLBACK_ENABLED'];
  const clean = {}; Object.keys(values).forEach(k => { if (allowed.indexOf(k) < 0) throw new Error('Unsupported property: '+k); clean[k] = String(values[k]); });
  PropertiesService.getScriptProperties().setProperties(clean, false);
  return {saved: Object.keys(clean)};
}
