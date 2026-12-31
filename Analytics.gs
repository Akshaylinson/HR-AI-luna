function refreshAnalytics() {
  const ss = SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID'));
  let sh = ss.getSheetByName(SHEETS.ANALYTICS);
  if (!sh) sh = ss.insertSheet(SHEETS.ANALYTICS);
  // Rebuild only the generated dashboard area. Keep the sheet itself (and its
  // tab identity) so links and references to Analytics remain valid.
  sh.getCharts().forEach(function(chart){ sh.removeChart(chart); });
  const clearRows = Math.max(sh.getLastRow(), 21);
  sh.getRange(1, 1, clearRows, 15).breakApart();
  sh.getRange(1, 1, clearRows, 15).clear();
  sh.setHiddenGridlines(true);
  sh.getRange(1, 1, Math.max(clearRows, 45), 15).setFontFamily('Arial').setVerticalAlignment('middle');

  const apps = ss.getSheetByName(SHEETS.APPLICATIONS);
  const logs = ss.getSheetByName(SHEETS.LOGS);
  const lastApp = apps.getLastRow();
  const appData = lastApp > 1 ? apps.getRange(2, 1, lastApp - 1, APPLICATION_HEADERS.length).getValues() : [];
  const lastLog = logs.getLastRow();
  const logData = lastLog > 1 ? logs.getRange(2, 1, lastLog - 1, LOG_HEADERS.length).getValues() : [];

  // Aggregate
  const total = appData.length;
  var completed = 0, errors = 0, duplicates = 0, pending = 0;
  var highSuitable = 0, suitable = 0, notSuitable = 0;
  var shortlisted = 0, rejected = 0, requestInfo = 0, hrPending = 0;
  var emailsSent = 0, above60 = 0, above80 = 0;
  var byPosition = {}, scoreAll = 0, scoreCount = 0;
  var bands = [0, 0, 0, 0]; // 80-100, 60-79, 40-59, 0-39

  for (var i = 0; i < appData.length; i++) {
    var r = appData[i];
    var status    = String(r[COL.STATUS - 1] || '');
    var category  = String(r[COL.CATEGORY - 1] || '');
    var decision  = String(r[COL.DECISION - 1] || '');
    var emailSt   = String(r[COL.EMAIL_STATUS - 1] || '');
    var score     = Number(r[COL.SCORE - 1]) || 0;
    var position  = String(r[COL.POSITION - 1] || 'Unknown');
    var dup       = String(r[COL.DUPLICATE - 1] || '');

    if (status === STATUS.COMPLETED) completed++;
    if (status === STATUS.ERROR || status === STATUS.AI_ERROR) errors++;
    if (dup === 'Duplicate') duplicates++;
    if (status === STATUS.PENDING || status === STATUS.PROCESSING) pending++;
    if (category === 'Highly Suitable') highSuitable++;
    else if (category === 'Suitable') suitable++;
    else if (category === 'Not Suitable') notSuitable++;
    if (decision === 'Shortlist') shortlisted++;
    else if (decision === 'Reject') rejected++;
    else if (decision === 'Request Info') requestInfo++;
    else hrPending++;
    if (emailSt === 'Sent') emailsSent++;
    if (score >= 60) above60++;
    if (score >= 80) above80++;
    if (score > 0) { scoreAll += score; scoreCount++; }
    byPosition[position] = (byPosition[position] || 0) + 1;
    if (score >= 80) bands[0]++;
    else if (score >= 60) bands[1]++;
    else if (score >= 40) bands[2]++;
    else if (score > 0) bands[3]++;
  }

  var avgScore = scoreCount > 0 ? Math.round(scoreAll / scoreCount) : 0;
  var emailErrors = 0, procErrors = 0;
  for (var j = 0; j < logData.length; j++) {
    if (String(logData[j][4]) === 'ERROR') {
      if (String(logData[j][2]).indexOf('EMAIL') === 0) emailErrors++;
      if (String(logData[j][2]) === 'APPLICATION_PROCESSING') procErrors++;
    }
  }

  var H_BG = '#19324d', H_FG = '#ffffff';
  var S_BG = '#e8edf2', S_FG = '#19324d';
  var CARD = ['#dce8f5','#d4edda','#fff3cd','#f8d7da','#e2d9f3','#d1ecf1','#fde8d8','#e9ecef'];

  function setCell(row, col, val, bg, fg, bold, size, align, wrap) {
    var c = sh.getRange(row, col);
    c.setValue(val);
    if (bg) c.setBackground(bg);
    if (fg) c.setFontColor(fg);
    if (bold !== undefined) c.setFontWeight(bold ? 'bold' : 'normal');
    if (size) c.setFontSize(size);
    if (align) c.setHorizontalAlignment(align);
    if (wrap) c.setWrap(true);
  }

  function mergeRow(row, col, width, val, bg, fg, bold, size) {
    var rng = sh.getRange(row, col, 1, width);
    rng.merge();
    rng.setValue(val);
    if (bg) rng.setBackground(bg);
    if (fg) rng.setFontColor(fg);
    rng.setFontWeight(bold ? 'bold' : 'normal');
    if (size) rng.setFontSize(size);
    rng.setVerticalAlignment('middle');
  }

  function tableHdr(row, col, headers) {
    var rng = sh.getRange(row, col, 1, headers.length);
    rng.setValues([headers]);
    rng.setBackground(H_BG);
    rng.setFontColor(H_FG);
    rng.setFontWeight('bold');
    rng.setFontSize(9);
    sh.setRowHeight(row, 22);
  }

  function pct(num, den) { return den > 0 ? Math.round(num / den * 100) + '%' : '-'; }

  // Title
  mergeRow(1, 1, 12, 'HR CV Screening  |  Analytics Dashboard', H_BG, H_FG, true, 14);
  sh.getRange(1, 1, 1, 12).setHorizontalAlignment('left');
  sh.getRange('M1').insertCheckboxes().setValue(false).setBackground('#2f75b5').setHorizontalAlignment('center');
  sh.getRange('N1').setValue('REFRESH').setBackground('#2f75b5').setFontColor('#ffffff').setFontWeight('bold').setFontSize(9).setHorizontalAlignment('left');
  sh.getRange('M1:N1').setVerticalAlignment('middle');
  sh.setRowHeight(1, 40);
  mergeRow(2, 1, 15, 'Last refreshed: ' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd MMM yyyy, HH:mm'), null, '#666666', false, 9);
  sh.getRange(2, 1, 1, 15).setHorizontalAlignment('right').setFontStyle('italic');
  sh.setRowHeight(2, 18);

  // Section: Overview
  mergeRow(4, 1, 8, 'OVERVIEW', S_BG, S_FG, true, 11);
  sh.setRowHeight(4, 28);
  var kpis = [
    ['Total Apps', total], ['Completed', completed], ['Pending', pending], ['Errors', errors],
    ['Duplicates', duplicates], ['Emails Sent', emailsSent], ['Avg Score', avgScore], ['Score 60+', above60]
  ];
  for (var k = 0; k < kpis.length; k++) {
    setCell(5, k + 1, kpis[k][0], CARD[k], '#333333', true, 9, 'center', true);
    setCell(6, k + 1, kpis[k][1], CARD[k], '#19324d', true, 18, 'center', false);
    sh.setRowHeight(5, 24); sh.setRowHeight(6, 38);
  }
  sh.getRange(5, 1, 2, 8).setBorder(true, true, true, true, true, true, '#cbd5e1', SpreadsheetApp.BorderStyle.SOLID);

  // Section: AI Category
  mergeRow(8, 1, 4, 'AI CATEGORY BREAKDOWN', S_BG, S_FG, true, 11);
  sh.setRowHeight(8, 28);
  tableHdr(9, 1, ['Category', 'Count', '% of Completed', '']);
  var catData = [
    ['Highly Suitable', highSuitable, pct(highSuitable, completed)],
    ['Suitable',        suitable,     pct(suitable, completed)],
    ['Not Suitable',    notSuitable,  pct(notSuitable, completed)]
  ];
  var catBg = ['#b7e1cd', '#fff2cc', '#f4c7c3'];
  for (var c = 0; c < catData.length; c++) {
    sh.getRange(10 + c, 1, 1, 3).setValues([catData[c]]).setFontSize(10);
    sh.getRange(10 + c, 1).setBackground(catBg[c]);
  }
  sh.getRange(9, 1, 4, 3).setBorder(true, true, true, true, true, true, '#d7dee8', SpreadsheetApp.BorderStyle.SOLID);

  // Section: HR Decision
  mergeRow(8, 5, 4, 'HR DECISION BREAKDOWN', S_BG, S_FG, true, 11);
  sh.setRowHeight(8, 28);
  tableHdr(9, 5, ['Decision', 'Count', '% of Total', '']);
  var decData = [
    ['Shortlist',    shortlisted, pct(shortlisted, total)],
    ['Reject',       rejected,    pct(rejected, total)],
    ['Request Info', requestInfo, pct(requestInfo, total)],
    ['Pending',      hrPending,   pct(hrPending, total)]
  ];
  var decBg = ['#b7e1cd', '#f4c7c3', '#dce8f5', '#fff3cd'];
  for (var d = 0; d < decData.length; d++) {
    sh.getRange(10 + d, 5, 1, 3).setValues([decData[d]]).setFontSize(10);
    sh.getRange(10 + d, 5).setBackground(decBg[d]);
  }
  sh.getRange(9, 5, 5, 3).setBorder(true, true, true, true, true, true, '#d7dee8', SpreadsheetApp.BorderStyle.SOLID);

  // Section: By Position, below the category and HR decision tables.
  var positions = Object.keys(byPosition).sort();
  mergeRow(15, 1, 8, 'APPLICATIONS BY POSITION', S_BG, S_FG, true, 11);
  sh.setRowHeight(15, 28);
  tableHdr(16, 1, ['Position', 'Total', 'Shortlist', 'Reject', 'Req.Info', 'Pending']);
  for (var p = 0; p < positions.length; p++) {
    var pos = positions[p];
    var pa = appData.filter(function(x){ return String(x[COL.POSITION-1]||'') === pos; });
    sh.getRange(17 + p, 1, 1, 6).setValues([[
      pos, pa.length,
      pa.filter(function(x){ return x[COL.DECISION-1]==='Shortlist'; }).length,
      pa.filter(function(x){ return x[COL.DECISION-1]==='Reject'; }).length,
      pa.filter(function(x){ return x[COL.DECISION-1]==='Request Info'; }).length,
      pa.filter(function(x){ return !x[COL.DECISION-1]||x[COL.DECISION-1]==='Pending'; }).length
    ]]).setFontSize(10);
  }
  sh.getRange(16, 1, Math.max(1, positions.length + 1), 6).setBorder(true, true, true, true, true, true, '#d7dee8', SpreadsheetApp.BorderStyle.SOLID);

  // Score and system health tables continue below Applications by Position.
  var scoreSectionRow = 18 + Math.max(positions.length, 1);
  mergeRow(scoreSectionRow, 1, 4, 'SCORE DISTRIBUTION', S_BG, S_FG, true, 11);
  sh.setRowHeight(scoreSectionRow, 28);
  tableHdr(scoreSectionRow + 1, 1, ['Score Range', 'Count', '', '']);
  var bandLabels = ['80 - 100', '60 - 79', '40 - 59', '0 - 39'];
  for (var b = 0; b < 4; b++) {
    sh.getRange(scoreSectionRow + 2 + b, 1, 1, 2).setValues([[bandLabels[b], bands[b]]]).setFontSize(10);
  }

  mergeRow(scoreSectionRow, 5, 4, 'SYSTEM HEALTH', S_BG, S_FG, true, 11);
  tableHdr(scoreSectionRow + 1, 5, ['Metric', 'Count', '', '']);
  var health = [
    ['Processing Errors', procErrors],
    ['Email Errors',      emailErrors],
    ['Score 80+ (High)',  above80],
    ['Score 60+ (Pass)',  above60]
  ];
  for (var h = 0; h < health.length; h++) {
    sh.getRange(scoreSectionRow + 2 + h, 5, 1, 2).setValues([health[h]]).setFontSize(10);
  }
  sh.getRange(scoreSectionRow + 1, 1, 5, 2).setBorder(true, true, true, true, true, true, '#d7dee8', SpreadsheetApp.BorderStyle.SOLID);
  sh.getRange(scoreSectionRow + 1, 5, 5, 2).setBorder(true, true, true, true, true, true, '#d7dee8', SpreadsheetApp.BorderStyle.SOLID);

  // Charts
  sh.getCharts().forEach(function(c){ sh.removeChart(c); });

  if (highSuitable + suitable + notSuitable > 0) {
    var pieChart = sh.newChart()
      .setChartType(Charts.ChartType.PIE)
      .addRange(sh.getRange(10, 1, catData.length, 2))
      .setNumHeaders(0)
      .setPosition(4, 10, 0, 0)
      .setOption('title', 'Candidate Suitability')
      .setOption('pieHole', 0.58)
      .setOption('pieSliceText', 'value')
      .setOption('legend', {position: 'right'})
      .setOption('width', 500).setOption('height', 260)
      .setOption('colors', ['#b7e1cd','#fff2cc','#f4c7c3'])
      .build();
    sh.insertChart(pieChart);
  }

  if (total > 0) {
    var barChart = sh.newChart()
      .setChartType(Charts.ChartType.BAR)
      .addRange(sh.getRange(10, 5, decData.length, 2))
      .setNumHeaders(0)
      .setPosition(17, 10, 0, 0)
      .setOption('title', 'HR Decision Breakdown')
      .setOption('legend', 'none')
      .setOption('hAxis', {title: 'Applications', minValue: 0, format: '0'})
      .setOption('width', 500).setOption('height', 260)
      .setOption('colors', ['#19324d'])
      .build();
    sh.insertChart(barChart);
  }

  if (scoreCount > 0) {
    var colChart = sh.newChart()
      .setChartType(Charts.ChartType.COLUMN)
      .addRange(sh.getRange(scoreSectionRow + 2, 1, 4, 2))
      .setNumHeaders(0)
      .setPosition(30, 10, 0, 0)
      .setOption('title', 'Score Distribution')
      .setOption('legend', 'none')
      .setOption('vAxis', {title: 'Applications', minValue: 0, format: '0'})
      .setOption('width', 500).setOption('height', 260)
      .setOption('colors', ['#4a90d9'])
      .build();
    sh.insertChart(colChart);
  }

  if (positions.length > 0) {
    var positionChart = sh.newChart()
      .setChartType(Charts.ChartType.BAR)
      .addRange(sh.getRange(17, 1, positions.length, 2))
      .setNumHeaders(0)
      .setPosition(scoreSectionRow + 9, 1, 0, 0)
      .setOption('title', 'Applications by Position')
      .setOption('legend', 'none')
      .setOption('hAxis', {title: 'Applications', minValue: 0, format: '0'})
      .setOption('width', 650).setOption('height', 260)
      .setOption('colors', ['#4a90d9'])
      .build();
    sh.insertChart(positionChart);
  }

  sh.setColumnWidth(1, 155);
  for (var col = 2; col <= 8; col++) sh.setColumnWidth(col, 100);
  sh.setColumnWidth(9, 38); // gutter between the tables and charts
  for (var col = 10; col <= 15; col++) sh.setColumnWidth(col, 90);
  sh.setTabColor('#19324d');
  SpreadsheetApp.flush();
  // Toasts are available from spreadsheet UI triggers, but not editor runs.
  try { ss.toast('Analytics dashboard updated.', 'CV Screening', 4); } catch (e) {}
}
