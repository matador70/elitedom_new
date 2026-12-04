import { clientEnv } from "@/lib/env";

type HttpErrorConstructor = new (message: string, status: number) => Error;
type ErrorMessages = { offline: string; failed: string; preview?: string };

/** Shared transport; domain modules retain their own error classes and mapping. */
export async function requestJson<T>(
  path: string,
  ErrorType: HttpErrorConstructor,
  messages: ErrorMessages,
  options: RequestInit = {},
  accessToken?: string,
): Promise<T> {
  if (clientEnv.staticPreview) {
    throw new ErrorType(messages.preview ?? "Demo preview: live operations are disabled.", 0);
  }
  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json");
  if (options.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);
  let response: Response;
  try {
    response = await fetch(`${clientEnv.apiUrl}${path}`, {
      ...options, headers, credentials: "include",
    });
  } catch (error) {
    if (options.signal?.aborted) throw error;
    throw new ErrorType(messages.offline, 0);
  }
  if (!response.ok) {
    let message = messages.failed;
    try {
      const payload = (await response.json()) as {
        detail?: string | { message?: string };
        message?: string;
      };
      message = (typeof payload.detail === "string" ? payload.detail : payload.detail?.message) ?? payload.message ?? message;
    } catch {
      // Stable error when a gateway does not return JSON.
    }
    throw new ErrorType(message, response.status);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}
