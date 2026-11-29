import { Link } from 'react-router';
import PagePlaceholder from '../components/ui/PagePlaceholder.jsx';

export default function CreaturesPage() {
  return (
    <div className="container">
      <h1>Бестиарий</h1>
      <PagePlaceholder
        stage={2}
        items={[
          'Поиск с debounce',
          '7 фильтров: мифология, среда, рацион, размер, редкость, активность, опасность',
          'Сортировка по имени, опасности, редкости, размеру и стоимости корма',
          'Пагинация с выбором размера страницы',
          'Все параметры синхронизированы с URL',
        ]}
      />
      <p>
        Проверка динамического маршрута: <Link to="/creatures/42">/creatures/42</Link>
      </p>
    </div>
  );
}
