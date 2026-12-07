import { sql } from 'drizzle-orm';
import {
  check,
  index,
  integer,
  primaryKey,
  sqliteTable,
  text,
  unique,
} from 'drizzle-orm/sqlite-core';

// ============================================================
// D1 (SQLite) スキーマ
//
// - アプリ側テーブルのプロパティ名は Supabase 時代の Row 型 (snake_case) と同じ形にし、
//   既存の mappers をそのまま使えるようにしている
// - タイムスタンプは ISO 8601 (UTC) 文字列。Supabase REST と同じく string で扱う
// - Better Auth のテーブル (user / session / account / verification) は Better Auth 公式の
//   SQLite スキーマに合わせている
// ============================================================

const nowIso = () => new Date().toISOString();
const newId = () => crypto.randomUUID();
const msNow = sql`(cast(unixepoch('subsecond') * 1000 as integer))`;

// ------------------------------------------------------------
// Better Auth
// ------------------------------------------------------------

const user = sqliteTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: integer('email_verified', { mode: 'boolean' })
    .default(false)
    .notNull(),
  image: text('image'),
  createdAt: integer('created_at', { mode: 'timestamp_ms' })
    .default(msNow)
    .notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
    .default(msNow)
    .$onUpdate(() => new Date())
    .notNull(),
});

const session = sqliteTable(
  'session',
  {
    id: text('id').primaryKey(),
    expiresAt: integer('expires_at', { mode: 'timestamp_ms' }).notNull(),
    token: text('token').notNull().unique(),
    createdAt: integer('created_at', { mode: 'timestamp_ms' })
      .default(msNow)
      .notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
      .$onUpdate(() => new Date())
      .notNull(),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
  },
  (table) => [index('session_user_id_idx').on(table.userId)],
);

const account = sqliteTable(
  'account',
  {
    id: text('id').primaryKey(),
    accountId: text('account_id').notNull(),
    providerId: text('provider_id').notNull(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    accessToken: text('access_token'),
    refreshToken: text('refresh_token'),
    idToken: text('id_token'),
    accessTokenExpiresAt: integer('access_token_expires_at', {
      mode: 'timestamp_ms',
    }),
    refreshTokenExpiresAt: integer('refresh_token_expires_at', {
      mode: 'timestamp_ms',
    }),
    scope: text('scope'),
    password: text('password'),
    createdAt: integer('created_at', { mode: 'timestamp_ms' })
      .default(msNow)
      .notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index('account_user_id_idx').on(table.userId)],
);

const verification = sqliteTable(
  'verification',
  {
    id: text('id').primaryKey(),
    identifier: text('identifier').notNull(),
    value: text('value').notNull(),
    expiresAt: integer('expires_at', { mode: 'timestamp_ms' }).notNull(),
    createdAt: integer('created_at', { mode: 'timestamp_ms' })
      .default(msNow)
      .notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
      .default(msNow)
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index('verification_identifier_idx').on(table.identifier)],
);

// ------------------------------------------------------------
// アプリ
// ------------------------------------------------------------

const profiles = sqliteTable('profiles', {
  id: text('id')
    .primaryKey()
    .references(() => user.id, { onDelete: 'cascade' }),
  name: text('name').notNull().default(''),
  // 形式 (^[a-z0-9_]{3,20}$) は SQLite に正規表現がないためアプリ側で検証する
  handle: text('handle').unique(),
  avatar_url: text('avatar_url'),
  created_at: text('created_at').notNull().$defaultFn(nowIso),
  updated_at: text('updated_at').notNull().$defaultFn(nowIso).$onUpdate(nowIso),
});

const watchlistItems = sqliteTable(
  'watchlist_items',
  {
    id: text('id').primaryKey().$defaultFn(newId),
    user_id: text('user_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    tmdb_id: integer('tmdb_id').notNull(),
    title: text('title').notNull(),
    type: text('type', { enum: ['movie', 'tv', 'anime'] }).notNull(),
    poster_url: text('poster_url').notNull().default(''),
    year: integer('year').notNull().default(0),
    genre: text('genre').notNull().default(''),
    runtime: integer('runtime').notNull().default(0),
    synopsis: text('synopsis').notNull().default(''),
    mood_tags: text('mood_tags', { mode: 'json' })
      .$type<string[]>()
      .notNull()
      .$defaultFn(() => []),
    attention_level: text('attention_level', {
      enum: ['focused', 'casual'],
    })
      .notNull()
      .default('casual'),
    status: text('status', {
      enum: ['want', 'watching', 'watched', 'dropped'],
    })
      .notNull()
      .default('want'),
    memo: text('memo'),
    rating: integer('rating'),
    review: text('review'),
    watched_at: text('watched_at'),
    dropped_at: text('dropped_at'),
    created_at: text('created_at').notNull().$defaultFn(nowIso),
    updated_at: text('updated_at')
      .notNull()
      .$defaultFn(nowIso)
      .$onUpdate(nowIso),
  },
  (table) => [
    unique('watchlist_items_user_tmdb_unique').on(table.user_id, table.tmdb_id),
    index('watchlist_items_user_status_idx').on(table.user_id, table.status),
    index('watchlist_items_tmdb_id_idx').on(table.tmdb_id),
    check(
      'watchlist_items_type_check',
      sql`${table.type} in ('movie', 'tv', 'anime')`,
    ),
    check(
      'watchlist_items_attention_level_check',
      sql`${table.attention_level} in ('focused', 'casual')`,
    ),
    check(
      'watchlist_items_status_check',
      sql`${table.status} in ('want', 'watching', 'watched', 'dropped')`,
    ),
    check(
      'watchlist_items_rating_check',
      sql`${table.rating} is null or (${table.rating} >= 1 and ${table.rating} <= 5)`,
    ),
  ],
);

const follows = sqliteTable(
  'follows',
  {
    follower_id: text('follower_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    following_id: text('following_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    created_at: text('created_at').notNull().$defaultFn(nowIso),
  },
  (table) => [
    primaryKey({ columns: [table.follower_id, table.following_id] }),
    index('follows_following_id_idx').on(table.following_id),
    check('no_self_follow', sql`${table.follower_id} != ${table.following_id}`),
  ],
);

const notifications = sqliteTable(
  'notifications',
  {
    id: text('id').primaryKey().$defaultFn(newId),
    user_id: text('user_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    type: text('type', {
      enum: ['follow', 'expiring', 'recommendation'],
    }).notNull(),
    title: text('title').notNull(),
    target_id: text('target_id').notNull(),
    service_name: text('service_name'),
    is_read: integer('is_read', { mode: 'boolean' }).notNull().default(false),
    created_at: text('created_at').notNull().$defaultFn(nowIso),
  },
  (table) => [
    index('notifications_user_created_idx').on(
      table.user_id,
      sql`${table.created_at} desc`,
      sql`${table.id} desc`,
    ),
    index('notifications_user_unread_idx')
      .on(table.user_id)
      .where(sql`${table.is_read} = 0`),
    check(
      'notifications_type_check',
      sql`${table.type} in ('follow', 'expiring', 'recommendation')`,
    ),
  ],
);

const activityLog = sqliteTable(
  'activity_log',
  {
    id: text('id').primaryKey().$defaultFn(newId),
    user_id: text('user_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    tmdb_id: integer('tmdb_id').notNull(),
    action_type: text('action_type', {
      enum: ['watched', 'watching', 'want', 'recommend'],
    }).notNull(),
    rating: integer('rating'),
    review: text('review'),
    message: text('message'),
    recipient_id: text('recipient_id').references(() => profiles.id, {
      onDelete: 'set null',
    }),
    // 非正規化コンテンツ情報 (watchlist_items / recommendations からコピー)
    title: text('title').notNull(),
    poster_url: text('poster_url').notNull(),
    content_type: text('content_type').notNull(),
    genre: text('genre').notNull().default(''),
    runtime: integer('runtime').notNull().default(0),
    year: integer('year').notNull().default(0),
    created_at: text('created_at').notNull().$defaultFn(nowIso),
  },
  (table) => [
    index('activity_log_feed_idx').on(
      sql`${table.created_at} desc`,
      sql`${table.id} desc`,
    ),
    index('activity_log_user_id_idx').on(table.user_id),
    check(
      'activity_log_action_type_check',
      sql`${table.action_type} in ('watched', 'watching', 'want', 'recommend')`,
    ),
    check(
      'activity_log_rating_check',
      sql`${table.rating} is null or (${table.rating} >= 1 and ${table.rating} <= 5)`,
    ),
  ],
);

const recommendations = sqliteTable(
  'recommendations',
  {
    id: text('id').primaryKey().$defaultFn(newId),
    from_user_id: text('from_user_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    to_user_id: text('to_user_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    tmdb_id: integer('tmdb_id').notNull(),
    content_type: text('content_type', { enum: ['movie', 'tv'] }).notNull(),
    title: text('title').notNull(),
    poster_url: text('poster_url').notNull(),
    year: integer('year').notNull().default(0),
    genre: text('genre').notNull().default(''),
    runtime: integer('runtime').notNull().default(0),
    message: text('message'),
    created_at: text('created_at').notNull().$defaultFn(nowIso),
  },
  (table) => [
    index('recommendations_to_user_idx').on(
      table.to_user_id,
      sql`${table.created_at} desc`,
      sql`${table.id} desc`,
    ),
    index('recommendations_from_user_idx').on(
      table.from_user_id,
      sql`${table.created_at} desc`,
      sql`${table.id} desc`,
    ),
    check(
      'recommendations_content_type_check',
      sql`${table.content_type} in ('movie', 'tv')`,
    ),
    check(
      'no_self_recommend',
      sql`${table.from_user_id} != ${table.to_user_id}`,
    ),
  ],
);

export {
  account,
  activityLog,
  follows,
  notifications,
  profiles,
  recommendations,
  session,
  user,
  verification,
  watchlistItems,
};
