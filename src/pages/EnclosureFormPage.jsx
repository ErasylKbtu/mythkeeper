import { Link, useParams } from 'react-router';
import PagePlaceholder from '../components/ui/PagePlaceholder.jsx';

export default function EnclosureFormPage() {
  const { enclosureId } = useParams();
  const isEdit = Boolean(enclosureId);

  return (
    <>
      <p><Link to={isEdit ? `/enclosures/${enclosureId}` : '/enclosures'}>← Назад</Link></p>
      <h1>{isEdit ? 'Изменить вольер' : 'Новый вольер'}</h1>
      <PagePlaceholder
        stage={5}
        items={[
          'Название, биом, площадь, температура, уровень защиты, заметки',
          'Валидация каждого поля',
          'Нельзя уменьшить площадь или защиту ниже нужд жильцов',
        ]}
      />
    </>
  );
}
