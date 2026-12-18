export type DataMode = "mock" | "api";

const rawMode = (import.meta.env.VITE_DATA_MODE || "mock").toLowerCase();

export const ENV = {
  DATA_MODE: (rawMode === "api" ? "api" : "mock") as DataMode,
  API_BASE_URL: (import.meta.env.VITE_API_BASE_URL || "http://localhost:8787").replace(/\/+$/, ""),
} as const;
