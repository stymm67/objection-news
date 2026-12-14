
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState
} from 'react';

import api from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [savedIds, setSavedIds] = useState([]);

  const loadSavedStories = useCallback(async () => {
    try {
      const { data } = await api.get('/bookmarks');
      setSavedIds(data.ids || []);
    } catch (error) {
      console.error('Could not load saved stories:', error);
      setSavedIds([]);
    }
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('obj_token');
    setUser(null);
    setSavedIds([]);
  }, []);

  // Restore an existing session when the app starts.
  useEffect(() => {
    let active = true;

    const restoreSession = async () => {
      const token = localStorage.getItem('obj_token');

      if (!token) {
        if (active) setLoading(false);
        return;
      }

      try {
        const { data } = await api.get('/auth/me');

        if (active) {
          setUser(data.user || data.data);
          await loadSavedStories();
        }
      } catch (error) {
        localStorage.removeItem('obj_token');

        if (active) {
          setUser(null);
          setSavedIds([]);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    restoreSession();

    return () => {
      active = false;
    };
  }, [loadSavedStories]);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', {
      email,
      password
    });

    const token = data.token || data.data?.token;
    const loggedInUser = data.user || data.data;

    if (!token || !loggedInUser) {
      throw new Error('Invalid login response from server.');
    }

    localStorage.setItem('obj_token', token);
    setUser(loggedInUser);

    await loadSavedStories();

    return loggedInUser;
  };

  const register = async (name, email, password) => {
    const { data } = await api.post('/auth/register', {
      name,
      email,
      password
    });

    const token = data.token || data.data?.token;
    const registeredUser = data.user || data.data;

    if (!token || !registeredUser) {
      throw new Error('Invalid registration response from server.');
    }

    localStorage.setItem('obj_token', token);
    setUser(registeredUser);
    setSavedIds([]);

    return registeredUser;
  };

  const toggleSaved = async (articleId) => {
    const { data } = await api.post('/bookmarks/toggle', {
      articleId
    });

    setSavedIds((previous) => {
      if (data.bookmarked) {
        return previous.includes(articleId)
          ? previous
          : [...previous, articleId];
      }

      return previous.filter((id) => id !== articleId);
    });

    return data;
  };

  const value = {
    user,
    loading,
    savedIds,
    login,
    register,
    logout,
    toggleSaved
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      'useAuth must be used inside an AuthProvider.'
    );
  }

  return context;
}
