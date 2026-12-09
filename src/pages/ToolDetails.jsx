import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { tools } from '../data';
import { convert } from '../converters';
import { useSaved } from '../context/SavedContext';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../supabaseClient';

export default function ToolDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isSaved, toggleSaved } = useSaved();
  const { user } = useAuth();
  const [files, setFiles] = useState([]);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [working, setWorking] = useState(false);
  const [option, setOption] = useState('');

  const tool = tools.find((item) => item.id === id);

  useEffect(() => {
    setOption(tool?.option?.defaultValue ?? '');
    setFiles([]);
    setStatus('');
    setError('');
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!tool) {
    return (
      <section className="empty-message">
        <h1 className="page-title">Tool Not Found</h1>
        <p>Sorry, this converter tool does not exist.</p>
        <button type="button" className="btn btn-primary" onClick={() => navigate('/tools')}>
          Back to Tools
        </button>
      </section>
    );
  }

  const handleConvert = async () => {
    setError('');
    setStatus('');
    setWorking(true);
    try {
      const message = await convert(tool.id, files, option);
      setStatus(message);
      // Save the conversion in the database history for logged-in users.
      if (supabase && user) {
        supabase
          .from('conversion_history')
          .insert({
            user_id: user.id,
            tool_id: tool.id,
            file_name: files.map((file) => file.name).join(', '),
          })
          .then(() => {});
      }
    } catch (err) {
      setError(err.message || 'Something went wrong during conversion.');
    } finally {
      setWorking(false);
    }
  };

  return (
    <section>
      <button type="button" className="btn btn-ghost back-button" onClick={() => navigate(-1)}>
        ← Back
      </button>

      <div className="details-card">
        <div className="tool-card-top">
          <span className="format-badge">
            {tool.from} <span aria-hidden="true">→</span> {tool.to}
          </span>
          <span className="price-badge">{tool.price}</span>
        </div>
        <h1 className="page-title">{tool.title}</h1>
        <p className="tool-category">{tool.category} tool</p>
        <p className="tool-description">{tool.description}</p>

        {tool.option && (
          <label className="option-field">
            {tool.option.label}
            {tool.option.type === 'select' ? (
              <select value={option} onChange={(event) => setOption(event.target.value)}>
                {tool.option.choices.map((choice) => (
                  <option key={choice.value} value={choice.value}>
                    {choice.label}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type={tool.option.type}
                value={option}
                placeholder={tool.option.placeholder}
                onChange={(event) => setOption(event.target.value)}
              />
            )}
          </label>
        )}

        <label className="upload-box">
          <input
            type="file"
            accept={tool.accept}
            multiple={tool.multiple}
            onChange={(event) => {
              setFiles([...event.target.files]);
              setStatus('');
              setError('');
            }}
          />
          <span className="upload-title">
            {files.length > 0
              ? files.map((file) => file.name).join(', ')
              : tool.multiple
                ? 'Choose files to convert'
                : 'Choose a file to convert'}
          </span>
          <span className="upload-hint">
            Your file stays on your device — conversion happens in the browser.
          </span>
        </label>

        {error && <p className="message error">{error}</p>}
        {status && <p className="message success">{status}</p>}

        <div className="tool-card-actions">
          <button
            type="button"
            className="btn btn-primary btn-large"
            onClick={handleConvert}
            disabled={working || files.length === 0}
          >
            {working ? 'Converting...' : `Convert to ${tool.to}`}
          </button>
          <button
            type="button"
            className={isSaved(tool.id) ? 'btn btn-save saved' : 'btn btn-save'}
            onClick={() => toggleSaved(tool.id)}
            aria-pressed={isSaved(tool.id)}
          >
            {isSaved(tool.id) ? '★ Saved' : '☆ Save Tool'}
          </button>
        </div>
      </div>
    </section>
  );
}
