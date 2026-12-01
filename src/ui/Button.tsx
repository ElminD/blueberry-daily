import type { ButtonHTMLAttributes } from 'react';
import { cx } from './cx';
import './Button.css';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary';
  /** Stretch to the width of the column. */
  block?: boolean;
};

/** A chunky pixel button that pushes down when pressed. */
export function Button({
  variant = 'primary',
  block = false,
  type = 'button',
  className,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cx('bb-frame', 'bb-button', `bb-button--${variant}`, block && 'bb-button--block', className)}
      {...rest}
    >
      {children}
    </button>
  );
}
