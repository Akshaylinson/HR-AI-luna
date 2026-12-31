const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const gsFiles = fs.readdirSync(root).filter(name => name.endsWith('.gs')).sort();
const projectSource = gsFiles.map(name => fs.readFileSync(path.join(root, name), 'utf8')).join('\n');

function makeRuntime(initialProperties = {}) {
  const values = {...initialProperties};
  const props = {
    getProperty: key => values[key] == null ? null : String(values[key]),
    setProperty: (key, value) => { values[key] = String(value); },
    setProperties: (next, deleteAll) => {
      if (deleteAll) Object.keys(values).forEach(key => delete values[key]);
      Object.keys(next).forEach(key => { values[key] = String(next[key]); });
    }
  };
  const context = vm.createContext({
    PropertiesService: {getScriptProperties: () => props},
    Utilities: {sleep: () => {}, getUuid: () => '12345678-1234-1234-1234-123456789012'},
    console,
    SpreadsheetApp: {}
  });
  vm.runInContext(projectSource, context, {filename: 'apps-script-project.gs'});
  return {context, values};
}

function jsonInContext(context, expression) {
  return JSON.parse(vm.runInContext('JSON.stringify(' + expression + ')', context));
}

function appRow(context, overrides = {}) {
  const col = jsonInContext(context, 'COL');
  const row = Array(27).fill('');
  row[col.ID - 1] = 'APP-TEST1234';
  row[col.NAME - 1] = 'Candidate';
  row[col.EMAIL - 1] = 'candidate@example.com';
  row[col.POSITION - 1] = 'CRM Executive';
  row[col.STATUS - 1] = 'Completed';
  row[col.DECISION - 1] = 'Shortlist';
  Object.keys(overrides).forEach(key => { row[col[key] - 1] = overrides[key]; });
  return row;
}

test('all Apps Script source parses together; manifest and sheet columns agree', () => {
  assert.doesNotThrow(() => new vm.Script(projectSource));
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'appsscript.json'), 'utf8'));
  assert.equal(manifest.runtimeVersion, 'V8');
  const {context} = makeRuntime();
  assert.equal(jsonInContext(context, 'APPLICATION_HEADERS.length'), 27);
  assert.equal(jsonInContext(context, 'Math.max(...Object.values(COL))'), 27);
});

test('normalization, upload reference extraction, and supported file detection', () => {
  const {context} = makeRuntime();
  assert.equal(context.normalizeEmail('  HR@Example.COM '), 'hr@example.com');
  assert.equal(context.normalizePosition('Junior   Accountant!'), 'junior accountant');
  assert.equal(context.resolveDriveFileId('https://drive.google.com/open?id=Abc_def-12345678901234567890'), 'Abc_def-12345678901234567890');
  assert.equal(context.resolveDriveFileId('no upload'), '');
  assert.equal(context.detectFileType('candidate.PDF', ''), 'PDF');
  assert.equal(context.detectFileType('resume.docx', ''), 'DOCX');
  assert.equal(context.detectFileType('resume.txt', 'text/plain'), 'UNKNOWN');
  assert.equal(context.safeSheetValue('=IMPORTXML("https://example.com")'), `'=IMPORTXML("https://example.com")`);
  assert.equal(context.safeSheetValue('+971500000000'), "'+971500000000");
  assert.equal(context.safeSheetValue(42), 42);
});

test('submission parser reads the exact configured Form field names', () => {
  const {context} = makeRuntime();
  const fields = jsonInContext(context, 'FORM_FIELDS');
  const result = context.readSubmission({
    namedValues: {
      [fields.NAME]: ['A Candidate'], [fields.EMAIL]: ['A@Example.com'],
      [fields.POSITION]: ['CRM Executive'], [fields.CV]: ['https://drive.google.com/open?id=Abc_def-12345678901234567890']
    }, values: ['2026-12-31T10:00:00Z']
  });
  assert.equal(result.name, 'A Candidate');
  assert.equal(result.email, 'A@Example.com');
  assert.match(result.cvRef, /Abc_def-12345678901234567890/);
  for (const doc of ['README.md', 'DEMO_GUIDE.md']) {
    assert.ok(fs.readFileSync(path.join(root, doc), 'utf8').includes(fields.CV), `${doc} should document the configured file-upload question`);
  }
});

test('AI response validator accepts normal and fenced JSON, rejects invalid scores', () => {
  const {context} = makeRuntime({SCORE_HIGH_THRESHOLD: '80', SCORE_SUITABLE_THRESHOLD: '55'});
  const response = JSON.stringify({score: 79.6, experience_years: 3, key_skills: ['Excel'], strengths: ['Evidence'], missing_requirements: [], reason: 'Relevant experience'});
  let parsed = context.validateAiResponse(response);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.data.score, 80);
  assert.equal(parsed.data.category, 'Suitable');
  assert.equal(context.validateAiResponse('```json\n' + response + '\n```').ok, true);
  for (const value of ['not json', '{}', '{"score":null}', '{"score":true}', '{"score":[]}', '{"score":101}', '{"score":-1}', '{"score":60,"experience_years":true}', '{"score":60,"experience_years":-1}']) {
    assert.equal(context.validateAiResponse(value).ok, false, value);
  }
});

test('provider manager retries malformed output but does not cross-provider fallback', () => {
  const {context} = makeRuntime({AI_PRIMARY_PROVIDER: 'gemini', AI_FALLBACK_ENABLED: 'true'});
  let geminiCalls = 0, fallbackCalls = 0;
  context.logSystem = () => {};
  context.callGemini = () => { geminiCalls++; return {text: 'bad json', model: 'test-gemini'}; };
  context.callOpenRouter = () => { fallbackCalls++; return {text: JSON.stringify({score: 65}), model: 'test-router'}; };
  const result = context.evaluateCv('text', 'Role', {});
  assert.equal(result.success, false);
  assert.equal(geminiCalls, 2);
  assert.equal(fallbackCalls, 0);
});

test('provider manager retries transient errors and respects disabled fallback', () => {
  const {context} = makeRuntime({AI_PRIMARY_PROVIDER: 'gemini', AI_FALLBACK_ENABLED: 'false'});
  let geminiCalls = 0, fallbackCalls = 0;
  context.logSystem = () => {};
  context.callGemini = () => { geminiCalls++; throw new Error('Gemini HTTP 503'); };
  context.callOpenRouter = () => { fallbackCalls++; throw new Error('should not be called'); };
  const result = context.evaluateCv('text', 'Role', {});
  assert.equal(result.success, false);
  assert.equal(geminiCalls, 2);
  assert.equal(fallbackCalls, 0);
});

test('provider manager falls back after exhausted transient errors when enabled', () => {
  const {context} = makeRuntime({AI_PRIMARY_PROVIDER: 'gemini', AI_FALLBACK_ENABLED: 'true'});
  let geminiCalls = 0, fallbackCalls = 0;
  context.logSystem = () => {};
  context.callGemini = () => { geminiCalls++; throw new Error('Gemini HTTP 503'); };
  context.callOpenRouter = () => { fallbackCalls++; return {text: JSON.stringify({score: 65}), model: 'test-router'}; };
  const result = context.evaluateCv('text', 'Role', {});
  assert.equal(result.success, true);
  assert.equal(result.provider, 'openrouter');
  assert.equal(geminiCalls, 2);
  assert.equal(fallbackCalls, 1);
});

test('CV extraction falls back to OCR for PDF and XML parsing for DOCX', () => {
  const {context} = makeRuntime();
  const attempts = [];
  context.DriveApp = {getFileById: id => ({getName: () => id, getMimeType: () => id.endsWith('.pdf') ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'})};
  context.extractWithDriveConversion = (file, ocr) => { attempts.push([file.getName(), ocr]); return ocr ? 'Readable PDF CV '.repeat(8) : ''; };
  context.parseDocx = () => 'Readable DOCX CV '.repeat(8);
  const pdf = context.extractCv('resume.pdf');
  assert.equal(pdf.success, true);
  assert.equal(pdf.method, 'DRIVE_OCR');
  const docx = context.extractCv('resume.docx');
  assert.equal(docx.success, true);
  assert.equal(docx.method, 'DOCX_XML');
  assert.deepEqual(attempts, [['resume.pdf', false], ['resume.pdf', true], ['resume.docx', false]]);
});

test('duplicate detection matches normalized email plus position only', () => {
  const {context} = makeRuntime();
  const col = jsonInContext(context, 'COL');
  const rows = [[], []];
  rows[1][col.EMAIL - 1] = 'Person@Example.com';
  rows[1][col.POSITION - 1] = 'Junior Accountant';
  context.applicationSheet = () => ({getDataRange: () => ({getValues: () => rows})});
  assert.equal(context.findDuplicate(' person@example.com ', 'Junior-Accountant'), true);
  assert.equal(context.findDuplicate('person@example.com', 'CRM Executive'), false);
  assert.equal(context.findDuplicate('', 'CRM Executive'), false);
});

test('application sorting uses position ascending then score descending and recolors afterward', () => {
  const {context} = makeRuntime();
  const col = jsonInContext(context, 'COL');
  let sortSpec, recolored = 0;
  context.applicationSheet = () => ({getLastRow: () => 4, getRange: (row, column, rows, columns) => ({sort: spec => { sortSpec = {row, column, rows, columns, spec}; }})});
  context.recolorAllApplicationRows = () => { recolored++; };
  context.sortApplications();
  assert.deepEqual(JSON.parse(JSON.stringify(sortSpec.spec)), [{column: col.POSITION, ascending: true}, {column: col.SCORE, ascending: false}]);
  assert.equal(recolored, 1);
});

test('new application rows keep the expected schema, Pending default, and decision validation', () => {
  const {context} = makeRuntime();
  let inserted, validated = false, released = false;
  const rowRange = {
    setValues: values => { inserted = values[0]; },
    setBackground: () => rowRange, setFontColor: () => rowRange, setFontWeight: () => rowRange
  };
  const sh = {
    insertRowAfter: () => {},
    getRange: (r, c, rows, cols) => c === 1 ? rowRange : {setDataValidation: () => { validated = true; }}
  };
  context.LockService = {getScriptLock: () => ({waitLock: () => {}, releaseLock: () => {released = true;}})};
  context.applicationSheet = () => sh;
  context.findDuplicate = () => false;
  context.resolveDriveFileId = () => '';
  context.SpreadsheetApp.newDataValidation = () => ({
    requireValueInList: () => ({setAllowInvalid: () => ({build: () => ({rule: true})})})
  });
  const result = context.createApplication({name: '=IMPORTXML("https://example.com")', email: 'HR@Example.com', position: 'CRM Executive'});
  const col = jsonInContext(context, 'COL');
  assert.equal(result.row, 2);
  assert.equal(result.duplicate, false);
  assert.equal(inserted.length, 27);
  assert.equal(inserted[col.NAME - 1], "'=IMPORTXML(\"https://example.com\")");
  assert.equal(inserted[col.EMAIL - 1], 'hr@example.com');
  assert.equal(inserted[col.DECISION - 1], 'Pending');
  assert.equal(validated, true);
  assert.equal(released, true);
});

test('application processing writes completion data and marks extraction failures', () => {
  const {context} = makeRuntime();
  const col = jsonInContext(context, 'COL');
  const row = appRow(context, {[Object.keys(col).find(key => col[key] === 15)]: 'file-id'});
  let writes = [], colored = 0, sorted = 0;
  context.findApplicationRow = () => 2;
  context.applicationSheet = () => ({getRange: () => ({getValues: () => [row]})});
  context.updateApplication = (r, values) => writes.push(values);
  context.logSystem = () => {};
  context.colorApplicationRow = () => { colored++; };
  context.sortApplications = () => { sorted++; };
  context.extractCv = () => ({success: true, method: 'DRIVE_CONVERSION', characterCount: 100, text: 'CV text'});
  context.getJobDescription = () => ({position: 'CRM Executive'});
  context.evaluateCv = () => ({success: true, provider: 'gemini', model: 'test', data: {phone: '', experience_years: 0, education: 'Degree', key_skills: ['Excel'], score: 75, strengths: ['Skill match'], missing_requirements: [], category: 'Suitable', reason: 'Evidence'}});
  context.processApplication('APP-TEST1234');
  assert.ok(writes.some(update => update[col.STATUS] === 'Completed'));
  assert.equal(colored, 1);
  assert.equal(sorted, 1);

  writes = [];
  context.extractCv = () => ({success: false, method: 'ALL_METHODS_FAILED', characterCount: 0, error: 'Unreadable CV'});
  context.processApplication('APP-TEST1234');
  assert.ok(writes.some(update => update[col.STATUS] === 'Error' && update[col.ERROR] === 'Unreadable CV'));
});

test('pending queue caps each pass at five applications', () => {
  const {context} = makeRuntime();
  const col = jsonInContext(context, 'COL');
  const rows = [Array(27).fill('')];
  for (let i = 0; i < 7; i++) {
    const row = Array(27).fill('');
    row[col.ID - 1] = 'APP-' + i;
    row[col.STATUS - 1] = 'Pending';
    rows.push(row);
  }
  const calls = [];
  context.applicationSheet = () => ({getDataRange: () => ({getValues: () => rows})});
  context.processApplication = id => calls.push(id);
  context.processPendingApplications();
  assert.deepEqual(calls, ['APP-0', 'APP-1', 'APP-2', 'APP-3', 'APP-4']);
});

test('HTML email placeholders are escaped and a reserved/sent decision blocks repeats', () => {
  const {context} = makeRuntime();
  assert.equal(context.escapeHtml(`A&B <script>"'`), 'A&amp;B &lt;script&gt;&quot;&#39;');
  assert.equal(context.replaceHtmlPlaceholders('<p>{{candidate_name}}</p>', {candidate_name: '<img src=x>', position: '', app_id: ''}), '<p>&lt;img src=x&gt;</p>');
  const app = appRow(context, {NAME: '<img src=x onerror=alert(1)>'});
  let sent = [], logs = [], alreadyReserved = false;
  context.LockService = {getScriptLock: () => ({waitLock: () => {}, releaseLock: () => {}})};
  context.applicationSheet = () => ({getRange: () => ({getValues: () => [app]})});
  context.hasDecisionEmail = () => alreadyReserved;
  context.getEmailTemplate = () => ({subject: 'Shortlist', body: '<p>Hello {{candidate_name}}</p>'});
  context.GmailApp = {sendEmail: (...args) => sent.push(args)};
  context.logSystem = (...args) => logs.push(args);
  context.updateApplication = () => {};
  context.sendDecisionEmail(2);
  assert.equal(sent.length, 1);
  assert.match(sent[0][3].htmlBody, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.equal(logs[0][1], 'EMAIL_DECISION_STARTED');
  alreadyReserved = true;
  context.sendDecisionEmail(2);
  assert.equal(sent.length, 1);
});

test('analytics header checkbox handler refreshes without entering the HR decision flow', () => {
  const {context} = makeRuntime();
  let refreshes = 0, emails = 0;
  context.refreshAnalytics = () => { refreshes++; };
  context.sendDecisionEmail = () => { emails++; };
  context.handleDecisionEdit({range: {getSheet: () => ({getName: () => 'Analytics'}), getA1Notation: () => 'M1'}, value: 'TRUE'});
  assert.equal(refreshes, 1);
  assert.equal(emails, 0);
});

test('HR decision edits color the row and invoke the existing decision email path', () => {
  const {context} = makeRuntime();
  let colored = 0, emails = 0;
  context.colorRowHRDecided = () => { colored++; };
  context.sendDecisionEmail = () => { emails++; };
  context.logSystem = () => {};
  context.handleDecisionEdit({
    range: {getSheet: () => ({getName: () => 'Applications'}), getColumn: () => 22, getRow: () => 2, getValue: () => 'Shortlist'},
    value: 'Shortlist'
  });
  assert.equal(colored, 1);
  assert.equal(emails, 1);
});

test('analytics refresh preserves its sheet and lays out right-side and position charts', () => {
  const {context} = makeRuntime({SPREADSHEET_ID: 'test-sheet'});
  const col = jsonInContext(context, 'COL');
  const rows = [
    appRow(context, {CATEGORY: 'Highly Suitable', SCORE: 88, POSITION: 'CRM Executive', DECISION: 'Shortlist', EMAIL_STATUS: 'Sent'}),
    appRow(context, {CATEGORY: 'Suitable', SCORE: 65, POSITION: 'Junior Accountant', DECISION: 'Reject'}),
    appRow(context, {CATEGORY: 'Not Suitable', SCORE: 45, POSITION: 'CRM Executive', DECISION: 'Pending'})
  ];
  let charts = [], insertedSheet = false, checkboxAdded = false, gutterWidth = 0;
  const chain = {
    breakApart() { return this; }, clear() { return this; }, setFontFamily() { return this; }, setVerticalAlignment() { return this; },
    merge() { return this; }, setValue() { return this; }, setValues() { return this; }, setBackground() { return this; },
    setFontColor() { return this; }, setFontWeight() { return this; }, setFontSize() { return this; }, setHorizontalAlignment() { return this; },
    setWrap() { return this; }, setFontStyle() { return this; }, setBorder() { return this; }, insertCheckboxes() { checkboxAdded = true; return this; }
  };
  function chartBuilder() {
    const chart = {position: null};
    const builder = {};
    ['setChartType', 'addRange', 'setNumHeaders', 'setOption'].forEach(method => { builder[method] = () => builder; });
    builder.setPosition = (row, column) => { chart.position = [row, column]; return builder; };
    builder.build = () => chart;
    return builder;
  }
  const analytics = {
    getCharts: () => charts,
    removeChart: chart => { charts = charts.filter(current => current !== chart); },
    getLastRow: () => 30,
    getRange: () => chain,
    setHiddenGridlines: () => {}, setRowHeight: () => {}, setColumnWidth: (column, width) => { if (column === 9) gutterWidth = width; },
    setTabColor: () => {}, newChart: chartBuilder, insertChart: chart => charts.push(chart)
  };
  const apps = {
    getLastRow: () => rows.length + 1,
    getRange: (firstRow, firstColumn, rowCount) => ({getValues: () => rows.slice(firstRow - 2, firstRow - 2 + rowCount)})
  };
  const logs = {getLastRow: () => 1};
  const spreadsheet = {
    getSheetByName: name => name === 'Applications' ? apps : name === 'System Logs' ? logs : analytics,
    insertSheet: () => { insertedSheet = true; return analytics; },
    toast: () => {}
  };
  context.SpreadsheetApp.openById = () => spreadsheet;
  context.SpreadsheetApp.flush = () => {};
  context.SpreadsheetApp.BorderStyle = {SOLID: 'SOLID'};
  context.Charts = {ChartType: {PIE: 'PIE', BAR: 'BAR', COLUMN: 'COLUMN'}};
  context.Session = {getScriptTimeZone: () => 'Asia/Kolkata'};
  context.Utilities.formatDate = () => 'test-time';
  context.refreshAnalytics();
  assert.equal(insertedSheet, false);
  assert.equal(checkboxAdded, true);
  assert.equal(gutterWidth, 38);
  assert.deepEqual(charts.map(chart => chart.position), [[4, 10], [17, 10], [30, 10], [29, 1]]);
});

