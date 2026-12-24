import { createContext, useContext, useState } from "react";
import api, { setApiAccessToken } from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);

  const register = async (formData) => {
    const response = await api.post("/api/auth/register", formData);

    if (response.data.success) {
      setApiAccessToken(response.data.token);
      setUser(response.data.user);
    }

    return response.data;
  };

  const login = async (formData) => {
    const response = await api.post("/api/auth/login", formData);

    if (response.data.success) {
      setApiAccessToken(response.data.token);
      setUser(response.data.user);
    }

    return response.data;
  };

  const logout = () => {
    setApiAccessToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{ user, register, login, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}