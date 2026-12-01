import type { ReactNode } from 'react';
import { cx } from './cx';
import './Text.css';

type HeadingProps = {
  children: ReactNode;
  /** Semantic level; also picks the size unless `size` is set. */
  level?: 1 | 2 | 3;
  size?: 'xl' | 'lg' | 'md';
  id?: string;
  className?: string;
};

const defaultSize = { 1: 'xl', 2: 'lg', 3: 'md' } as const;

/** A pixel-font heading. The XL size gets a chunky drop shadow. */
export function Heading({ children, level = 2, size, id, className }: HeadingProps) {
  const Tag = `h${level}` as const;
  return (
    <Tag id={id} className={cx('bb-heading', `bb-heading--${size ?? defaultSize[level]}`, className)}>
      {children}
    </Tag>
  );
}

type TextProps = {
  children: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  muted?: boolean;
  center?: boolean;
  as?: 'p' | 'span' | 'div';
  className?: string;
};

/** Body text in the pixel font. */
export function Text({ children, size = 'md', muted = false, center = false, as: Tag = 'p', className }: TextProps) {
  return (
    <Tag className={cx('bb-text', `bb-text--${size}`, muted && 'bb-text--muted', center && 'bb-text--center', className)}>
      {children}
    </Tag>
  );
}
