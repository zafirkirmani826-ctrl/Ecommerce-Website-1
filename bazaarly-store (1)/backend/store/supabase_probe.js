// Startup probe: prints HAS_DATA when the Supabase project is readable AND seeded
// (users table has rows - happens after schema.sql is run, which also disables RLS).
// Prints EMPTY / ERROR / NO_KEYS otherwise, so the Express server can fall back to
// the local demo store instead of showing an empty site.
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const { createClient } = require('@supabase/supabase-js');

const url = String(process.env.SUPABASE_URL || '').replace(/\/rest\/v1\/?$/, '').replace(/\/+$/, '');
const key = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_PUBLISHABLE_KEY;

if (!url || !key) { console.log('NO_KEYS'); process.exit(0); }

const sb = createClient(url, key, { auth: { persistSession: false } });

Promise.race([
  sb.from('users').select('id', { count: 'exact', head: true }),
  new Promise(res => setTimeout(() => res({ error: { message: 'timeout' } }), 15000)),
]).then(({ data, error, count }) => {
  if (error) console.log('ERROR');
  else if (typeof count === 'number') console.log(count > 0 ? 'HAS_DATA' : 'EMPTY');
  else console.log(Array.isArray(data) && data.length ? 'HAS_DATA' : 'EMPTY');
  process.exit(0);
}).catch(() => { console.log('ERROR'); process.exit(0); });
