import { PcfHostAction } from "./types";

export function parseJsonSafe<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw || !raw.trim()) {
    return fallback;
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (parsed === null || parsed === undefined) {
      return fallback;
    }
    return parsed as T;
  } catch {
    return fallback;
  }
}

export function createHostAction<T>(actionType: string, payload: T): PcfHostAction<T> {
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return {
    actionId: `${actionType}-${Date.now()}-${rand}`,
    actionType,
    timestamp: new Date().toISOString(),
    payload,
  };
}

export function nonEmptyText(raw: string | null | undefined, fallback: string): string {
  const trimmed = (raw ?? "").trim();
  return trimmed.length > 0 ? trimmed : fallback;
}
