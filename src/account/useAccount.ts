// Who is signed in, and keeping their finished Levels on the account. Playing never waits for any of
// this: signed out or offline, everything is saved on the phone as always and sent when it can be.
import { useCallback, useEffect, useRef, useState, type MutableRefObject } from 'react';
import type { Progress, StorageLike } from '../daily/progress';
import { AccountError, type AccountApi, type Credentials } from './client';
import { clearedProgress, finishedCount, finishedOnly, withAccountResults } from './merge';
import type { AccountStatus } from './types';

/** Whose scores this phone holds. Unset while nobody has signed in: those scores go to whoever does first. */
export const ACCOUNT_OWNER_KEY = 'blueberry-daily:account-owner';

function readOwner(storage: StorageLike | null): string | null {
  try {
    return storage?.getItem(ACCOUNT_OWNER_KEY) || null;
  } catch {
    return null;
  }
}

function writeOwner(storage: StorageLike | null, owner: string | null): void {
  try {
    if (owner === null) storage?.removeItem?.(ACCOUNT_OWNER_KEY);
    else storage?.setItem(ACCOUNT_OWNER_KEY, owner);
  } catch {
    // Without storage nothing outlives this visit anyway.
  }
}

interface UseAccountOptions {
  /** Null where there are no accounts: tests, rehearsals. */
  api: AccountApi | null;
  storage: StorageLike | null;
  progress: Progress;
  progressRef: MutableRefObject<Progress>;
  updateProgress: (change: (progress: Progress) => Progress) => void;
  /** Drops the part-played Levels the Games keep themselves, when the phone changes hands. */
  clearStarted: () => void;
}

export interface Account {
  /** Null until the server has answered, and where there are no accounts. */
  status: AccountStatus | null;
  signUp(credentials: Credentials): Promise<void>;
  signIn(credentials: Credentials): Promise<void>;
  signOut(): Promise<void>;
  deleteAccount(password: string): Promise<void>;
}

export function useAccount({ api, storage, progress, progressRef, updateProgress, clearStarted }: UseAccountOptions): Account {
  const [status, setStatus] = useState<AccountStatus | null>(null);
  /** The name syncs are for. A reply that comes back after it changed is dropped. */
  const current = useRef<string | null>(null);
  const sentCount = useRef(-1);

  const sync = useCallback(async () => {
    const name = current.current;
    if (!api || name === null) return;
    const account = await api.sync(finishedOnly(progressRef.current));
    if (current.current !== name) return;
    sentCount.current = finishedCount(progressRef.current);
    if (finishedCount(withAccountResults(progressRef.current, account)) > sentCount.current) {
      updateProgress((local) => withAccountResults(local, account));
      sentCount.current = finishedCount(progressRef.current);
    }
  }, [api, progressRef, updateProgress]);

  /** A sync nobody is waiting for: if it fails, the next one covers it. */
  const syncQuietly = useCallback(() => {
    sync().catch((error: unknown) => {
      // The session ran out. The phone keeps the scores, and their owner, for the next sign-in.
      if (error instanceof AccountError && error.status === 401) {
        current.current = null;
        setStatus((now) => now && { ...now, username: null });
      }
    });
  }, [sync]);

  const enter = useCallback(
    (next: AccountStatus) => {
      if (next.username !== null && next.username !== current.current) {
        const owner = readOwner(storage);
        // Someone else's scores must not be added to this account. Theirs are safe on their own.
        if (owner !== null && owner !== next.username) {
          updateProgress(clearedProgress);
          clearStarted();
        }
        writeOwner(storage, next.username);
        sentCount.current = -1;
      }
      current.current = next.username;
      setStatus(next);
      if (next.username !== null) syncQuietly();
    },
    [storage, updateProgress, clearStarted, syncQuietly],
  );

  const leave = useCallback(() => {
    current.current = null;
    writeOwner(storage, null);
    updateProgress(clearedProgress);
    clearStarted();
    setStatus((now) => now && { ...now, username: null });
  }, [storage, updateProgress, clearStarted]);

  // On opening, and on coming back to the app: who is signed in, and anything another phone added.
  useEffect(() => {
    if (!api) return;
    let live = true;
    const check = () => {
      if (document.visibilityState === 'hidden') return;
      // If she signs in or out while this is on its way, it is old news.
      const before = current.current;
      void api.status().then((next) => {
        if (live && next && current.current === before) enter(next);
      });
    };
    check();
    document.addEventListener('visibilitychange', check);
    window.addEventListener('online', check);
    return () => {
      live = false;
      document.removeEventListener('visibilitychange', check);
      window.removeEventListener('online', check);
    };
  }, [api, enter]);

  // After every finished Level.
  const count = finishedCount(progress);
  useEffect(() => {
    if (current.current !== null && sentCount.current >= 0 && count !== sentCount.current) syncQuietly();
  }, [count, syncQuietly]);

  return {
    status,
    signUp: async (credentials) => {
      if (api) enter(await api.signUp(credentials));
    },
    signIn: async (credentials) => {
      if (api) enter(await api.signIn(credentials));
    },
    signOut: async () => {
      if (!api) return;
      // Everything must be on the account before it leaves the phone; if this fails, nothing changes.
      await sync();
      await api.signOut();
      leave();
    },
    deleteAccount: async (password) => {
      if (!api) return;
      await api.deleteAccount(password);
      // The scores stay on the phone, as they would for anyone playing without an account.
      current.current = null;
      writeOwner(storage, null);
      setStatus((now) => now && { ...now, username: null });
    },
  };
}
