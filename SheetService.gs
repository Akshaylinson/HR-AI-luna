function ensureSheet(ss,name,headers){let sh=ss.getSheetByName(name);if(!sh)sh=ss.insertSheet(name);if(sh.getLastRow()===0||sh.getRange(1,1,1,headers.length).getValues()[0].join('')==='')sh.getRange(1,1,1,headers.length).setValues([headers]);sh.setFrozenRows(1);if(!sh.getFilter()&&sh.getLastRow()>0)sh.getRange(1,1,Math.max(1,sh.getLastRow()),headers.length).createFilter();return sh}
const ROW_COLORS={'Highly Suitable':'#b7e1cd','Suitable':'#fff2cc','Not Suitable':'#f4c7c3','Duplicate':'#fce8b2','Error':'#fce8b2'};
const HR_DECIDED_COLOR='#cfe2f3'; // steel blue — HR has made a decision
const SYSTEM_ROW_COLORS=Object.values(ROW_COLORS).concat([HR_DECIDED_COLOR]);
function decisionValidationRule(){return SpreadsheetApp.newDataValidation().requireValueInList(DECISIONS,true).setAllowInvalid(false).build()}
function applyDecisionValidation(sh,firstRow,rowCount){if(rowCount>0)sh.getRange(firstRow,COL.DECISION,rowCount,1).setDataValidation(decisionValidationRule())}
function applySheetPresentation(ss){const app=ss.getSheetByName(SHEETS.APPLICATIONS),jobs=ss.getSheetByName(SHEETS.JOBS),templates=ss.getSheetByName(SHEETS.TEMPLATES),logs=ss.getSheetByName(SHEETS.LOGS);[app,jobs,templates,logs].forEach(sh=>{sh.setFrozenRows(1);sh.getRange(1,1,1,sh.getLastColumn()).setBackground('#19324d').setFontColor('#ffffff').setFontWeight('bold').setWrap(true);sh.autoResizeColumns(1,sh.getLastColumn())});applyDecisionValidation(app,2,Math.max(1,app.getMaxRows()-1));app.setColumnWidth(COL.STRENGTHS,260);app.setColumnWidth(COL.MISSING,260);app.setColumnWidth(COL.REASON,340);app.setColumnWidth(COL.DECISION,150);app.setConditionalFormatRules([]);app.getRange('A:U').protect().setWarningOnly(true);app.getRange('W:AA').protect().setWarningOnly(true)}
// Only recolor blank cells or fills previously used by this script. Custom fills
// anywhere in the row belong to HR and survive category/decision changes.
function applySystemRowColor(sheetRow,color){const sh=applicationSheet(),rowRange=sh.getRange(sheetRow,1,1,APPLICATION_HEADERS.length),rowBgs=rowRange.getBackgrounds()[0];const newBgs=[rowBgs.map(existing=>{const isDefault=existing==='#ffffff'||existing==null||existing==='';return (isDefault||SYSTEM_ROW_COLORS.includes(String(existing).toLowerCase()))?(color||null):existing;})];rowRange.setBackgrounds(newBgs)}
function colorApplicationRow(sheetRow,category){const color=ROW_COLORS[category];if(color)applySystemRowColor(sheetRow,color)}
function colorRowHRDecided(sheetRow){applySystemRowColor(sheetRow,HR_DECIDED_COLOR)}
function recolorAllApplicationRows(){const sh=applicationSheet(),last=sh.getLastRow();if(last<2)return;const vals=sh.getRange(2,1,last-1,APPLICATION_HEADERS.length).getValues();for(let i=0;i<vals.length;i++){const decision=String(vals[i][COL.DECISION-1]||''),category=String(vals[i][COL.CATEGORY-1]||'');if(decision&&decision!=='Pending'){colorRowHRDecided(i+2);}else if(category){colorApplicationRow(i+2,category);}}}
function sortApplications(){
  const sh=applicationSheet();
  if(sh.getLastRow()>2){
    sh.getRange(2,1,sh.getLastRow()-1,APPLICATION_HEADERS.length)
      .sort([{column:COL.POSITION,ascending:true},{column:COL.SCORE,ascending:false}]);
    recolorAllApplicationRows();
  }
}
function getJobDescription(position){const sh=SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID')).getSheetByName(SHEETS.JOBS),v=sh.getDataRange().getValues(),target=normalizePosition(position);for(let i=1;i<v.length;i++)if(normalizePosition(v[i][0])===target&&String(v[i][6]).toLowerCase()==='active')return {position:v[i][0],experience:v[i][1],education:v[i][2],mandatory_skills:v[i][3],preferred_skills:v[i][4],instructions:v[i][5]};return null}
