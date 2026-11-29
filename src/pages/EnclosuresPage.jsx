import { Link } from 'react-router';
import PagePlaceholder from '../components/ui/PagePlaceholder.jsx';

export default function EnclosuresPage() {
  return (
    <>
      <div className="page-head">
        <h1>Вольеры</h1>
        <Link to="/enclosures/new" className="btn btn-primary">Новый вольер</Link>
      </div>
      <PagePlaceholder
        stage={5}
        items={['Список вольеров с заполненностью', 'Создание, редактирование, удаление', 'Сохранение в Firestore']}
      />
      <p>
        Проверка динамического маршрута: <Link to="/enclosures/demo">/enclosures/demo</Link>
      </p>
    </>
  );
}
