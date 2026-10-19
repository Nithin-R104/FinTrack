const postgres = require('postgres');

async function check() {
  const sql = postgres('postgres://postgres:postgres@localhost:5432/template1?sslmode=disable&prepare=false');
  try {
    const views = await sql.unsafe("SELECT table_name FROM information_schema.views WHERE table_schema = 'public';");
    console.log('Views count:', views.length, views.map(v => v.table_name));

    const procs = await sql.unsafe("SELECT routine_name, routine_type FROM information_schema.routines WHERE routine_schema = 'public';");
    console.log('Procedures/Functions count:', procs.length, procs.map(p => `${p.routine_name} (${p.routine_type})`));

    const triggers = await sql.unsafe("SELECT trigger_name, event_manipulation, event_object_table FROM information_schema.triggers WHERE trigger_schema = 'public';");
    console.log('Triggers count:', triggers.length, triggers.map(t => `${t.trigger_name} on ${t.event_object_table}`));

    const indexes = await sql.unsafe("SELECT indexname, tablename FROM pg_indexes WHERE schemaname = 'public';");
    console.log('Indexes count:', indexes.length, indexes.map(i => `${i.indexname} on ${i.tablename}`));
  } catch (err) {
    console.error('Error checking DB objects:', err.message);
  } finally {
    await sql.end();
  }
}

check();
