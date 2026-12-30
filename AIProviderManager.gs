function evaluateCv(cvText, position, job) {
  const props = PropertiesService.getScriptProperties();
  const primary = (props.getProperty('AI_PRIMARY_PROVIDER') || 'gemini').toLowerCase();
  const order = primary === 'openrouter' ? ['openrouter', 'gemini'] : ['gemini', 'openrouter'];
  if (!boolProp('AI_FALLBACK_ENABLED')) order.splice(1);
  let last = '';
  for (let providerIndex = 0; providerIndex < order.length; providerIndex++) {
    const provider = order[providerIndex];
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const result = provider === 'gemini' ? callGemini(cvText, position, job) : callOpenRouter(cvText, position, job);
        const parsed = validateAiResponse(result.text);
        if (parsed.ok) return {success: true, provider: provider, model: result.model, data: parsed.data, error: null};
        last = parsed.error;
        logSystem('', 'AI_PROVIDER_FAILURE', 'AIProviderManager.gs', 'WARNING', 'Invalid response: ' + last, provider, '');
        if (attempt === 0) continue; // One controlled retry for malformed model output.
      } catch (err) {
        last = err.message;
        logSystem('', 'AI_PROVIDER_FAILURE', 'AIProviderManager.gs', 'ERROR', last, provider, '');
        if (attempt === 0 && isTransientProviderError(last)) { Utilities.sleep(800); continue; }
      }
      break;
    }
    if (!isTransientProviderError(last) && String(last).indexOf('Invalid AI JSON') !== 0) break;
  }
  return {success: false, provider: '', model: '', data: null, error: last};
}
