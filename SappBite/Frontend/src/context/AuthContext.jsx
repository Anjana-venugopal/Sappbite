
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState
} from "react";

import api, {
  setApiAccessToken,
  clearApiAccessToken
} from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // Prevent duplicate refresh requests during React StrictMode checks.
  const restorePromiseRef = useRef(null);

  useEffect(() => {
    let active = true;

    const restoreSession = async () => {
      try {
        if (!restorePromiseRef.current) {
          restorePromiseRef.current = api
            .post("/api/auth/refresh")
            .finally(() => {
              restorePromiseRef.current = null;
            });
        }

        const response = await restorePromiseRef.current;

        if (!response.data?.success || !response.data?.token) {
          throw new Error("Session restoration failed");
        }

        if (active) {
          setApiAccessToken(response.data.token);
          setUser(response.data.user);
        }
      } catch {
        clearApiAccessToken();

        if (active) {
          setUser(null);
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    restoreSession();

    return () => {
      active = false;
    };
  }, []);

  const register = async (formData) => {
    const response = await api.post(
      "/api/auth/register",
      formData
    );

    if (response.data.success) {
      setApiAccessToken(response.data.token);
      setUser(response.data.user);
    }

    return response.data;
  };

  const login = async (formData) => {
    const response = await api.post(
      "/api/auth/login",
      formData
    );

    if (response.data.success) {
      setApiAccessToken(response.data.token);
      setUser(response.data.user);
    }

    return response.data;
  };

  const logout = async () => {
    try {
      await api.post("/api/auth/logout");
    } finally {
      clearApiAccessToken();
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        register,
        login,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
