
import axios from "axios";

const configuredApiUrl = import.meta.env.VITE_API_URL;
const apiOrigin = configuredApiUrl?.replace(/\/api\/?$/, "");

const api = axios.create({
  baseURL: apiOrigin,
  withCredentials: true,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json"
  }
});

const refreshApi = axios.create({
  baseURL: apiOrigin,
  withCredentials: true,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json"
  }
});

// Access tokens remain in memory only.
let accessToken = null;
let refreshPromise = null;

export const setApiAccessToken = (token) => {
  accessToken =
    typeof token === "string" && token ? token : null;
};

export const clearApiAccessToken = () => {
  accessToken = null;
};

api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (
      error.response?.status !== 401 ||
      !originalRequest ||
      originalRequest._retry ||
      originalRequest.url?.includes("/api/auth/login") ||
      originalRequest.url?.includes("/api/auth/register") ||
      originalRequest.url?.includes("/api/auth/refresh") ||
      originalRequest.url?.includes("/api/auth/logout")
    ) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      if (!refreshPromise) {
        refreshPromise = refreshApi
          .post("/api/auth/refresh")
          .then((response) => {
            const token = response.data?.token;

            if (!token) {
              throw new Error("Refresh response did not contain an access token");
            }

            setApiAccessToken(token);
            return token;
          })
          .finally(() => {
            refreshPromise = null;
          });
      }

      const newToken = await refreshPromise;

      originalRequest.headers = originalRequest.headers || {};
      originalRequest.headers.Authorization = `Bearer ${newToken}`;

      return api(originalRequest);
    } catch (refreshError) {
      clearApiAccessToken();
      return Promise.reject(refreshError);
    }
  }
);

export default api;
