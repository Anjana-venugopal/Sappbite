import axios from "axios";

const configuredApiUrl = import.meta.env.VITE_API_URL;
const apiOrigin = configuredApiUrl?.replace(/\/api\/?$/, "");

const api = axios.create({
  baseURL: apiOrigin,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json"
  }
});

// Keep the access token in memory; authentication flows can set or clear it.
let accessToken = null;

export const setApiAccessToken = (token) => {
  accessToken = typeof token === "string" && token ? token : null;
};

api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }

  return config;
});

export default api;
