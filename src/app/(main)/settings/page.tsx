'use client';

import { useState } from 'react';
import { Dialog } from '@ark-ui/react/dialog';
import { Portal } from '@ark-ui/react/portal';
import { Switch } from '@ark-ui/react/switch';
import { CaretRightIcon } from '@phosphor-icons/react/ssr';
import { useRouter } from 'next/navigation';

import { ScreenHeader } from '@/components/ui/screen-header';
import { SectionDivider } from '@/components/ui/section-divider';
import { useAuth } from '@/context/auth-context';

export default function SettingsPage() {
  const router = useRouter();
  const { signOut } = useAuth();

  const [expirationAlert, setExpirationAlert] = useState(true);
  const [alert7Days, setAlert7Days] = useState(true);
  const [alert3Days, setAlert3Days] = useState(true);
  const [alertPreviousDay, setAlertPreviousDay] = useState(true);
  const [followNotification, setFollowNotification] = useState(true);
  const [recommendNotification, setRecommendNotification] = useState(true);

  return (
    <div className="max-w-4xl mx-auto">
      <ScreenHeader title="設定" showBack />

      <div className="pb-10">
        {/* アカウント */}
        <SectionDivider label="アカウント" />
        <SettingRow
          label="プロフィール編集"
          onPress={() => router.push('/profile/edit')}
        />
        <SettingRow label="メールアドレス変更" />
        <SettingRow label="パスワード変更" />

        {/* プライバシー */}
        <SectionDivider label="プライバシー" />
        <SettingRow label="見たいリスト公開" />
        <SettingRow label="見たリスト公開" />
        <SettingRow label="アクティビティ公開" />

        {/* 通知 */}
        <SectionDivider label="通知" />
        <SettingToggle
          label="配信終了アラート"
          checked={expirationAlert}
          onCheckedChange={setExpirationAlert}
        />
        {expirationAlert && (
          <>
            <SettingToggle
              label="7日前"
              checked={alert7Days}
              onCheckedChange={setAlert7Days}
              indent
            />
            <SettingToggle
              label="3日前"
              checked={alert3Days}
              onCheckedChange={setAlert3Days}
              indent
            />
            <SettingToggle
              label="前日"
              checked={alertPreviousDay}
              onCheckedChange={setAlertPreviousDay}
              indent
            />
          </>
        )}
        <SettingToggle
          label="フォロー通知"
          checked={followNotification}
          onCheckedChange={setFollowNotification}
        />
        <SettingToggle
          label="おすすめ通知"
          checked={recommendNotification}
          onCheckedChange={setRecommendNotification}
        />

        {/* その他 */}
        <SectionDivider label="その他" />

        <Dialog.Root role="alertdialog">
          <Dialog.Trigger
            data-testid="logout-button"
            className="w-full text-left px-4 py-3 text-sm text-text-primary hover:bg-surface-light transition-colors lg:px-0"
          >
            ログアウト
          </Dialog.Trigger>
          <Portal>
            <Dialog.Backdrop className="fixed inset-0 z-[60] bg-[rgba(10,8,6,0.6)]" />
            <Dialog.Positioner className="fixed inset-0 z-[61] flex items-center justify-center p-6">
              <Dialog.Content className="theme-paper w-full max-w-sm rounded-md bg-paper p-6 text-ink shadow-[0_18px_40px_rgba(0,0,0,0.5)]">
                <Dialog.Title className="font-serif font-extrabold text-xl text-center">
                  ログアウト
                </Dialog.Title>
                <Dialog.Description className="text-sm text-ink-muted mt-2 text-center">
                  ログアウトしますか？
                </Dialog.Description>
                <div className="flex gap-3 mt-5">
                  <Dialog.CloseTrigger className="flex-1 py-2.5 rounded-sm border border-paper-line text-sm font-semibold text-ink-muted hover:bg-paper-light transition-colors">
                    キャンセル
                  </Dialog.CloseTrigger>
                  <button
                    type="button"
                    onClick={() => signOut()}
                    className="flex-1 py-2.5 rounded-sm bg-accent text-sm font-semibold text-on-accent hover:bg-accent-hover transition-colors"
                  >
                    ログアウト
                  </button>
                </div>
              </Dialog.Content>
            </Dialog.Positioner>
          </Portal>
        </Dialog.Root>

        <button
          type="button"
          className="w-full text-left px-4 py-3 text-sm text-error hover:bg-surface-light transition-colors lg:px-0"
        >
          アカウント削除
        </button>
      </div>
    </div>
  );
}

function SettingRow({
  label,
  onPress,
}: {
  label: string;
  onPress?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onPress}
      className="flex items-center justify-between w-full px-4 py-3 hover:bg-surface-light transition-colors lg:px-0"
    >
      <span className="text-sm text-text-primary">{label}</span>
      <CaretRightIcon size={20} className="text-text-secondary" />
    </button>
  );
}

function SettingToggle({
  label,
  checked,
  onCheckedChange,
  indent,
}: {
  label: string;
  checked: boolean;
  onCheckedChange: (val: boolean) => void;
  indent?: boolean;
}) {
  return (
    <div
      className={`flex items-center justify-between py-3 ${
        indent ? 'pl-8 pr-4 lg:pl-8 lg:pr-0' : 'px-4 lg:px-0'
      }`}
    >
      <span className="text-sm text-text-primary">{label}</span>
      <Switch.Root
        checked={checked}
        onCheckedChange={(details) => onCheckedChange(details.checked)}
        className="inline-flex"
      >
        <Switch.Control className="relative inline-flex w-[42px] h-[24px] items-center rounded-full bg-border transition-colors data-[state=checked]:bg-accent">
          <Switch.Thumb className="block w-[20px] h-[20px] rounded-full bg-paper shadow transition-transform translate-x-0.5 data-[state=checked]:translate-x-[20px]" />
        </Switch.Control>
        <Switch.Label className="sr-only">{label}</Switch.Label>
        <Switch.HiddenInput />
      </Switch.Root>
    </div>
  );
}
