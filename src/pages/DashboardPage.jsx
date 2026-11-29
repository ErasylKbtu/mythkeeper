import PagePlaceholder from '../components/ui/PagePlaceholder.jsx';

export default function DashboardPage() {
  return (
    <>
      <h1>Дашборд</h1>
      <PagePlaceholder
        stage={8}
        items={[
          'Жильцы, среднее счастье, баланс, расходы в день, побеги',
          'Разбивки по мифологиям, вольерам и уровню счастья',
          'График дохода и расходов за 14 дней',
          'Кнопка «Прожить день»',
        ]}
      />
    </>
  );
}
