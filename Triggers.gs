function setupTriggers(ss){
  const p=PropertiesService.getScriptProperties(), sid=(ss||SpreadsheetApp.openById(p.getProperty('SPREADSHEET_ID'))).getId(), formId=p.getProperty('FORM_ID');
  ScriptApp.getProjectTriggers().forEach(t=>{if(['handleFormSubmit','handleDecisionEdit','processPendingApplications'].includes(t.getHandlerFunction()))ScriptApp.deleteTrigger(t)});
  ScriptApp.newTrigger('handleFormSubmit').forSpreadsheet(sid).onFormSubmit().create();
  ScriptApp.newTrigger('handleDecisionEdit').forSpreadsheet(sid).onEdit().create();
  ScriptApp.newTrigger('processPendingApplications').timeBased().everyMinutes(10).create();
  return ScriptApp.getProjectTriggers();
}
function handleFormSubmit(e){try{const data=readSubmission(e);const app=createApplication(data);logSystem(app.id,'FORM_SUBMISSION','Triggers.gs','SUCCESS','Application row created'); if(app.duplicate && !boolProp('PROCESS_DUPLICATES')){updateApplication(app.row,{[COL.STATUS]:STATUS.DUPLICATE});return;} processApplication(app.id);}catch(err){logSystem('','FORM_SUBMISSION','Triggers.gs','ERROR',err.message, '',err.stack||'');throw err}}
function readSubmission(e){const n=e&&e.namedValues||{};const value=(key)=>{const v=n[key];return Array.isArray(v)?v.join(', '):(v||'')};return {name:value(FORM_FIELDS.NAME),email:value(FORM_FIELDS.EMAIL),position:value(FORM_FIELDS.POSITION),cvRef:value(FORM_FIELDS.CV),submittedAt:e&&e.values&&e.values[0]?new Date(e.values[0]):new Date()}}
function handleDecisionEdit(e){if(!e||!e.range)return;const sh=e.range.getSheet();if(sh.getName()!==SHEETS.APPLICATIONS||e.range.getColumn()!==COL.DECISION||e.range.getRow()<2)return;const row=e.range.getRow(),decision=String(e.range.getValue()||'');try{if(decision&&decision!=='Pending'){colorRowHRDecided(row);}else{const category=String(sh.getRange(row,COL.CATEGORY).getValue()||'');if(category)colorApplicationRow(row,category);else{sh.getRange(row,1,1,APPLICATION_HEADERS.length).setBackground(null);}}sendDecisionEmail(row);}catch(err){logSystem(String(sh.getRange(row,COL.ID).getValue()),'EMAIL_DECISION','EmailService.gs','ERROR',err.message,'',err.stack||'')}}
