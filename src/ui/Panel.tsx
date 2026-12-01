import type { ReactNode } from 'react';
import { cx } from './cx';
import './Panel.css';

type PanelProps = {
  children: ReactNode;
  /** "cream" is the default parchment box; "night" is a dark box for the purple background. */
  tone?: 'cream' | 'night';
  /** Center the contents and their text. */
  centered?: boolean;
  as?: 'div' | 'section' | 'article';
  className?: string;
};

/** A framed box with stepped pixel corners. */
export function Panel({ children, tone = 'cream', centered = false, as: Tag = 'div', className }: PanelProps) {
  return (
    <Tag className={cx('bb-frame', 'bb-panel', `bb-panel--${tone}`, centered && 'bb-panel--centered', className)}>
      {children}
    </Tag>
  );
}
