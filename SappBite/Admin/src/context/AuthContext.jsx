
import {
  createContext,
  useContext,
  useEffect,
  useState
} from "react";

import api, { setAccessToken } from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const restoreSession = async () => {
      try {
        const response = await api.post("/api/auth/refresh");

        if (!response.data.success) {
          throw new Error("Session restoration failed");
        }

        setAccessToken(response.data.token);

        if (active) {
          setUser(response.data.user);
        }
      } catch {
        setAccessToken(null);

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

  const login = async (email, password) => {
    const response = await api.post("/api/auth/login", {
      email,
      password
    });

    if (!response.data.success) {
      throw new Error(response.data.message || "Login failed");
    }

    setAccessToken(response.data.token);

    // Verify admin privileges using the authenticated user endpoint.
    const userResponse = await api.get("/api/auth/me");
    const loggedInUser = userResponse.data.user;

    if (!loggedInUser?.isAdmin) {
      setAccessToken(null);
      throw new Error("Access denied. Admin account required.");
    }

    setUser(loggedInUser);

    return loggedInUser;
  };

  const logout = async () => {
    try {
      await api.post("/api/auth/logout");
    } finally {
      setAccessToken(null);
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{ user, isLoading, login, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
