import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <p className="footer-brand">
          Convert<strong>Hub</strong> — free online file converter tools.
        </p>
        <nav className="footer-links">
          <Link to="/">Home</Link>
          <Link to="/tools">Tools</Link>
          <Link to="/saved">Saved Tools</Link>
          <Link to="/about">About</Link>
        </nav>
        <p className="footer-note">
          All conversions run in your browser. Your files are never uploaded to a server.
        </p>
      </div>
    </footer>
  );
}
