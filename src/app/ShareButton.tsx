import { useEffect, useRef, useState } from 'react';
import { Button } from '../ui';
import { shareResult, type ShareOutcome } from './share';

/** How long "Copied!" stays before the button reads "Share" again. */
export const SHARE_CONFIRM_MS = 2000;

const LABELS: Readonly<Record<ShareOutcome | 'idle', string>> = {
  idle: 'Share',
  copied: 'Copied!',
  shared: 'Shared!',
  failed: "Couldn't copy",
};

interface ShareButtonProps {
  text: string;
  /** Given when sharing needs an account and nobody is signed in: the button goes there instead. */
  onSignIn?: () => void;
}

/** Copies a short emoji summary of the result, and says so for a moment. */
export function ShareButton({ text, onSignIn }: ShareButtonProps) {
  const [outcome, setOutcome] = useState<ShareOutcome | 'idle'>('idle');
  const timer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(timer.current), []);

  async function share() {
    const result = await shareResult(text);
    setOutcome(result);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOutcome('idle'), SHARE_CONFIRM_MS);
  }

  if (onSignIn) {
    return (
      <Button block onClick={onSignIn}>
        Sign in to share
      </Button>
    );
  }

  return (
    <Button block onClick={() => void share()}>
      <span aria-live="polite" data-share-outcome={outcome}>
        {LABELS[outcome]}
      </span>
    </Button>
  );
}
