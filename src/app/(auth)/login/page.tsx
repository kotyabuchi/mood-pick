import { GoogleLoginButton } from '@/components/auth/google-login-button';

interface LoginPageProps {
  searchParams: Promise<{ error?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { error } = await searchParams;

  return (
    <>
      <h1 className="text-3xl font-bold text-gold text-center mb-12">
        MoodPick
      </h1>

      {error && (
        <p className="text-error text-xs text-center mb-4">
          ログインできませんでした。許可されたアカウントでログインしてください。
        </p>
      )}

      <GoogleLoginButton />
    </>
  );
}
