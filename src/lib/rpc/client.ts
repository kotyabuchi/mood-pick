import type { RpcHandlers, RpcMethod } from '@/lib/server/rpc';

/** サーバー側ハンドラーの型から導出した RPC 呼び出し関数の型 */
type RpcCall = <M extends RpcMethod>(
  method: M,
  ...args: Parameters<RpcHandlers[M]>
) => Promise<Awaited<ReturnType<RpcHandlers[M]>>>;

class RpcError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'RpcError';
  }
}

async function rpc<M extends RpcMethod>(
  method: M,
  ...args: Parameters<RpcHandlers[M]>
): Promise<Awaited<ReturnType<RpcHandlers[M]>>> {
  const res = await fetch('/api/rpc', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ method, args }),
  });
  const json: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const message =
      typeof json === 'object' && json !== null && 'error' in json
        ? String(json.error)
        : `RPC ${method} failed`;
    throw new RpcError(message, res.status);
  }
  // サーバーは { data } の形で返す。型はサーバー側ハンドラーの戻り値に一致する
  return (json as { data: Awaited<ReturnType<RpcHandlers[M]>> }).data;
}

export { RpcError, rpc };
export type { RpcCall };
