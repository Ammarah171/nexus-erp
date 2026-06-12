require('dotenv').config();
const fs   = require('fs');
const path = require('path');
const { pool } = require('../src/config/db');

/**
 * Runs all *.sql files in /migrations in filename order.
 * Tracks which files have already run in a "schema_migrations" table.
 */
async function runMigrations() {
  const client = await pool.connect();
  try {
    // Ensure tracking table exists
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        filename   TEXT PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    const applied = (
      await client.query('SELECT filename FROM schema_migrations')
    ).rows.map(r => r.filename);

    const dir   = __dirname;
    const files = fs.readdirSync(dir)
      .filter(f => f.endsWith('.sql'))
      .sort();

    for (const file of files) {
      if (applied.includes(file)) {
        console.log(`  ⏭  Already applied: ${file}`);
        continue;
      }
      console.log(`  ▶  Applying: ${file}`);
      const sql = fs.readFileSync(path.join(dir, file), 'utf8');
      await client.query('BEGIN');
      await client.query(sql);
      await client.query(
        'INSERT INTO schema_migrations(filename) VALUES($1)', [file]
      );
      await client.query('COMMIT');
      console.log(`  ✅ Done: ${file}`);
    }

    console.log('\n✅  All migrations applied.');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Migration failed:', err.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

runMigrations();