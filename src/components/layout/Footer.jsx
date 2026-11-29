import { Link } from 'react-router';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-inner">
        <span>MythKeeper · заповедник мифических существ</span>
        <Link to="/about">О проекте и источниках</Link>
      </div>
    </footer>
  );
}
