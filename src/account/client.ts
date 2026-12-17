// The app's side of the account API. Every call is same-origin, so the session cookie goes along by
// itself. On a site with no server behind it (GitHub Pages), `status` is null and the app shows no
// sign of accounts.
import type { Progress } from '../daily/progress';
import type { AccountStatus, Leaderboard, LeaderboardTab, SyncReply } from './types';

/** A refusal from the server, with words fit to show. */
export class AccountError extends Error {
  constructor(
    message: string,
    /** The HTTP status, or 0 when the server could not be reached. */
    readonly status: number,
  ) {
    super(message);
  }
}

export interface Credentials {
  username: string;
  password: string;
  /** The invite code, where the site asks for one. */
  code?: string;
}

export interface AccountApi {
  /** Null when there is no account server, or it cannot be reached. */
  status(): Promise<AccountStatus | null>;
  signUp(credentials: Credentials): Promise<AccountStatus>;
  signIn(credentials: Credentials): Promise<AccountStatus>;
  signOut(): Promise<void>;
  deleteAccount(password: string): Promise<void>;
  sync(progress: Progress): Promise<Progress>;
  leaderboard(tab: LeaderboardTab): Promise<Leaderboard>;
}

const UNREACHABLE = "Can't reach the server. Check your connection and try again.";

export function httpAccountApi(base: string = import.meta.env.BASE_URL, send: typeof fetch = (...args) => fetch(...args)): AccountApi {
  async function call<T>(path: string, body?: unknown): Promise<T> {
    let response: Response;
    let data: unknown;
    try {
      response = await send(`${base}api/${path}`, {
        method: body === undefined ? 'GET' : 'POST',
        credentials: 'same-origin',
        ...(body === undefined ? {} : { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }),
      });
      data = await response.json();
    } catch {
      throw new AccountError(UNREACHABLE, 0);
    }
    if (!response.ok) {
      const message = (data as { error?: unknown } | null)?.error;
      throw new AccountError(typeof message === 'string' ? message : UNREACHABLE, response.status);
    }
    return data as T;
  }

  const offset = () => new Date().getTimezoneOffset();

  return {
    status: async () => {
      try {
        const status = await call<AccountStatus>('me');
        return status.accounts ? status : null;
      } catch {
        return null;
      }
    },
    signUp: (credentials) => call('signup', credentials),
    signIn: (credentials) => call('login', credentials),
    signOut: async () => void (await call('logout', {})),
    deleteAccount: async (password) => void (await call('delete-account', { password })),
    sync: async (progress) => (await call<SyncReply>('sync', { progress, offset: offset() })).progress,
    leaderboard: (tab) => call(`leaderboard?tab=${tab}&offset=${offset()}`),
  };
}
