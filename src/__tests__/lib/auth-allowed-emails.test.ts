import { describe, expect, it } from 'vitest';

import { isAllowedEmail } from '@/lib/auth/allowed-emails';
import { avatarExtension } from '@/lib/server/avatar';

describe('isAllowedEmail', () => {
  it('一覧にあるメールだけ許可する (大文字小文字・空白は無視)', () => {
    const list = ' me@example.com , other@example.com ';
    expect(isAllowedEmail('me@example.com', list)).toBe(true);
    expect(isAllowedEmail('ME@Example.com', list)).toBe(true);
    expect(isAllowedEmail('stranger@example.com', list)).toBe(false);
  });

  it('未設定・空なら誰も許可しない', () => {
    expect(isAllowedEmail('me@example.com', undefined)).toBe(false);
    expect(isAllowedEmail('me@example.com', '')).toBe(false);
    expect(isAllowedEmail('', ',')).toBe(false);
  });
});

describe('avatarExtension', () => {
  const file = (type: string, size: number) =>
    new File([new Uint8Array(size)], 'a', { type });

  it('対応形式で 2MB 以下なら拡張子を返す', () => {
    expect(avatarExtension(file('image/png', 10))).toBe('png');
    expect(avatarExtension(file('image/jpeg', 10))).toBe('jpg');
  });

  it('非対応形式・空・大きすぎるファイルは null', () => {
    expect(avatarExtension(file('image/svg+xml', 10))).toBeNull();
    expect(avatarExtension(file('image/png', 0))).toBeNull();
    expect(avatarExtension(file('image/png', 2 * 1024 * 1024 + 1))).toBeNull();
  });
});
