const dateFormat = new Intl.DateTimeFormat('ru', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

/** Shown when the data comes from the offline copy of the bestiary instead of the server. */
export default function OfflineCopyNotice({ savedAt }) {
  return (
    <p className="form-info offline-copy-notice" role="status">
      Нет связи с сервером — показан бестиарий, сохранённый в браузере
      {savedAt ? ` ${dateFormat.format(savedAt)}` : ''}. Поиск и фильтры работают.
    </p>
  );
}
