import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Signup() {
  const { signUp } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [working, setWorking] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    setWorking(true);
    try {
      await signUp(fullName.trim(), email.trim(), password);
      navigate('/saved');
    } catch (err) {
      setError(err.message || 'Sign up failed. Please try again.');
    } finally {
      setWorking(false);
    }
  };

  return (
    <section className="auth-page">
      <p className="hero-kicker">Free account</p>
      <h1 className="page-title">Sign up for ConvertHub</h1>
      <p className="page-subtitle">
        Create a free account to save your favourite tools in the cloud and keep a history
        of your conversions.
      </p>

      <form className="auth-form" onSubmit={handleSubmit}>
        <label>
          Full name
          <input
            type="text"
            required
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            placeholder="Your name"
          />
        </label>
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
            placeholder="At least 6 characters"
          />
        </label>
        {error && <p className="message error">{error}</p>}
        <button type="submit" className="btn btn-primary btn-large" disabled={working}>
          {working ? 'Creating account...' : 'Sign Up Free'}
        </button>
        <p className="auth-switch">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </form>
    </section>
  );
}
