import { useCallback, useMemo, useState } from 'react';

/**
 * Small form helper: values, validation and when to show errors.
 * An error appears after the user leaves a field (blur) or tries to submit,
 * not while they are still typing for the first time.
 *
 * @param initialValues  { field: '' , … }
 * @param validate       (values) => { field: 'message' }
 */
export function useForm(initialValues, validate) {
  const [values, setValues] = useState(initialValues);
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);

  const errors = useMemo(() => validate(values), [values, validate]);
  const isValid = Object.keys(errors).length === 0;

  const handleChange = useCallback((event) => {
    const { name, value } = event.target;
    setValues((previous) => ({ ...previous, [name]: value }));
  }, []);

  const handleBlur = useCallback((event) => {
    const { name } = event.target;
    setTouched((previous) => ({ ...previous, [name]: true }));
  }, []);

  /** Wraps a submit handler: shows all errors and focuses the first invalid field. */
  const handleSubmit = useCallback((onValid) => (event) => {
    event.preventDefault();
    setSubmitted(true);
    const firstInvalid = Object.keys(errors)[0];
    if (firstInvalid) {
      document.getElementById(firstInvalid)?.focus();
      return;
    }
    onValid(values);
  }, [errors, values]);

  const fieldError = useCallback(
    (name) => (touched[name] || submitted ? errors[name] : undefined),
    [touched, submitted, errors],
  );

  /** Props for <FormField>: value, handlers and the error to show. */
  const fieldProps = useCallback((name) => ({
    id: name,
    value: values[name],
    onChange: handleChange,
    onBlur: handleBlur,
    error: fieldError(name),
  }), [values, handleChange, handleBlur, fieldError]);

  return { values, errors, isValid, fieldProps, handleSubmit };
}
