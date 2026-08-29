import axios from "axios";

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

const apiBaseUrl = (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "");

const apiTimeoutMs = 15000;

const api = axios.create({
  baseURL: apiBaseUrl,
  withCredentials: true,
  timeout: apiTimeoutMs,
});

export const googleLoginUrl = `${apiBaseUrl}/auth/google`;

export async function apiRequest(path, init = {}, timeoutMs = apiTimeoutMs) {
  try {
    const response = await api.request({
      url: path,
      method: init.method || "GET",
      data: typeof init.body === "string" ? JSON.parse(init.body) : init.body,
      headers: init.headers,
      signal: init.signal,
      timeout: timeoutMs,
    });

    return response.data;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
      throw new ApiError("The API request timed out. Please make sure the backend is running.", 408);
    }
    if (error.response) {
      throw new ApiError(error.response.data?.error ?? "Something went wrong.", error.response.status);
    }
    throw new ApiError("Could not connect to the backend. Please start the API server.", 0);
  }
}

export async function getCurrentUser() {
  return apiRequest("/api/auth/me");
}

export async function logout() {
  await apiRequest("/api/auth/logout", { method: "POST" });
}

export async function fetchJobEmails(limit = 50, pageToken) {
  const params = new URLSearchParams({ limit: String(limit) });
  if (pageToken) params.set("pageToken", pageToken);
  return apiRequest(`/api/jobs/emails?${params.toString()}`, {}, 60000);
}

export async function fetchJobEmail(messageId) {
  return apiRequest(`/api/jobs/emails/${encodeURIComponent(messageId)}`, {}, 30000);
}
