/** 認可されていない操作 (RLS で拒否されていたもの) */
class ForbiddenError extends Error {
  constructor(message = 'Forbidden') {
    super(message);
    this.name = 'ForbiddenError';
  }
}

/** 入力値が不正 */
class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

/** D1 (SQLite) の UNIQUE / PRIMARY KEY 制約違反か */
function isUniqueConstraintError(error: unknown): boolean {
  const message =
    error instanceof Error
      ? `${error.message} ${error.cause instanceof Error ? error.cause.message : ''}`
      : '';
  return /UNIQUE constraint failed|PRIMARY KEY constraint failed/i.test(
    message,
  );
}

/** 通知文などで使う表示名 */
function displayName(
  profile: { name: string; handle: string | null } | undefined,
) {
  if (!profile) return 'ユーザー';
  return profile.name || profile.handle || 'ユーザー';
}

export {
  displayName,
  ForbiddenError,
  isUniqueConstraintError,
  ValidationError,
};
