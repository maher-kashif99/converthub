import React from 'react';
import { Link } from 'react-router-dom';

// Reusable card for one converter tool.
// Wrapped in React.memo so it only re-renders when its own props change.
function ToolCard({ tool, saved, onToggleSaved }) {
  return (
    <article className="tool-card">
      <div className="tool-card-top">
        <span className="format-badge">
          {tool.from} <span aria-hidden="true">→</span> {tool.to}
        </span>
        <span className="price-badge">{tool.price}</span>
      </div>
      <h3>{tool.title}</h3>
      <p className="tool-category">{tool.category} tool</p>
      <p className="tool-description">{tool.description}</p>
      <div className="tool-card-actions">
        <Link to={`/tool/${tool.id}`} className="btn btn-primary">
          Open Tool
        </Link>
        <button
          type="button"
          className={saved ? 'btn btn-save saved' : 'btn btn-save'}
          onClick={() => onToggleSaved(tool.id)}
          aria-pressed={saved}
        >
          {saved ? '★ Saved' : '☆ Save'}
        </button>
      </div>
    </article>
  );
}

export default React.memo(ToolCard);
