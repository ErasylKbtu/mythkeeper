import PagePlaceholder from '../components/ui/PagePlaceholder.jsx';

export default function ProfilePage() {
  return (
    <>
      <h1>Профиль</h1>
      <PagePlaceholder
        stage={7}
        items={['Данные аккаунта', 'Избранные существа с заметками', 'Журнал дней', 'История жильцов: заселены, сбежали, выпущены']}
      />
    </>
  );
}
