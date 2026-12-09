import { useNavigate } from 'react-router-dom';

export default function NotFound() {
  const navigate = useNavigate();

  return (
    <section className="not-found">
      <p className="not-found-code">404</p>
      <h1 className="page-title">Page Not Found</h1>
      <p className="page-subtitle">
        Sorry, the page you are looking for does not exist or has been moved.
      </p>
      <button type="button" className="btn btn-primary btn-large" onClick={() => navigate('/')}>
        Go to Home
      </button>
    </section>
  );
}
