/* Dump all BAGGI tables from DATABASE_URL to a local JSON file.
   Usage (from the repo root):
     DATABASE_URL='postgres://...' node server/tools/backup-db.js ./backup.json
   Render's external database URL can be revealed in the Render dashboard.
   The output contains customer personal data and auth token hashes: keep it
   outside Git, restrict file permissions, and delete old copies securely. */
const fs = require('fs');
const path = require('path');
const { Client } = require('pg');

const output = process.argv[2];
if (!output || !process.env.DATABASE_URL) {
  console.error('Usage: DATABASE_URL=... node server/tools/backup-db.js <output.json>');
  process.exit(1);
}

const tables = ['orders', 'users', 'fulfillment_claims', 'sessions', 'account_tokens'];

(async () => {
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: true }
  });
  await client.connect();
  const dump = {
    createdAt: new Date().toISOString(),
    source: 'BAGGI Postgres database',
    note: 'Sensitive: customer personal data and auth token hashes. Do not commit.',
    tables: {}
  };
  for (const table of tables) {
    const result = await client.query('SELECT * FROM ' + table);
    dump.tables[table] = result.rows;
    console.log(table + '=' + result.rows.length);
  }
  await client.end();
  const target = path.resolve(output);
  fs.writeFileSync(target, JSON.stringify(dump, null, 2), { mode: 0o600 });
  console.log('BACKUP_WRITTEN=' + target);
})().catch(err => {
  console.error('BACKUP_FAIL=' + err.message.split('\n')[0]);
  process.exit(1);
});
