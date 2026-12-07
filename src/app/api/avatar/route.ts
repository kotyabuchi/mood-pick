import { avatarExtension, avatarUrl } from '@/lib/server/avatar';
import { getServerContext, getViewerId } from '@/lib/server/context';

/** アバター画像を R2 に保存する。保存先はログインユーザーのフォルダに固定 */
export async function POST(request: Request): Promise<Response> {
  const viewerId = await getViewerId(request.headers);
  if (!viewerId) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get('file');
  if (!(file instanceof File)) {
    return Response.json({ error: 'file is required' }, { status: 400 });
  }
  const ext = avatarExtension(file);
  if (!ext) {
    return Response.json(
      { error: 'JPEG / PNG / WebP / GIF の 2MB 以下の画像を選んでください' },
      { status: 400 },
    );
  }

  const { env } = await getServerContext();
  const key = `${viewerId}/${Date.now()}.${ext}`;
  await env.AVATARS.put(key, await file.arrayBuffer(), {
    httpMetadata: { contentType: file.type },
  });

  // 古いアバターは不要なので消す
  const listed = await env.AVATARS.list({ prefix: `${viewerId}/` });
  const stale = listed.objects.map((o) => o.key).filter((k) => k !== key);
  if (stale.length > 0) await env.AVATARS.delete(stale);

  return Response.json({ url: avatarUrl(key) });
}
