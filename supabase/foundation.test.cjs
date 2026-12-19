const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFile } = require('node:fs/promises');
const { join } = require('node:path');
const { PGlite } = require('@electric-sql/pglite');

test('board membership, moderation, anonymity, and prayer permissions', async () => {
  const db = new PGlite();
  try {
    await db.exec(`
      create role anon;
      create role authenticated;
      create schema auth;
      create table auth.users (id uuid primary key);
      create function auth.uid() returns uuid language sql stable
        as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
      grant usage on schema auth to authenticated;
      insert into auth.users values
        ('00000000-0000-0000-0000-000000000001'),
        ('00000000-0000-0000-0000-000000000002'),
        ('00000000-0000-0000-0000-000000000003'),
        ('00000000-0000-0000-0000-000000000004'),
        ('00000000-0000-0000-0000-000000000005');
    `);
    await db.exec(await readFile(join(__dirname, 'migrations', '20261217000000_prayer_board_foundation.sql'), 'utf8'));
    const user = async (id) => {
      await db.exec('reset role');
      await db.query("select set_config('request.jwt.claim.sub', $1, false)", [id]);
      await db.exec('set role authenticated');
    };
    const id = (n) => `00000000-0000-0000-0000-00000000000${n}`;
    await user(id(1));
    const board = (await db.query("select public.create_prayer_board('Church', 'group') as id")).rows[0].id;
    await db.query("select public.add_prayer_board_member($1, $2, 'member')", [board, id(2)]);
    await db.query("select public.add_prayer_board_member($1, $2, 'member')", [board, id(3)]);
    await db.query("select public.add_prayer_board_member($1, $2, 'moderator')", [board, id(4)]);
    await assert.rejects(db.query("select public.add_prayer_board_member($1, $2, 'member')", [(await db.query("select public.create_prayer_board('Private', 'personal') as id")).rows[0].id, id(2)]), /Not authorized/);
    await user(id(2));
    await assert.rejects(db.query('select * from prayer_private.prayers'), /permission denied/);
    await assert.rejects(db.query("select public.submit_prayer($1, 'Family', 'Prayer for healing', true, false)", [board]), /privacy confirmation/);
    await assert.rejects(db.query("select public.submit_prayer($1, 'Family', $2, true, true)", [board, Array(26).fill('prayer').join(' ')]), /Invalid prayer/);
    const prayer = (await db.query("select public.submit_prayer($1, 'Family', 'Prayer for healing', true, true) as id", [board])).rows[0].id;
    assert.equal((await db.query('select * from public.prayer_board_feed($1)', [board])).rows[0].status, 'pending');
    await assert.rejects(db.query('select public.review_prayer($1, true)', [prayer]), /Not authorized/);
    await user(id(3));
    assert.equal((await db.query('select * from public.prayer_board_feed($1)', [board])).rows.length, 0);
    await assert.rejects(db.query('select public.set_prayer_acknowledgement($1, true)', [prayer]), /Not authorized/);
    await user(id(4));
    assert.equal((await db.query('select * from public.prayer_board_feed($1)', [board])).rows[0].author_id, id(2));
    await db.query('select public.review_prayer($1, true)', [prayer]);
    await user(id(3));
    let feed = (await db.query('select * from public.prayer_board_feed($1)', [board])).rows;
    assert.equal(feed[0].author_id, null);
    assert.equal(feed[0].status, 'approved');
    await db.query('select public.set_prayer_acknowledgement($1, true)', [prayer]);
    await db.query('select public.set_prayer_acknowledgement($1, true)', [prayer]);
    feed = (await db.query('select * from public.prayer_board_feed($1)', [board])).rows;
    assert.equal(Number(feed[0].prayed_count), 1);
    assert.equal(feed[0].i_prayed, true);
    await assert.rejects(db.query('select public.mark_prayer_answered($1)', [prayer]), /Not authorized/);
    await user(id(2));
    await db.query('select public.mark_prayer_answered($1)', [prayer]);
    assert.equal((await db.query('select * from public.prayer_board_feed($1)', [board])).rows[0].status, 'answered');
    await user(id(5));
    assert.equal((await db.query('select * from public.prayer_board_feed($1)', [board])).rows.length, 0);
    await assert.rejects(db.query("select public.submit_prayer($1, 'Family', 'Prayer for healing', true, true)", [board]), /Not authorized/);
    assert.equal((await db.query('select * from public.list_prayer_boards()')).rows.length, 0);
    await db.exec('reset role; set role anon');
    await assert.rejects(db.query('select * from public.prayer_board_feed($1)', [board]), /permission denied/);
  } finally {
    await db.close();
  }
});
