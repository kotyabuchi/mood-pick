import type { RpcCall } from '@/lib/rpc/client';
import type { ProfileRow } from '@/types/database';

export function createProfileApi(call: RpcCall) {
  async function updateProfile(
    _userId: string,
    updates: {
      name?: string;
      handle?: string | null;
      avatar_url?: string;
    },
  ): Promise<ProfileRow> {
    return call('profile.updateOwn', updates);
  }

  async function checkHandleAvailable(
    handle: string,
    _currentUserId: string,
  ): Promise<boolean> {
    return call('profile.isHandleAvailable', handle);
  }

  /** R2 にアップロードし、表示用 URL を返す (保存先はサーバー側でログインユーザーに固定) */
  async function uploadAvatar(_userId: string, file: File): Promise<string> {
    const form = new FormData();
    form.append('file', file);
    const res = await fetch('/api/avatar', { method: 'POST', body: form });
    if (!res.ok) throw new Error('アバター画像のアップロードに失敗しました');
    const json: unknown = await res.json();
    if (typeof json !== 'object' || json === null || !('url' in json)) {
      throw new Error('アバター画像のアップロードに失敗しました');
    }
    return String(json.url);
  }

  return {
    updateProfile,
    checkHandleAvailable,
    uploadAvatar,
  };
}
