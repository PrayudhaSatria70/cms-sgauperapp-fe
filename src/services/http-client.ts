import { ENV } from "@/config/env";
import { ApiClientError, type ApiEnvelope } from "@/contracts/common";

/**
 * HTTP Client yang kompatibel 1:1 dengan sga-superapp gateway-api.
 * Belum diaktifkan selama VITE_DATA_MODE === "mock".
 */
export async function gatewayRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  const url =
    typeof window !== "undefined" && window.location.hostname === "localhost"
      ? cleanPath // Gunakan Vite dev proxy (/auth, /sga-profile, /ukm-profile, /cakfest)
      : `${ENV.API_BASE_URL}${cleanPath}`;

  const token = typeof window !== "undefined" ? sessionStorage.getItem("sga_auth_token") : null;

  const res = await fetch(url, {
    ...init,
    credentials: "include",
    headers: {
      ...(init.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
  });

  if (res.status === 204) {
    return undefined as T;
  }

  const payload = (await res.json().catch(() => null)) as ApiEnvelope<T> | null;

  if (!res.ok) {
    throw new ApiClientError(
      res.status,
      payload?.message || `Permintaan gagal (${res.status})`,
      payload?.errors,
      payload?.requestId,
    );
  }

  return (payload?.data ?? payload) as T;
}
