function boolProp(key){return String(PropertiesService.getScriptProperties().getProperty(key)||'false').toLowerCase()==='true'}
function isTransientProviderError(s){return /HTTP (401|403|429|500|502|503|504)|API_KEY is not configured|timed out|timeout|network|temporar/i.test(String(s||''))}
function safeSheetValue(value){return typeof value==='string'&&/^\s*[=+\-@]/.test(value)?"'"+value:value}
