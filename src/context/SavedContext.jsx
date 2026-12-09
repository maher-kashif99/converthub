import { createContext, useContext, useCallback, useEffect, useRef } from 'react';
import useLocalStorage from '../hooks/useLocalStorage';
import { supabase } from '../supabaseClient';
import { useAuth } from './AuthContext';

// Context that holds the saved (favourite) tool ids so the Tools page
// and the Saved Tools page share the same list.
// Saved tools are kept in localStorage (custom hook) and, when the user
// is logged in, also synced with the Supabase database.
export const SavedContext = createContext(null);

export function SavedProvider({ children }) {
  const [savedIds, setSavedIds] = useLocalStorage('converthub-saved-tools', []);
  const { user } = useAuth();
  const loadedForUser = useRef(null);

  // When a user logs in, load their saved tools from the database and
  // merge them with anything saved locally before logging in.
  useEffect(() => {
    if (!supabase || !user || loadedForUser.current === user.id) return;
    loadedForUser.current = user.id;
    (async () => {
      const { data } = await supabase
        .from('saved_tools')
        .select('tool_id')
        .eq('user_id', user.id);
      if (!data) return;
      const fromDb = data.map((row) => row.tool_id);
      setSavedIds((prev) => {
        const merged = [...new Set([...fromDb, ...prev])];
        const missingInDb = merged.filter((id) => !fromDb.includes(id));
        if (missingInDb.length > 0) {
          supabase
            .from('saved_tools')
            .insert(missingInDb.map((tool_id) => ({ user_id: user.id, tool_id })))
            .then(() => {});
        }
        return merged;
      });
    })();
  }, [user, setSavedIds]);

  useEffect(() => {
    if (!user) loadedForUser.current = null;
  }, [user]);

  // useCallback: this function keeps the same identity between renders,
  // so memoised ToolCards do not re-render without a reason.
  const toggleSaved = useCallback(
    (id) => {
      setSavedIds((prev) => {
        const removing = prev.includes(id);
        if (supabase && user) {
          if (removing) {
            supabase
              .from('saved_tools')
              .delete()
              .eq('user_id', user.id)
              .eq('tool_id', id)
              .then(() => {});
          } else {
            supabase
              .from('saved_tools')
              .insert({ user_id: user.id, tool_id: id })
              .then(() => {});
          }
        }
        return removing ? prev.filter((savedId) => savedId !== id) : [...prev, id];
      });
    },
    [setSavedIds, user]
  );

  const isSaved = useCallback((id) => savedIds.includes(id), [savedIds]);

  return (
    <SavedContext.Provider value={{ savedIds, toggleSaved, isSaved }}>
      {children}
    </SavedContext.Provider>
  );
}

export function useSaved() {
  return useContext(SavedContext);
}
