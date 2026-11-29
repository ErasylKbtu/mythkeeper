import { useCallback, useMemo, useState } from 'react';
import { HABITATS, LABELS } from '../../../shared/creatureSchema.js';
import { ENCLOSURE_LIMITS } from '../../domain/constants.js';
import { upkeepCost } from '../../domain/economy.js';
import { enclosureChangeWarnings, normalizeEnclosureInput, validateEnclosure } from '../../domain/enclosureRules.js';
import { useForm } from '../../hooks/useForm.js';
import FormField from '../ui/FormField.jsx';

export const SECURITY_LABELS = {
  1: '1 — низкая ограда',
  2: '2 — крепкий забор',
  3: '3 — каменная стена',
  4: '4 — укреплённый вольер',
  5: '5 — магическая защита',
};

const BIOME_OPTIONS = [
  { value: '', label: 'Выберите биом' },
  ...HABITATS.map((habitat) => ({ value: habitat, label: LABELS.habitat[habitat] })),
];
const SECURITY_OPTIONS = Object.entries(SECURITY_LABELS).map(([value, label]) => ({ value, label }));

/**
 * Create / edit form for an enclosure. Validation rules come from the domain layer
 * (enclosureRules.js), so the form, the tests and the defense all use the same rules.
 *
 * @param otherNames names of the user's other enclosures (memoized by the parent)
 * @param residents  active residents of this enclosure when editing (memoized by the parent)
 * @param onSubmit   async (values) => void; rejects with a message to show
 */
export default function EnclosureForm({ initialValues, otherNames, residents, submitLabel, onSubmit, onCancel }) {
  const validate = useCallback(
    (values) => validateEnclosure(normalizeEnclosureInput(values), { otherNames, residents }).errors,
    [otherNames, residents],
  );
  const { values, fieldProps, handleSubmit } = useForm(initialValues, validate);
  const [pending, setPending] = useState(false);
  const [serverError, setServerError] = useState(null);

  const normalized = useMemo(() => normalizeEnclosureInput(values), [values]);
  const warnings = useMemo(() => enclosureChangeWarnings(normalized, residents), [normalized, residents]);
  const upkeep = Number.isInteger(normalized.security) ? upkeepCost(normalized) : null;

  const onValid = async (formValues) => {
    setPending(true);
    setServerError(null);
    try {
      await onSubmit(normalizeEnclosureInput(formValues));
    } catch (message) {
      setServerError(String(message));
      setPending(false);
    }
  };

  return (
    <form className="form enclosure-form" noValidate onSubmit={handleSubmit(onValid)}>
      {serverError && <p className="form-alert" role="alert">{serverError}</p>}

      <FormField label="Название" maxLength={ENCLOSURE_LIMITS.nameMax} placeholder="Ночная степь" {...fieldProps('name')} />
      <FormField label="Биом" as="select" options={BIOME_OPTIONS} {...fieldProps('biome')}
        hint="Заселить можно только тех, кто живёт в этом биоме." />

      <div className="form-row">
        <FormField label="Площадь, м²" type="number" inputMode="numeric"
          min={ENCLOSURE_LIMITS.areaMin} max={ENCLOSURE_LIMITS.areaMax} step={10} {...fieldProps('area')}
          hint="Крошечному существу нужно 20 м², огромному — 800 м²." />
        <FormField label="Температура, °C" type="number" inputMode="numeric"
          min={ENCLOSURE_LIMITS.temperatureMin} max={ENCLOSURE_LIMITS.temperatureMax} {...fieldProps('temperature')} />
      </div>

      <FormField label="Уровень защиты" as="select" options={SECURITY_OPTIONS} {...fieldProps('security')}
        hint={upkeep !== null ? `Не ниже опасности жильцов. Содержание: ${upkeep} монет в день.` : 'Не ниже опасности жильцов.'} />

      <FormField label="Заметки" as="textarea" maxLength={ENCLOSURE_LIMITS.notesMax}
        placeholder="Например: для ночных хищников степи" {...fieldProps('notes')}
        hint={`${values.notes.length} / ${ENCLOSURE_LIMITS.notesMax}`} />

      {warnings.length > 0 && (
        <div className="form-info" role="status">
          <p><strong>Жильцам станет хуже:</strong></p>
          <ul>{warnings.map((warning) => <li key={warning}>{warning}</li>)}</ul>
        </div>
      )}

      <div className="form-actions">
        <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={pending}>Отмена</button>
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending ? 'Сохраняем…' : submitLabel}
        </button>
      </div>
    </form>
  );
}
