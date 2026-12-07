import { getServerContext, getViewerId } from '@/lib/server/context';
import { handleRpc } from '@/lib/server/rpc';

export async function POST(request: Request): Promise<Response> {
  const { db } = await getServerContext();
  const viewerId = await getViewerId(request.headers);
  const body: unknown = await request.json().catch(() => null);
  return handleRpc(db, viewerId, body);
}
