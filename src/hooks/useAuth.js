import { useCallback, useEffect, useState } from "react";
import { authAPI } from "@/services/auth";
import { clearToken, getToken, setToken } from "@/utils/token";

export function useAuth({ notify } = {}) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    const restore = async () => {
      if (getToken()) {
        try {
          const me = await authAPI.me();
          setUser({ id: me.id, name: me.name, email: me.email, role: me.role });
        } catch {
          clearToken();
        }
      }
      setAuthLoading(false);
    };
    restore();
  }, []);

  const login = useCallback(
    async (email, password) => {
      const data = await authAPI.login(email, password);
      setToken(data.access_token);
      setUser({ id: data.user_id, name: data.name, email, role: data.role });
      notify?.("Bienvenido, " + data.name);
      return true;
    },
    [notify],
  );

  const logout = useCallback(async () => {
    try {
      await authAPI.logout();
    } catch {
      // ignorar errores de logout remoto
    }
    clearToken();
    setUser(null);
    notify?.("Sesión cerrada", "info");
  }, [notify]);

  return { user, setUser, authLoading, login, logout };
}
