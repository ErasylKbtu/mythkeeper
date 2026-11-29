import { useState } from 'react';

/**
 * Labelled form control with an error message wired up for screen readers
 * (aria-invalid + aria-describedby). Extra props go to the control.
 *
 * as="input" (default) — `type="password"` adds a show / hide toggle;
 * as="select"          — pass `options: [{ value, label }]`;
 * as="textarea".
 * `children` are rendered under the control (e.g. a password checklist).
 */
export default function FormField({
  id, label, error, hint, as = 'input', type = 'text', options = [], children, ...controlProps
}) {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = as === 'input' && type === 'password';
  const describedBy = [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(' ') || undefined;
  const shared = { id, name: id, 'aria-invalid': Boolean(error), 'aria-describedby': describedBy, ...controlProps };

  let control;
  if (as === 'select') {
    control = (
      <select {...shared}>
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    );
  } else if (as === 'textarea') {
    control = <textarea rows={3} {...shared} />;
  } else {
    control = <input type={isPassword && showPassword ? 'text' : type} {...shared} />;
  }

  return (
    <div className={`field ${error ? 'field-invalid' : ''}`}>
      <label htmlFor={id}>{label}</label>
      <div className="field-control">
        {control}
        {isPassword && (
          <button
            type="button"
            className="field-toggle"
            onClick={() => setShowPassword((shown) => !shown)}
            aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
          >
            {showPassword ? 'Скрыть' : 'Показать'}
          </button>
        )}
      </div>
      {hint && <p id={`${id}-hint`} className="field-hint">{hint}</p>}
      {children}
      {error && <p id={`${id}-error`} className="field-error">{error}</p>}
    </div>
  );
}
