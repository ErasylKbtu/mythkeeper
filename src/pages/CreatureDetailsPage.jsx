import { Link, useParams } from 'react-router';
import PagePlaceholder from '../components/ui/PagePlaceholder.jsx';

export default function CreatureDetailsPage() {
  const { creatureId } = useParams();

  return (
    <div className="container">
      <p><Link to="/creatures">← К бестиарию</Link></p>
      <h1>Существо #{creatureId}</h1>
      <PagePlaceholder
        stage={2}
        items={[
          'Отдельный запрос GET /api/creatures/:id',
          '15+ полей: мифология, среда, рацион, темперамент, опасность, редкость…',
          'Добавление в избранное',
          'Кнопка «Заселить» с проверкой совместимости (этап 6)',
          'Сообщение «Существо не найдено» для неверного id',
        ]}
      />
    </div>
  );
}
