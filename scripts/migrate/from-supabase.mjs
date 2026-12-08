#!/usr/bin/env node

// Supabase にある本人のデータを D1 / R2 に移す (Phase 4)。ユーザーの PC で 1 回だけ実行する。
//
// 必要なもの:
//   - wrangler にログイン済みであること (npx wrangler whoami)
//   - 新しいアプリに Google で一度ログインし、プロフィール設定まで済ませていること
//   - 環境変数:
//       SUPABASE_URL               例: https://xxxx.supabase.co
//       SUPABASE_SERVICE_ROLE_KEY  Supabase → Project Settings → API Keys の secret / service_role キー
//       MIGRATE_EMAIL              移すアカウントのメールアドレス (Supabase と Google で同じもの)
//
// 実行:  node scripts/migrate/from-supabase.mjs          → 件数を表示して migrate.sql を書き出すだけ (D1 は変更しない)
//        node scripts/migrate/from-supabase.mjs --apply  → D1 に書き込み、アバターも R2 に移す
//
// 何度実行しても重複しない (INSERT OR IGNORE / 同じ作品は既存を優先)。

import { buildMigrationSql, sqlValue } from './transform.mjs';

import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';

const DB = 'mood-pick';
const BUCKET = 'mood-pick-avatars';
const apply = process.argv.includes('--apply');

const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, MIGRATE_EMAIL } = process.env;
if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !MIGRATE_EMAIL) {
  console.error(
    'SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY / MIGRATE_EMAIL を設定してください',
  );
  process.exit(1);
}
const email = MIGRATE_EMAIL.trim().toLowerCase();
const headers = {
  apikey: SUPABASE_SERVICE_ROLE_KEY,
  Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
};

async function supabase(pathname) {
  const res = await fetch(`${SUPABASE_URL}${pathname}`, { headers });
  if (!res.ok)
    throw new Error(`Supabase ${pathname}: ${res.status} ${await res.text()}`);
  return res.json();
}

// Windows でも引数 (SQL) が壊れないよう、シェルを通さず node で wrangler を直接実行する
const require = createRequire(import.meta.url);
const wranglerBin = path.join(
  path.dirname(require.resolve('wrangler/package.json')),
  'bin',
  'wrangler.js',
);
function wrangler(args) {
  return execFileSync(process.execPath, [wranglerBin, ...args], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
  });
}

function d1Query(sql) {
  const out = wrangler([
    'd1',
    'execute',
    DB,
    '--remote',
    '--json',
    '--command',
    sql,
  ]);
  return JSON.parse(out)[0]?.results ?? [];
}

// 1. 旧ユーザー (Supabase Auth) を探す
let oldUser = null;
for (let page = 1; !oldUser; page++) {
  const { users } = await supabase(
    `/auth/v1/admin/users?page=${page}&per_page=100`,
  );
  if (!users?.length) break;
  oldUser = users.find((u) => u.email?.toLowerCase() === email) ?? null;
}
if (!oldUser)
  throw new Error('Supabase にそのメールアドレスのユーザーが見つかりません');

// 2. 新ユーザー (D1 / Better Auth) を探す
const [newUser] = d1Query(
  `SELECT id FROM user WHERE lower(email) = ${sqlValue(email)}`,
);
if (!newUser) {
  throw new Error(
    'D1 にユーザーがいません。先に新しいアプリへ Google でログインしてください',
  );
}

// 3. Supabase のデータを取得
const uid = encodeURIComponent(oldUser.id);
const watchlist = await supabase(
  `/rest/v1/watchlist_items?user_id=eq.${uid}&select=*`,
);
const activity = await supabase(
  `/rest/v1/activity_log?user_id=eq.${uid}&select=*`,
);
const [oldProfile] = await supabase(`/rest/v1/profiles?id=eq.${uid}&select=*`);

const sql = buildMigrationSql({ watchlist, activity }, newUser.id);
const dir = mkdtempSync(path.join(tmpdir(), 'mood-pick-migrate-'));
const sqlFile = path.join(dir, 'migrate.sql');
writeFileSync(sqlFile, sql);

console.log(`見たいリスト: ${watchlist.length} 件`);
console.log(`フィード: ${activity.filter((a) => !a.recipient_id).length} 件`);
console.log(`アバター: ${oldProfile?.avatar_url ? 'あり' : 'なし'}`);
console.log(`SQL: ${sqlFile}`);

if (!apply) {
  console.log(
    '\n確認のみで終了しました。書き込むには --apply を付けて実行してください。',
  );
  process.exit(0);
}

// 4. D1 に書き込む
wrangler(['d1', 'execute', DB, '--remote', '--file', sqlFile, '--yes']);
console.log('D1 への書き込みが完了しました');

// 5. アバター: 新しいプロフィールにまだ画像が無いときだけ移す
const [current] = d1Query(
  `SELECT avatar_url FROM profiles WHERE id = ${sqlValue(newUser.id)}`,
);
if (oldProfile?.avatar_url && !current?.avatar_url) {
  const res = await fetch(oldProfile.avatar_url);
  if (!res.ok) throw new Error(`アバターを取得できません: ${res.status}`);
  const type = res.headers.get('content-type') ?? 'image/jpeg';
  const ext =
    { 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' }[type] ??
    'jpg';
  const file = path.join(dir, `avatar.${ext}`);
  writeFileSync(file, Buffer.from(await res.arrayBuffer()));

  const key = `${newUser.id}/${Date.now()}.${ext}`;
  wrangler([
    'r2',
    'object',
    'put',
    `${BUCKET}/${key}`,
    '--file',
    file,
    '--content-type',
    type,
    '--remote',
  ]);
  d1Query(
    `UPDATE profiles SET avatar_url = ${sqlValue(`/api/avatar/${key}`)} WHERE id = ${sqlValue(newUser.id)}`,
  );
  console.log('アバターを R2 に移しました');
}

console.log('\n完了しました。アプリを再読み込みして確認してください。');
