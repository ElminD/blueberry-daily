import { useId, type InputHTMLAttributes } from 'react';
import { cx } from './cx';
import './TextField.css';

type TextFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  label: string;
  /** Keep the label for screen readers but do not show it. */
  hideLabel?: boolean;
  /** Short help text under the field. */
  hint?: string;
  /** Hide what is typed, for passwords. */
  secret?: boolean;
};

/**
 * A labeled text input in a pixel frame. Answers are typed freely, so
 * autocapitalize, autocorrect and spellcheck are off by default.
 */
export function TextField({
  label,
  hideLabel = false,
  hint,
  secret = false,
  id,
  className,
  enterKeyHint = 'done',
  ...rest
}: TextFieldProps) {
  const autoId = useId();
  const inputId = id ?? `field-${autoId}`;
  const hintId = hint ? `${inputId}-hint` : undefined;

  return (
    <div className={cx('bb-field', className)}>
      <label htmlFor={inputId} className={cx('bb-field__label', hideLabel && 'bb-visually-hidden')}>
        {label}
      </label>
      <span className="bb-frame bb-field__frame">
        <input
          id={inputId}
          type={secret ? 'password' : 'text'}
          className="bb-field__input"
          autoCapitalize="off"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
          enterKeyHint={enterKeyHint}
          aria-describedby={hintId}
          {...rest}
        />
      </span>
      {hint && (
        <p id={hintId} className="bb-field__hint">
          {hint}
        </p>
      )}
    </div>
  );
}
