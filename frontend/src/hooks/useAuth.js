import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../api.js";

const STORAGE_KEY = "croche_auth_session";

export function useAuth() {
  const [token, setToken] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved).token : null;
    } catch {
      return null;
    }
  });
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved).user : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(Boolean(token));

  const saveSession = useCallback((nextToken, nextUser) => {
    setToken(nextToken);
    setUser(nextUser);
    if (nextToken && nextUser) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ token: nextToken, user: nextUser }));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  }, []);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    let active = true;
    apiRequest("/api/auth/me", { token })
      .then((profile) => {
        if (active) saveSession(token, profile);
      })
      .catch(() => {
        if (active) saveSession(null, null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token, saveSession]);

  const login = useCallback(
    async (email, password) => {
      const data = await apiRequest("/api/auth/login", {
        method: "POST",
        body: { email, password },
      });
      saveSession(data.token, data.user);
      return data.user;
    },
    [saveSession],
  );

  const register = useCallback(
    async (name, email, password) => {
      const data = await apiRequest("/api/auth/register", {
        method: "POST",
        body: { name, email, password },
      });
      saveSession(data.token, data.user);
      return data.user;
    },
    [saveSession],
  );

  const updateProfile = useCallback(
    async (payload) => {
      const updated = await apiRequest("/api/auth/me", {
        method: "PATCH",
        token,
        body: payload,
      });
      saveSession(token, updated);
      return updated;
    },
    [token, saveSession],
  );

  const logout = useCallback(() => {
    saveSession(null, null);
  }, [saveSession]);

  return {
    token,
    user,
    loading,
    login,
    register,
    updateProfile,
    logout,
  };
}
