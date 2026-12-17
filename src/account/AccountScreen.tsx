import { useState, type FormEvent } from 'react';
import { Button, Heading, Panel, Screen, Text, TextField } from '../ui';
import type { Account } from './useAccount';
import { MIN_PASSWORD, USERNAME_PATTERN } from './types';
import './account.css';

/** Why she was sent here, when it was not her own idea. */
export type SignInReason = 'share' | 'leaderboard';

const REASONS: Readonly<Record<SignInReason, string>> = {
  share: 'Sharing a score needs an account.',
  leaderboard: 'The leaderboard needs an account.',
};

const messageOf = (error: unknown) => (error instanceof Error ? error.message : 'Something went wrong. Try again.');

interface AccountScreenProps {
  account: Account;
  reason?: SignInReason;
  onBack: () => void;
  /** Right after signing in or up. */
  onSignedIn: () => void;
}

/** Signing in, signing up, and once signed in, the way out. */
export function AccountScreen({ account, reason, onBack, onSignedIn }: AccountScreenProps) {
  const username = account.status?.username ?? null;
  return (
    <Screen className="daily-screen">
      <Heading level={1} size="lg" className="account-title">
        {username ?? 'Your account'}
      </Heading>
      {username === null ? <SignInForm account={account} reason={reason} onSignedIn={onSignedIn} /> : <SignedIn account={account} />}
      <Button block variant="secondary" onClick={onBack}>
        Back
      </Button>
    </Screen>
  );
}

function SignInForm({ account, reason, onSignedIn }: { account: Account; reason?: SignInReason; onSignedIn: () => void }) {
  const [mode, setMode] = useState<'sign-up' | 'sign-in'>('sign-up');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const signingUp = mode === 'sign-up';
  const codeRequired = signingUp && (account.status?.codeRequired ?? false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const name = username.trim();
    if (signingUp && !USERNAME_PATTERN.test(name)) return setError('Names are 3 to 16 letters, numbers or underscores.');
    if (signingUp && password.length < MIN_PASSWORD) return setError(`Passwords need at least ${MIN_PASSWORD} characters.`);
    if (name === '' || password === '') return setError('Enter your name and password.');
    setBusy(true);
    setError(null);
    try {
      if (signingUp) await account.signUp({ username: name, password, ...(codeRequired ? { code: code.trim() } : {}) });
      else await account.signIn({ username: name, password });
      onSignedIn();
    } catch (problem) {
      setError(messageOf(problem));
      setBusy(false);
    }
  }

  return (
    <>
      <div className="daily-tabs account-modes" role="group" aria-label="Account">
        {(['sign-up', 'sign-in'] as const).map((option) => (
          <Button
            key={option}
            variant={mode === option ? 'primary' : 'secondary'}
            aria-pressed={mode === option}
            onClick={() => {
              setMode(option);
              setError(null);
            }}
          >
            {option === 'sign-up' ? 'Sign up' : 'Sign in'}
          </Button>
        ))}
      </div>
      <Panel>
        <form className="account-form" onSubmit={(event) => void submit(event)} noValidate>
          <Text>
            {reason && `${REASONS[reason]} `}
            {signingUp ? 'Scores already on this device come with you.' : 'Welcome back.'}
          </Text>
          <TextField
            label="Name"
            name="username"
            autoComplete="username"
            maxLength={16}
            hint={signingUp ? 'Everyone on the leaderboard sees this.' : undefined}
            value={username}
            onChange={(event) => setUsername(event.target.value)}
          />
          <TextField
            label="Password"
            name="password"
            secret
            autoComplete={signingUp ? 'new-password' : 'current-password'}
            maxLength={128}
            hint={signingUp ? `At least ${MIN_PASSWORD} characters. There is no email reset, so keep it somewhere safe.` : undefined}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          {codeRequired && <TextField label="Invite code" name="code" value={code} onChange={(event) => setCode(event.target.value)} />}
          {error && (
            <p className="account-error" role="alert">
              {error}
            </p>
          )}
          <Button block type="submit" disabled={busy}>
            {busy ? 'One moment...' : signingUp ? 'Sign up' : 'Sign in'}
          </Button>
        </form>
      </Panel>
      <Text size="sm" muted center>
        You can play every game without an account.
      </Text>
    </>
  );
}

function SignedIn({ account }: { account: Account }) {
  const [deleting, setDeleting] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (problem) {
      setError(messageOf(problem));
    }
    setBusy(false);
  }

  return (
    <>
      <Panel>
        <div className="account-form">
          <Text>Your scores are saved to your account. Sign in on another device to see them there.</Text>
          <Button block disabled={busy} onClick={() => void run(account.signOut)}>
            Sign out
          </Button>
          <Text size="sm" muted>
            Signing out clears your scores from this device. They stay on your account.
          </Text>
        </div>
      </Panel>
      {deleting ? (
        <Panel>
          <form
            className="account-form"
            onSubmit={(event) => {
              event.preventDefault();
              void run(() => account.deleteAccount(password));
            }}
          >
            <Text>This deletes your account and takes you off the leaderboard for good. Scores stay on this device.</Text>
            <TextField
              label="Password"
              name="password"
              secret
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            <Button block type="submit" disabled={busy || password === ''}>
              Delete for good
            </Button>
          </form>
        </Panel>
      ) : (
        <Button block variant="secondary" onClick={() => setDeleting(true)}>
          Delete account
        </Button>
      )}
      {error && (
        <p className="account-error" role="alert">
          {error}
        </p>
      )}
    </>
  );
}
