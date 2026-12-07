const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

const EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

/** アップロードされたファイルを検証し、保存用の拡張子を返す。不正なら null */
function avatarExtension(file: File): string | null {
  if (file.size === 0 || file.size > MAX_AVATAR_BYTES) return null;
  return EXTENSIONS[file.type] ?? null;
}

/** R2 のキー → 配信 URL。キーは `{userId}/{timestamp}.{ext}` */
function avatarUrl(key: string): string {
  return `/api/avatar/${key}`;
}

export { avatarExtension, avatarUrl, MAX_AVATAR_BYTES };
