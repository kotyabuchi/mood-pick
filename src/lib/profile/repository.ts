import { and, eq, ne } from 'drizzle-orm';

import { profiles } from '@/db/schema';
import { ValidationError } from '@/lib/server/errors';

import type { AppDb } from '@/db/client';

type ProfileRow = typeof profiles.$inferSelect;

interface ProfileChanges {
  name?: string;
  handle?: string | null;
  avatar_url?: string | null;
}

// 旧 profiles_handle_format_check 制約と同じ形式
const HANDLE_PATTERN = /^[a-z0-9_]{3,20}$/;

function normalizeHandle(handle: string): string {
  return handle.toLowerCase().trim();
}

/**
 * プロフィールのリポジトリ。
 * 旧 RLS: 参照はログインユーザー全員、作成・更新は本人のみ。
 */
export function createProfileRepository(db: AppDb, viewerId: string) {
  async function get(userId: string): Promise<ProfileRow | null> {
    const [row] = await db
      .select()
      .from(profiles)
      .where(eq(profiles.id, userId))
      .limit(1);
    return row ?? null;
  }

  /** サインアップ時に本人のプロフィールを作る (旧 handle_new_user トリガー相当) */
  async function createOwn(name: string): Promise<void> {
    await db
      .insert(profiles)
      .values({ id: viewerId, name })
      .onConflictDoNothing();
  }

  async function updateOwn(changes: ProfileChanges): Promise<ProfileRow> {
    const normalized: ProfileChanges = { ...changes };
    if (typeof changes.handle === 'string') {
      const handle = normalizeHandle(changes.handle);
      if (!HANDLE_PATTERN.test(handle)) {
        throw new ValidationError('handle の形式が正しくありません');
      }
      normalized.handle = handle;
    }

    const [row] = await db
      .update(profiles)
      .set(normalized)
      .where(eq(profiles.id, viewerId))
      .returning();
    if (!row) throw new Error('Profile not found');
    return row;
  }

  async function isHandleAvailable(handle: string): Promise<boolean> {
    const [row] = await db
      .select({ id: profiles.id })
      .from(profiles)
      .where(
        and(
          eq(profiles.handle, normalizeHandle(handle)),
          ne(profiles.id, viewerId),
        ),
      )
      .limit(1);
    return row === undefined;
  }

  return { get, createOwn, updateOwn, isHandleAvailable };
}

export type { ProfileChanges, ProfileRow };
