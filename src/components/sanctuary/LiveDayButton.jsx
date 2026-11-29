import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { notify } from '../../features/notifications/notificationsSlice.js';
import { useOnlineStatus } from '../../hooks/useOnlineStatus.js';
import { useSanctuary } from '../../hooks/useSanctuary.js';
import DayReportDialog from './DayReportDialog.jsx';

/** «Прожить день» — runs the day simulation and shows the report. */
export default function LiveDayButton({ className = 'btn btn-primary' }) {
  const dispatch = useDispatch();
  const { status, profile, liveDay } = useSanctuary();
  const { isOnline } = useOnlineStatus();
  const [pending, setPending] = useState(false);
  const [report, setReport] = useState(null);

  const handleClick = async () => {
    setPending(true);
    try {
      setReport(await liveDay());
    } catch (message) {
      dispatch(notify(String(message), 'error'));
    } finally {
      setPending(false);
    }
  };

  const ready = status === 'ready' && profile;

  return (
    <>
      <button
        type="button"
        className={className}
        onClick={handleClick}
        disabled={!ready || pending || !isOnline}
        title={isOnline ? undefined : 'Нужен интернет, чтобы прожить день'}
      >
        {pending ? 'Проживаем…' : `Прожить день ${profile?.day ?? ''}`}
      </button>
      <DayReportDialog report={report} onClose={() => setReport(null)} />
    </>
  );
}
