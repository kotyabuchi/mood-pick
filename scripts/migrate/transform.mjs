// Supabase (Postgres) の行 → D1 (SQLite) への INSERT 文に変換する純粋関数。
// scripts/migrate/from-supabase.mjs から使う。テスト: src/__tests__/lib/migrate-transform.test.ts

/** SQL リテラル */
export function sqlValue(value) {
  if (value === null || value === undefined) return 'NULL';
  if (typeof value === 'boolean') return value ? '1' : '0';
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error(`invalid number: ${value}`);
    return String(value);
  }
  return `'${String(value).replaceAll("'", "''")}'`;
}

/** Postgres の timestamptz 文字列 (+00:00 など) を D1 と同じ ISO 8601 (Z) に揃える */
export function toIso(value) {
  if (value === null || value === undefined) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime()))
    throw new Error(`invalid timestamp: ${value}`);
  return date.toISOString();
}

function insert(table, row) {
  const columns = Object.keys(row);
  const values = columns.map((c) => sqlValue(row[c]));
  return `INSERT OR IGNORE INTO ${table} (${columns.join(', ')}) VALUES (${values.join(', ')});`;
}

const WATCHLIST_COLUMNS = [
  'id',
  'tmdb_id',
  'title',
  'type',
  'poster_url',
  'year',
  'genre',
  'runtime',
  'synopsis',
  'attention_level',
  'status',
  'memo',
  'rating',
  'review',
];

/** 見たいリスト。user_id を新しい ID に付け替える。同じ作品が既にあればスキップ */
export function watchlistItemSql(row, newUserId) {
  const out = { user_id: newUserId };
  for (const c of WATCHLIST_COLUMNS) out[c] = row[c] ?? null;
  out.poster_url = row.poster_url ?? '';
  out.genre = row.genre ?? '';
  out.synopsis = row.synopsis ?? '';
  out.year = row.year ?? 0;
  out.runtime = row.runtime ?? 0;
  out.mood_tags = JSON.stringify(
    Array.isArray(row.mood_tags) ? row.mood_tags : [],
  );
  out.watched_at = toIso(row.watched_at);
  out.dropped_at = toIso(row.dropped_at);
  out.created_at = toIso(row.created_at);
  out.updated_at = toIso(row.updated_at ?? row.created_at);
  return insert('watchlist_items', out);
}

/** 自分の視聴記録 (フィード)。他人宛てのおすすめは相手が D1 にいないので移さない */
export function activitySql(row, newUserId) {
  if (row.recipient_id) return null;
  return insert('activity_log', {
    id: row.id,
    user_id: newUserId,
    tmdb_id: row.tmdb_id,
    action_type: row.action_type,
    rating: row.rating ?? null,
    review: row.review ?? null,
    message: row.message ?? null,
    recipient_id: null,
    title: row.title,
    poster_url: row.poster_url ?? '',
    content_type: row.content_type,
    genre: row.genre ?? '',
    runtime: row.runtime ?? 0,
    year: row.year ?? 0,
    created_at: toIso(row.created_at),
  });
}

/** 移行用 SQL 一式 */
export function buildMigrationSql({ watchlist, activity }, newUserId) {
  const lines = [
    ...watchlist.map((row) => watchlistItemSql(row, newUserId)),
    ...activity.map((row) => activitySql(row, newUserId)).filter(Boolean),
  ];
  return `${lines.join('\n')}\n`;
}
