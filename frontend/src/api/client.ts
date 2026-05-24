export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
    // Fix prototype chain for ES5 target — required for instanceof to work correctly
    // when TypeScript compiles class extends Error to ES5.
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export async function apiFetch<T>(input: RequestInfo, init?: RequestInit): Promise<T> {
  const res = await fetch(input, init);
  if (res.status === 204) return undefined as T;
  let body: any = null;
  try {
    body = await res.json();
  } catch {
    /* non-JSON body */
  }
  if (!res.ok) {
    const err = body?.error ?? { code: 'UNKNOWN', message: 'Unexpected error' };
    throw new ApiError(res.status, err.code, err.message, err.details);
  }
  return body as T;
}
