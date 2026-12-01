import type { ReactNode } from 'react';
import { cx } from './cx';
import './Screen.css';

type ScreenProps = {
  children: ReactNode;
  /** Center the content vertically, for short screens like a greeting. */
  centered?: boolean;
  className?: string;
};

/** Page wrapper: fills the viewport, respects safe areas, and holds a centered column. */
export function Screen({ children, centered = false, className }: ScreenProps) {
  return (
    <main className={cx('bb-screen', centered && 'bb-screen--centered', className)}>
      <div className="bb-screen__column">{children}</div>
    </main>
  );
}
