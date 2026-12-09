import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [working, setWorking] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setWorking(true);
    try {
      await signIn(email.trim(), password);
      navigate('/saved');
    } catch (err) {
      setError(err.message || 'Login failed. Please check your email and password.');
    } finally {
      setWorking(false);
    }
  };

  return (
    <section className="auth-page">
      <p className="hero-kicker">Welcome back</p>
      <h1 className="page-title">Log in to ConvertHub</h1>
      <p className="page-subtitle">
        Log in to sync your saved tools and see your conversion history on any device.
      </p>

      <form className="auth-form" onSubmit={handleSubmit}>
        <label>
          Email address
          <input
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
          />
        </label>
        <label>
          Password
          <input
            type="password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Your password"
          />
        </label>
        {error && <p className="message error">{error}</p>}
        <button type="submit" className="btn btn-primary btn-large" disabled={working}>
          {working ? 'Logging in...' : 'Log In'}
        </button>
        <p className="auth-switch">
          New to ConvertHub? <Link to="/signup">Create a free account</Link>
        </p>
      </form>
    </section>
  );
}
