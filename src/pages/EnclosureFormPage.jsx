import { useMemo } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { HABITATS } from '../../shared/creatureSchema.js';
import EnclosureForm from '../components/enclosures/EnclosureForm.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import PageLoader from '../components/ui/PageLoader.jsx';
import { useSanctuary } from '../hooks/useSanctuary.js';

const NO_RESIDENTS = [];

/** /enclosures/new and /enclosures/:id/edit — one page, one form. */
export default function EnclosureFormPage() {
  const { enclosureId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const isEdit = Boolean(enclosureId);
  const { status, error, enclosures, residentsByEnclosure, addEnclosure, saveEnclosure } = useSanctuary();

  const enclosure = isEdit ? enclosures.find((e) => e.id === enclosureId) : null;
  const residents = (isEdit && residentsByEnclosure[enclosureId]) || NO_RESIDENTS;
  const otherNames = useMemo(
    () => enclosures.filter((e) => e.id !== enclosureId).map((e) => e.name),
    [enclosures, enclosureId],
  );

  if (status === 'error') return <ErrorState title="Не удалось загрузить заповедник" message={error} />;
  if (status !== 'ready') return <PageLoader />;

  if (isEdit && !enclosure) {
    return (
      <EmptyState title="Вольер не найден" message="Возможно, его уже снесли.">
        <Link to="/enclosures" className="btn btn-primary">Ко всем вольерам</Link>
      </EmptyState>
    );
  }

  // ?biome=steppe pre-selects the biome (link from a creature page: «Построить вольер для него»).
  const suggestedBiome = HABITATS.includes(searchParams.get('biome')) ? searchParams.get('biome') : '';
  const initialValues = enclosure
    ? {
      name: enclosure.name,
      biome: enclosure.biome,
      area: String(enclosure.area),
      temperature: String(enclosure.temperature),
      security: String(enclosure.security),
      notes: enclosure.notes ?? '',
    }
    : { name: '', biome: suggestedBiome, area: '400', temperature: '20', security: '3', notes: '' };

  const handleSubmit = async (values) => {
    if (isEdit) {
      await saveEnclosure(enclosureId, values);
      navigate(`/enclosures/${enclosureId}`);
    } else {
      const newId = await addEnclosure(values);
      navigate(`/enclosures/${newId}`, { replace: true });
    }
  };

  const backTo = isEdit ? `/enclosures/${enclosureId}` : '/enclosures';

  return (
    <div className="narrow-form">
      <title>{isEdit ? 'Изменить вольер — MythKeeper' : 'Новый вольер — MythKeeper'}</title>
      <p><Link to={backTo}>← Назад</Link></p>
      <h1>{isEdit ? `Изменить «${enclosure.name}»` : 'Новый вольер'}</h1>
      <EnclosureForm
        key={enclosureId ?? 'new'}
        initialValues={initialValues}
        otherNames={otherNames}
        residents={residents}
        submitLabel={isEdit ? 'Сохранить' : 'Построить'}
        onSubmit={handleSubmit}
        onCancel={() => navigate(backTo)}
      />
    </div>
  );
}
