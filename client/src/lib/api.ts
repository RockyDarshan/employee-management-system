import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api",
  withCredentials: true, // sends the httpOnly cookies with every request
  headers: { "Content-Type": "application/json" },
});

let refreshing: Promise<void> | null = null;

// On a 401, try once to refresh the session, then retry the original request.
api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as
      | (InternalAxiosRequestConfig & { _retried?: boolean })
      | undefined;
    const url = original?.url || "";
    const isAuthCall =
      url.includes("/auth/login") ||
      url.includes("/auth/refresh") ||
      url.includes("/auth/logout");

    if (
      error.response?.status === 401 &&
      original &&
      !original._retried &&
      !isAuthCall
    ) {
      original._retried = true;
      try {
        // Parallel requests share one refresh call
        refreshing =
          refreshing ??
          api
            .post("/auth/refresh")
            .then(() => undefined)
            .finally(() => {
              refreshing = null;
            });
        await refreshing;
        return api(original);
      } catch {
        // refresh failed: fall through to the login redirect
      }
    }

    if (
      error.response?.status === 401 &&
      typeof window !== "undefined" &&
      !isAuthCall
    ) {
      if (!window.location.pathname.startsWith("/login")) {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  },
);

export default api;
