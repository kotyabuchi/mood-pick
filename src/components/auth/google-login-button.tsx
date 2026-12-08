'use client';

import { useOptimistic, useState, useTransition } from 'react';

import { AuthButton } from '@/components/ui/auth-button';
import { useAuth } from '@/context/auth-context';

export function GoogleLoginButton() {
  const { signInWithGoogle } = useAuth();
  const [error, setError] = useState('');
  const [isPending, startTransition] = useTransition();
  const [optimisticError, setOptimisticError] = useOptimistic(error);

  const handleLogin = () => {
    startTransition(async () => {
      setOptimisticError('');
      // 成功時は Google の画面へ遷移するので、ここに戻るのは失敗時だけ
      const { error: authError } = await signInWithGoogle();
      if (authError) setError('ログインを開始できませんでした');
    });
  };

  return (
    <>
      {optimisticError && (
        <p className="text-error text-xs text-center mb-4">{optimisticError}</p>
      )}
      <AuthButton
        title="Google でログイン"
        onClick={handleLogin}
        loading={isPending}
      />
    </>
  );
}
