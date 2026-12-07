import { LightningIcon } from '@phosphor-icons/react/ssr';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { MoodChip } from '@/components/ui/mood-chip';

const defaultMood = { id: 'excited', icon: LightningIcon, label: 'アツい' };

describe('MoodChip', () => {
  it('labelが表示される', () => {
    render(<MoodChip mood={defaultMood} selected={false} onPress={vi.fn()} />);
    expect(screen.getByText('アツい')).toBeInTheDocument();
  });

  it('紙のトーンでもlabelと選択状態が表示される', () => {
    render(
      <MoodChip mood={defaultMood} selected tone="paper" onPress={vi.fn()} />,
    );
    expect(screen.getByRole('button', { name: 'アツい' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('selectedがfalseの場合、非選択スタイルで表示される', () => {
    render(<MoodChip mood={defaultMood} selected={false} onPress={vi.fn()} />);
    const button = screen.getByRole('button');
    expect(button).toBeInTheDocument();
    expect(button).toHaveAttribute('aria-pressed', 'false');
  });

  it('selectedがtrueの場合、選択スタイルで表示される', () => {
    render(<MoodChip mood={defaultMood} selected={true} onPress={vi.fn()} />);
    const button = screen.getByRole('button');
    expect(button).toHaveAttribute('aria-pressed', 'true');
  });

  it('クリック時にonPressが呼ばれる', () => {
    const onPress = vi.fn();
    render(<MoodChip mood={defaultMood} selected={false} onPress={onPress} />);
    fireEvent.click(screen.getByRole('button'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
