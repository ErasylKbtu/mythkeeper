import { Link, useParams } from 'react-router';
import PagePlaceholder from '../components/ui/PagePlaceholder.jsx';

export default function EnclosureDetailsPage() {
  const { enclosureId } = useParams();

  return (
    <>
      <p><Link to="/enclosures">← Ко всем вольерам</Link></p>
      <div className="page-head">
        <h1>Вольер «{enclosureId}»</h1>
        <Link to={`/enclosures/${enclosureId}/edit`} className="btn btn-ghost">Изменить</Link>
      </div>
      <PagePlaceholder
        stage={6}
        items={['Жильцы и шкалы счастья', 'Переселение и выпуск на волю', 'Предупреждения о совместимости']}
      />
    </>
  );
}
