"use client";

import { useCallback, useEffect, useState } from "react";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly fields: Record<string, string> = {},
  ) {
    super(message);
  }
}

interface ValidationItem { loc: (string | number)[]; msg: string }

export async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError("Cannot reach the server. Check your connection and try again.", 0);
  }

  if (response.ok) {
    return (response.status === 204 ? undefined : await response.json()) as T;
  }

  if (response.status === 401 && path !== "/auth/login") {
    window.location.assign("/login");
  }

  const detail: unknown = (await response.json().catch(() => null))?.detail;
  if (Array.isArray(detail)) {
    const fields: Record<string, string> = {};
    for (const item of detail as ValidationItem[]) {
      fields[String(item.loc.at(-1))] = item.msg.replace(/^Value error, /, "");
    }
    throw new ApiError("Check the highlighted fields.", response.status, fields);
  }
  throw new ApiError(
    typeof detail === "string" ? detail : "Something went wrong. Please try again.",
    response.status,
  );
}

export function useApi<T>(path: string) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState<ApiError>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    api<T>(path).then(
      (result) => {
        if (cancelled) return;
        setData(result);
        setError(undefined);
      },
      (reason: ApiError) => !cancelled && setError(reason),
    );
    return () => {
      cancelled = true;
    };
  }, [path, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { data, error, setData, retry };
}
