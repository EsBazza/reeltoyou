// Reviews hidden letters. Works on the database in .env.local unless DATABASE_URL_UNPOOLED is set.
// npm run letters                      lists hidden letters and why they were hidden
// npm run letters -- restore <slug>    shows one again and clears its reports
// npm run letters -- delete <slug>     deletes one for good
import pg from 'pg';

const [action = 'list', slug] = process.argv.slice(2);
const connectionString = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!connectionString || !['list', 'restore', 'delete'].includes(action) || (action !== 'list' && !slug)) {
  console.error('Usage: npm run letters [-- restore <slug> | -- delete <slug>]');
  process.exit(1);
}

const client = new pg.Client({ connectionString });
await client.connect();
console.log(`Database: ${client.host}/${client.database}`);

try {
  if (action === 'list') {
    const { rows } = await client.query(
      `select e.slug, e.recipient_name, e.quote_text, e.dedication,
              count(*) filter (where r.kind = 'about_me') as about_me, count(*) filter (where r.kind = 'abuse') as abuse
       from entries e left join reports r on r.entry_id = e.id
       where e.is_hidden group by e.id order by max(r.created_at) desc nulls last`
    );
    for (const row of rows) {
      console.log(`\n${row.slug}  For ${row.recipient_name}  (about me: ${row.about_me}, abuse: ${row.abuse})`);
      console.log(`  "${row.quote_text}"${row.dedication ? `\n  Note: ${row.dedication}` : ''}`);
    }
    console.log(`\n${rows.length} hidden`);
  } else {
    const { rowCount } = await client.query(
      action === 'delete'
        ? 'delete from entries where slug = $1'
        : `with cleared as (delete from reports where entry_id = (select id from entries where slug = $1))
           update entries set is_hidden = false, report_count = 0 where slug = $1`,
      [slug]
    );
    console.log(rowCount ? `Done: ${action} ${slug}` : `No letter with the code ${slug}`);
  }
} finally {
  await client.end();
}
