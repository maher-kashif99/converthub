import { useState } from 'react';
import { Link } from 'react-router-dom';
import { tools } from '../data';
import { supabase } from '../supabaseClient';

export default function About() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [working, setWorking] = useState(false);

  const handleContact = async (event) => {
    event.preventDefault();
    setStatus('');
    setError('');
    if (!supabase) {
      setError('Contact form is not connected yet. Please try again later.');
      return;
    }
    setWorking(true);
    const { error: insertError } = await supabase.from('contact_messages').insert({
      name: name.trim(),
      email: email.trim(),
      message: message.trim(),
    });
    setWorking(false);
    if (insertError) {
      setError('Your message could not be sent. Please try again.');
    } else {
      setStatus('Thank you! Your message has been received.');
      setName('');
      setEmail('');
      setMessage('');
    }
  };

  return (
    <section>
      <h1 className="page-title">About ConvertHub</h1>
      <p className="page-subtitle">
        ConvertHub is a free online file converter website with {tools.length} tools for
        PDFs, documents and images — merge, split, compress, convert, sign and more.
      </p>

      <div className="about-grid">
        <article className="about-card">
          <h2>Private by design</h2>
          <p>
            Every conversion runs locally in your browser using JavaScript. Your files are
            never uploaded to a server, so your documents and photos stay on your device.
          </p>
          <p>
            Create a free account to sync your saved tools and keep a history of your
            conversions in the database.
          </p>
        </article>
        <article className="about-card">
          <h2>What you can do</h2>
          <ul>
            {tools.slice(0, 10).map((tool) => (
              <li key={tool.id}>
                <Link to={`/tool/${tool.id}`}>{tool.title}</Link> — {tool.category} · {tool.price}
              </li>
            ))}
            <li>
              <Link to="/tools">…and {tools.length - 10} more tools</Link>
            </li>
          </ul>
        </article>
        <article className="about-card">
          <h2>Good to know</h2>
          <p>
            Document conversions extract and rebuild the text, so very complex PDF, Word or
            PowerPoint formatting is simplified. Image and PDF page tools keep full visual
            quality.
          </p>
          <p>Use the Save button on any tool to keep it on your Saved Tools page.</p>
        </article>
      </div>

      <h2 className="section-title">Contact us</h2>
      <form className="auth-form contact-form" onSubmit={handleContact}>
        <label>
          Your name
          <input
            type="text"
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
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
          Message
          <textarea
            required
            rows="4"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="How can we help?"
          />
        </label>
        {error && <p className="message error">{error}</p>}
        {status && <p className="message success">{status}</p>}
        <button type="submit" className="btn btn-primary btn-large" disabled={working}>
          {working ? 'Sending...' : 'Send Message'}
        </button>
      </form>
    </section>
  );
}
