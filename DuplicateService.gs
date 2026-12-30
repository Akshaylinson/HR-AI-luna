function normalizeEmail(email){return String(email||'').trim().toLowerCase()}
function normalizePosition(position){return String(position||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()}
function findDuplicate(email,position){if(!email||!position)return false;const sh=applicationSheet(),rows=sh.getDataRange().getValues(),em=normalizeEmail(email),pos=normalizePosition(position);for(let i=1;i<rows.length;i++)if(normalizeEmail(rows[i][COL.EMAIL-1])===em&&normalizePosition(rows[i][COL.POSITION-1])===pos)return true;return false}
function resolveDriveFileId(ref){const s=String(ref||'').trim();if(!s)return '';const ids=s.match(/[a-zA-Z0-9_-]{20,}/g);return ids?ids[0]:''}
