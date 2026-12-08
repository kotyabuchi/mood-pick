/**
 * ALLOWED_EMAILS (カンマ区切り) に含まれるメールアドレスか。
 * 未設定なら誰もサインアップできない (安全側に倒す)。
 */
function isAllowedEmail(email: string, allowList: string | undefined): boolean {
  if (!allowList) return false;
  const normalized = email.trim().toLowerCase();
  return allowList
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
    .includes(normalized);
}

export { isAllowedEmail };
