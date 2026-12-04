import { useEffect, useState } from 'react';

const BASE = import.meta.env.VITE_API_URL || '';

async function getJson(path) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 2500);
  try {
    const res = await fetch(`${BASE}${path}`, { signal: ctrl.signal });
    const type = res.headers.get('content-type') || '';
    if (!res.ok || !type.includes('application/json')) {
      throw new Error(`Not JSON (${res.status})`);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

/** Fetch JSON from the FastAPI backend. Falls back to seed data if the API is down (e.g. Vercel-only deploy). */
export function useApi(path, fallback) {
  const [data, setData] = useState(fallback);
  const [fromApi, setFromApi] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getJson(path)
      .then((json) => {
        if (!cancelled) {
          setData(json);
          setFromApi(true);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setData(fallback);
          setFromApi(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [path]);

  return { data, fromApi };
}

export function useApiHealth() {
  const { fromApi } = useApi('/health', { status: 'offline' });
  return fromApi;
}

/** POST JSON with a longer timeout — Brief LLM calls can be slow. */
export async function postJson(path, body) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 12000);
  try {
    const res = await fetch(`${BASE}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
    const type = res.headers.get('content-type') || '';
    if (!res.ok || !type.includes('application/json')) {
      throw new Error(`Not JSON (${res.status})`);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

/** Ask Brief via FastAPI, then fall back to local seed retrieval if the API is down. */
export async function askBrief(question, opts = {}) {
  try {
    return await postJson('/api/brief/ask', {
      question,
      use_llm: opts.use_llm ?? true,
      use_tools: opts.use_tools ?? false,
    });
  } catch {
    const { askLocal } = await import('./briefLocal.js');
    const local = askLocal(question);
    return { ...local, mode: 'local-seed' };
  }
}
