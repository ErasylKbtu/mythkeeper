import { Link } from 'react-router';

const buildTime = new Date(__APP_BUILD_TIME__).toLocaleString('ru', {
  day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
});

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-inner">
        <span>MythKeeper · заповедник мифических существ</span>
        <span className="footer-version" title={__APP_BUILD_TIME__}>
          версия {__APP_VERSION__} · сборка {buildTime}
        </span>
        <Link to="/about">О проекте и источниках</Link>
      </div>
    </footer>
  );
}
