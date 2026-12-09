import { useState, useMemo, useRef } from 'react';
import { tools, categories } from '../data';
import ToolCard from '../components/ToolCard';
import { useSaved } from '../context/SavedContext';

export default function Tools() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const searchRef = useRef(null);
  const { isSaved, toggleSaved } = useSaved();

  // useMemo: the filtered list is recalculated only when the search
  // text or the selected category changes.
  const filteredTools = useMemo(() => {
    const text = search.trim().toLowerCase();
    return tools.filter((tool) => {
      const matchesSearch =
        tool.title.toLowerCase().includes(text) ||
        tool.description.toLowerCase().includes(text);
      const matchesCategory = category === 'All' || tool.category === category;
      return matchesSearch && matchesCategory;
    });
  }, [search, category]);

  // useRef: bring the cursor straight into the search box.
  const goToSearch = () => {
    searchRef.current?.focus();
  };

  return (
    <section>
      <h1 className="page-title">All Converter Tools</h1>
      <p className="page-subtitle">
        Search for a tool, filter by category, and save your favourites for quick access.
      </p>

      <div className="tools-toolbar">
        <input
          ref={searchRef}
          type="search"
          className="search-box"
          placeholder="Search tools, e.g. PDF to Word..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          aria-label="Search tools"
        />
        <button type="button" className="btn btn-ghost" onClick={goToSearch}>
          Go to Search
        </button>
      </div>

      <div className="category-row" role="group" aria-label="Filter by category">
        {categories.map((item) => (
          <button
            key={item}
            type="button"
            className={category === item ? 'chip active' : 'chip'}
            onClick={() => setCategory(item)}
          >
            {item}
          </button>
        ))}
      </div>

      {filteredTools.length === 0 ? (
        <p className="empty-message">
          No tools match “{search}” in the {category} category. Try a different search.
        </p>
      ) : (
        <div className="tools-grid">
          {filteredTools.map((tool) => (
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
