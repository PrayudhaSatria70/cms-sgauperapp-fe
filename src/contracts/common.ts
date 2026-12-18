import { z } from "zod";
import { uuidv7 } from "uuidv7";

export type ServicesAccessMap = Record<string, Record<string, string[]>>;

export interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  statusCode: number;
  data?: T;
  errors?: unknown;
  requestId?: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedData<T> {
  items: T[];
  pagination: PaginationMeta;
}

export const uuidV7Schema = () =>
  z.string().uuid({ message: "Harus berupa UUID yang valid" });

export const newId = (): string => uuidv7();

export class ApiClientError extends Error {
  statusCode: number;
  requestId?: string;
  errors?: unknown;

  constructor(statusCode: number, message: string, errors?: unknown, requestId?: string) {
    super(message);
    this.name = "ApiClientError";
    this.statusCode = statusCode;
    this.errors = errors;
    this.requestId = requestId;
  }
}
