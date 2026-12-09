import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { tools } from '../data';
import ToolCard from '../components/ToolCard';
import { useSaved } from '../context/SavedContext';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../supabaseClient';

export default function SavedTools() {
  const { savedIds, isSaved, toggleSaved } = useSaved();
  const { user } = useAuth();
  const [history, setHistory] = useState([]);
  const savedTools = tools.filter((tool) => savedIds.includes(tool.id));

  // Load this user's conversion history from the database.
  useEffect(() => {
    if (!supabase || !user) {
      setHistory([]);
      return;
    }
    supabase
      .from('conversion_history')
      .select('id, tool_id, file_name, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(10)
      .then(({ data }) => setHistory(data || []));
  }, [user]);

  const toolTitle = (id) => tools.find((tool) => tool.id === id)?.title || id;

  return (
    <section>
      <h1 className="page-title">Saved Tools</h1>
      <p className="page-subtitle">
        {user
          ? 'Your favourite converters, synced with your account in the database.'
          : 'Your favourite converters, kept here even after you refresh the page. Log in to sync them across devices.'}
      </p>

      {savedTools.length === 0 ? (
        <div className="empty-message">
          <p>You have not saved any tools yet.</p>
          <Link to="/tools" className="btn btn-primary">
            Browse Tools
          </Link>
        </div>
      ) : (
        <div className="tools-grid">
          {savedTools.map((tool) => (
            <ToolCard
              key={tool.id}
              tool={tool}
              saved={isSaved(tool.id)}
              onToggleSaved={toggleSaved}
            />
          ))}
        </div>
      )}

      <h2 className="section-title">Conversion history</h2>
      {!user ? (
        <div className="empty-message">
          <p>Log in to see the history of your conversions.</p>
          <Link to="/login" className="btn btn-primary">
            Log In
          </Link>
        </div>
      ) : history.length === 0 ? (
        <p className="empty-message">No conversions yet. Convert a file and it will appear here.</p>
      ) : (
        <ul className="history-list">
          {history.map((item) => (
            <li key={item.id}>
              <div>
                <strong>{toolTitle(item.tool_id)}</strong>
                <span>{item.file_name || 'File'}</span>
              </div>
              <time>{new Date(item.created_at).toLocaleString()}</time>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
