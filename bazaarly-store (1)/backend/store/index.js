// Picks the data store: Supabase when env keys exist AND the project is seeded,
// otherwise local demo JSON store.
// - Supabase URL accepts both forms:
//     https://xxxx.supabase.co              (project URL)
//     https://xxxx.supabase.co/rest/v1/     (REST endpoint - /rest/v1 stripped)
// - Key accepts SUPABASE_SERVICE_KEY, SUPABASE_ANON_KEY or SUPABASE_PUBLISHABLE_KEY.
// - If Supabase tables are empty (schema.sql not run yet / RLS still enabled),
//   the local demo data is used so the store never looks broken. Run schema.sql,
//   restart the server, and it automatically switches to LIVE Supabase mode.
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const hasKeys = !!(process.env.SUPABASE_URL &&
  (process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_PUBLISHABLE_KEY));

let useSupabase = false;
let probeResult = 'NO_KEYS';
if (hasKeys) {
  try {
    probeResult = require('child_process').execFileSync(
      process.execPath,
      [require('path').join(__dirname, 'supabase_probe.js')],
      { encoding: 'utf8', timeout: 25000 }
    ).trim();
  } catch (e) {
    probeResult = 'ERROR';
  }
  useSupabase = probeResult === 'HAS_DATA';
}

let store;
if (useSupabase) {
  process.env.SUPABASE_URL = String(process.env.SUPABASE_URL).replace(/\/rest\/v1\/?$/, '').replace(/\/+$/, '');
  const { makeStore } = require('./supabase');
  store = makeStore();
  console.log('[store] Using SUPABASE (' + process.env.SUPABASE_URL + ')');
} else {
  store = require('./local');
  store.load();
  if (hasKeys) {
    console.log('[store] Supabase probe: ' + probeResult + ' - tables empty/unreachable, using LOCAL demo data.');
    console.log('[store] Run supabase/schema.sql in the SQL Editor, then restart the server to go LIVE.');
  } else {
    console.log('[store] Using LOCAL demo store (no Supabase keys in .env)');
  }
}

module.exports = store;
