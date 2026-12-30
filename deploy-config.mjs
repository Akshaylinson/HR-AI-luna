import fs from 'node:fs';
import {google} from 'googleapis';

const env = Object.fromEntries(fs.readFileSync('.env', 'utf8')
  .split(/\r?\n/)
  .filter(line => line.trim() && !line.trim().startsWith('#'))
  .map(line => {
    const index = line.indexOf('=');
    if (index < 1) throw new Error('Invalid .env line (expected KEY=value).');
    return [line.slice(0, index).trim(), line.slice(index + 1).trim()];
  }));
const {scriptId} = JSON.parse(fs.readFileSync('.clasp.json', 'utf8'));
const deploymentId = process.env.APP_SCRIPT_DEPLOYMENT_ID;
if (!scriptId || !deploymentId) throw new Error('Set scriptId in .clasp.json and APP_SCRIPT_DEPLOYMENT_ID in your environment.');
const keys = ['GEMINI_API_KEY', 'OPENROUTER_API_KEY', 'GEMINI_MODEL', 'OPENROUTER_MODEL', 'AI_PRIMARY_PROVIDER', 'AI_FALLBACK_ENABLED'];
const values = Object.fromEntries(keys.filter(key => env[key] !== undefined).map(key => [key, env[key]]));
if (!Object.keys(values).length) throw new Error('No supported configuration keys found in .env.');

// ADC keeps secret values out of the command line. They travel in the HTTPS request body
// and are written directly to Apps Script Script Properties by configureSecretProperties().
const auth = new google.auth.GoogleAuth({scopes: ['https://www.googleapis.com/auth/script.projects']});
const client = await auth.getClient();
const scripts = google.script({version: 'v1', auth: client});
const response = await scripts.scripts.run({
  scriptId: deploymentId,
  requestBody: {function: 'configureSecretProperties', parameters: [values]}
});
if (response.data.error) throw new Error(response.data.error.details?.[0]?.errorMessage || 'Apps Script configuration failed.');
console.log('Selected values were saved to Apps Script Script Properties.');
