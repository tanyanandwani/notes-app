import type { ApiError } from "../types/note";

// A typed error so components can distinguish "validation failed with these
// field messages" from "network is down" from "server exploded", and show
// the right message/UI for each rather than one generic "Something went wrong".
export class ApiRequestError extends Error {
  code: string;
  details?: Record<string, string[]>;
  status: number;

  constructor(status: number, body: ApiError) {
    super(body.error.message);
    this.status = status;
    this.code = body.error.code;
    this.details = body.error.details;
  }
}

const BASE_URL = "/api";

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      ...options,
      headers: { "Content-Type": "application/json", ...options.headers },
    });
  } catch {
    // fetch() itself throws on network failure (offline, DNS, CORS) —
    // this is distinct from the server responding with an error status.
    throw new Error("NETWORK_ERROR");
  }

  if (res.status === 204) {
    return undefined as T;
  }

  const body = await res.json();

  if (!res.ok) {
    throw new ApiRequestError(res.status, body as ApiError);
  }

  return body as T;
}
