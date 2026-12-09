import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useSaved } from '../context/SavedContext';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { savedIds } = useSaved();
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const linkClass = ({ isActive }) => (isActive ? 'nav-link active' : 'nav-link');

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <header className="navbar">
      <NavLink to="/" className="brand">
        <span className="brand-mark">⇌</span>
        <span>
          Convert<strong>Hub</strong>
        </span>
      </NavLink>
      <nav className="nav-links">
        <NavLink to="/" end className={linkClass}>
          Home
        </NavLink>
        <NavLink to="/tools" className={linkClass}>
          Tools
        </NavLink>
        <NavLink to="/saved" className={linkClass}>
          Saved Tools{savedIds.length > 0 ? ` (${savedIds.length})` : ''}
        </NavLink>
        <NavLink to="/about" className={linkClass}>
          About
        </NavLink>
        {user ? (
          <>
            <span className="nav-user">{user.user_metadata?.full_name || user.email}</span>
            <button type="button" className="btn btn-nav-dark" onClick={handleSignOut}>
              Log Out
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className="btn btn-nav-ghost">
              Log In
            </Link>
            <Link to="/signup" className="btn btn-nav-orange">
              Sign Up Free
            </Link>
          </>
        )}
      </nav>
    </header>
  );
}
