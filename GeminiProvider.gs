function callGemini(cvText, position, job) {
  const props = PropertiesService.getScriptProperties();
  const key = props.getProperty('GEMINI_API_KEY');
  const model = props.getProperty('GEMINI_MODEL') || 'gemini-3.8-flash';
  if (!key) throw new Error('GEMINI_API_KEY is not configured');
  const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent';
  const response = UrlFetchApp.fetch(url, {
    method: 'post', contentType: 'application/json', headers: {'x-goog-api-key': key}, muteHttpExceptions: true,
    payload: JSON.stringify({contents: [{parts: [{text: buildEvaluationPrompt(cvText, position, job)}]}], generationConfig: {responseMimeType: 'application/json', temperature: 0.1}})
  });
  const code = response.getResponseCode();
  const body = response.getContentText();
  if (code < 200 || code >= 300) throw new Error('Gemini HTTP ' + code + ': ' + body.slice(0, 500));
  const json = JSON.parse(body);
  return {text: json.candidates[0].content.parts.map(part => part.text || '').join(''), model: model};
}
