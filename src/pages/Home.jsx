import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { tools } from '../data';
import ToolCard from '../components/ToolCard';
import { useSaved } from '../context/SavedContext';

const welcomeMessages = [
  'Convert files in seconds — free and private.',
  'PDF, Word and image tools in one place.',
  'No sign-up. No uploads. Just convert.',
];

const steps = [
  ['01', 'Choose a tool', 'Pick from document, image and PDF converters.'],
  ['02', 'Select your file', 'Your file stays on your device — nothing is uploaded.'],
  ['03', 'Convert & download', 'Get the converted file in seconds, free.'],
];

export default function Home() {
  const [loadedTools, setLoadedTools] = useState([]);
  const [loading, setLoading] = useState(true);
  const [clock, setClock] = useState(new Date());
  const [messageIndex, setMessageIndex] = useState(0);
  const { isSaved, toggleSaved } = useSaved();

  // Load the tools inside useEffect, as if they are coming from a server.
  useEffect(() => {
    const timer = setTimeout(() => {
      setLoadedTools(tools);
      setLoading(false);
    }, 700);
    return () => clearTimeout(timer);
  }, []);

  // Live clock + auto-changing welcome message.
  // The cleanup function clears the interval when the page changes.
  useEffect(() => {
    const interval = setInterval(() => {
      setClock(new Date());
      setMessageIndex((prev) => (prev + 1) % welcomeMessages.length);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  return (
    <section>
      <div className="hero">
        <div className="hero-copy">
          <p className="hero-kicker">Free online file converter</p>
          <h1>
            Better files start with better tools<span className="orange-dot">.</span>
          </h1>
          <p className="hero-message">{welcomeMessages[messageIndex]}</p>
          <p className="hero-clock">Local time: {clock.toLocaleTimeString()}</p>
          <div className="hero-actions">
            <Link to="/tools" className="btn btn-primary btn-large">
              Browse All Tools →
            </Link>
            <Link to="/saved" className="btn btn-ghost btn-large">
              My Saved Tools
            </Link>
          </div>
        </div>

        <div className="hero-visual" aria-hidden="true">
          <div className="mock-card mock-back">
            <p className="mock-label">Document</p>
            <p className="mock-format">PDF → DOCX</p>
            <div className="mock-lines">
              <span />
              <span />
              <span className="short" />
            </div>
          </div>
          <div className="mock-card mock-front">
            <p className="mock-label">ConvertHub</p>
            <p className="mock-title">Convert in one click.</p>
            <div className="mock-row">
              <span className="mock-chip active">All</span>
              <span className="mock-chip">Document</span>
              <span className="mock-chip">Image</span>
              <span className="mock-chip">PDF</span>
            </div>
            <div className="mock-grid">
              <span />
              <span />
              <span />
              <span />
            </div>
            <span className="mock-button">Get Started →</span>
          </div>
          <p className="hero-side-note">
            IDEAS
            <br />
            FILES
            <br />
            CONVERT
            <br />
            DOWNLOAD
          </p>
        </div>
      </div>

      <div className="hero-stats">
        <div>
          <strong>{tools.length}</strong>
          <span>Converter tools</span>
        </div>
        <div>
          <strong>3</strong>
          <span>Categories</span>
        </div>
        <div>
          <strong>100%</strong>
          <span>Private — no uploads</span>
        </div>
      </div>

      <div className="how-it-works">
        <div>
          <p className="hero-kicker">How it works</p>
          <h2 className="section-heading">
            Simple. Fast.
            <br />
            Private.
          </h2>
          <p className="page-subtitle">
            Every conversion runs locally in your browser, so your documents and photos
            never leave your device.
          </p>
        </div>
        <ol className="steps-list">
          {steps.map(([number, title, text]) => (
            <li key={number}>
              <span className="step-number">{number}</span>
              <div>
                <strong>{title}</strong>
                <p>{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>

      <h2 className="section-title">Popular tools</h2>
      {loading ? (
        <p className="loading">Loading...</p>
      ) : (
        <div className="tools-grid">
          {loadedTools.slice(0, 4).map((tool) => (
            <ToolCard
              key={tool.id}
              tool={tool}
              saved={isSaved(tool.id)}
              onToggleSaved={toggleSaved}
            />
          ))}
        </div>
      )}
    </section>
  );
}
