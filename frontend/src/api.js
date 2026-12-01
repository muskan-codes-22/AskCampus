// API client for interacting with the backend FastAPI RAG pipeline.
import { studentSupabase, adminSupabase } from './lib/supabaseClient';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';

/**
 * Helper to obtain access token from active Supabase session and build auth headers.
 * Uses adminSupabase if on /admin route; otherwise uses studentSupabase.
 */
async function getAuthHeaders(customHeaders = {}) {
  const headers = { ...customHeaders };
  try {
    const isAdminPath =
      typeof window !== 'undefined' && window.location.pathname.startsWith('/admin');
    const primaryClient = isAdminPath ? adminSupabase : studentSupabase;
    const fallbackClient = isAdminPath ? studentSupabase : adminSupabase;

    const { data: primaryData } = await primaryClient.auth.getSession();
    let token = primaryData?.session?.access_token;

    if (!token) {
      const { data: fallbackData } = await fallbackClient.auth.getSession();
      token = fallbackData?.session?.access_token;
    }

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  } catch (err) {
    console.warn('Failed to retrieve Supabase session:', err);
  }
  return headers;
}

/**
 * Handle HTTP response status. If 401 Unauthorized is returned, signs the appropriate user out.
 */
async function checkAuthError(res, defaultErrorMsg = 'Request failed') {
  if (res.status === 401) {
    try {
      const isAdminPath =
        typeof window !== 'undefined' && window.location.pathname.startsWith('/admin');
      if (isAdminPath) {
        await adminSupabase.auth.signOut();
      } else {
        await studentSupabase.auth.signOut();
      }
    } catch (_) {}
    throw new Error('Your session has expired or is unauthorized. Please log in again.');
  }

  if (!res.ok) {
    let errorDetail = defaultErrorMsg;
    try {
      const errorJson = await res.json();
      if (errorJson.detail) {
        errorDetail = typeof errorJson.detail === 'string' ? errorJson.detail : JSON.stringify(errorJson.detail);
      }
    } catch (_) {
      errorDetail = `Server returned status ${res.status}: ${res.statusText}`;
    }
    throw new Error(errorDetail);
  }

  return res;
}

export async function fetchMe(tokenOverride = null) {
  const headers = await getAuthHeaders();
  if (tokenOverride) {
    headers['Authorization'] = `Bearer ${tokenOverride}`;
  }
  const res = await fetch(`${API_BASE}/api/me`, { headers });
  await checkAuthError(res, 'Failed to fetch user role');
  return await res.json();
}

export async function askQuestion(question, history = [], answerMode = 'auto', sessionId = 'default') {
  const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
  const res = await fetch(`${API_BASE}/api/chat`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ question, history, answer_mode: answerMode, session_id: sessionId }),
  });

  await checkAuthError(res, 'Failed to get answer from backend');
  return await res.json();
}

/**
 * Real-time SSE streaming client.
 * Calls onSources(sourcesList) as soon as retrieval finishes.
 * Calls onToken(tokenString) as each token arrives from the LLM.
 */
export async function askQuestionStream(
  question,
  history = [],
  answerMode = 'auto',
  onSources = null,
  onToken = null,
  sessionId = 'default',
  signal = null
) {
  const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
  const res = await fetch(`${API_BASE}/api/chat/stream`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      question,
      history,
      answer_mode: answerMode,
      session_id: sessionId,
    }),
    signal,
  });

  await checkAuthError(res, 'Failed to stream answer from backend');

  const reader = res.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n\n');
    buffer = lines.pop() || '';

    for (const block of lines) {
      if (!block.trim()) continue;
      const eventMatch = block.match(/^event:\s*(\w+)/m);
      const dataMatch = block.match(/^data:\s*(.*)/m);

      const event = eventMatch ? eventMatch[1] : 'message';
      const rawData = dataMatch ? dataMatch[1] : '';

      try {
        const parsed = JSON.parse(rawData);
        if (event === 'sources' && onSources) {
          onSources(parsed);
        } else if (event === 'token' && onToken) {
          onToken(parsed.delta || '');
        }
      } catch (_) {
        if (event === 'token' && onToken) {
          onToken(rawData);
        }
      }
    }
  }
}

export async function uploadFiles(files) {
  const formData = new FormData();
  files.forEach((f) => formData.append('files', f));

  const headers = await getAuthHeaders();
  const res = await fetch(`${API_BASE}/api/upload`, {
    method: 'POST',
    headers,
    body: formData,
  });

  await checkAuthError(res, 'Upload failed');
  return await res.json();
}

export async function fetchDocuments() {
  const headers = await getAuthHeaders();
  const res = await fetch(`${API_BASE}/api/documents`, { headers });
  await checkAuthError(res, 'Failed to fetch documents');
  return await res.json();
}

export async function deleteDocument(filename) {
  const headers = await getAuthHeaders();
  const res = await fetch(`${API_BASE}/api/documents/${encodeURIComponent(filename)}`, {
    method: 'DELETE',
    headers,
  });
  await checkAuthError(res, 'Failed to delete document');
  return await res.json();
}

export async function fetchHealth() {
  const res = await fetch(`${API_BASE}/api/health`);
  if (!res.ok) {
    throw new Error(`Health check failed: ${res.statusText}`);
  }
  return await res.json();
}

export async function fetchStats() {
  const headers = await getAuthHeaders();
  const res = await fetch(`${API_BASE}/api/stats`, { headers });
  await checkAuthError(res, 'Failed to fetch stats');
  return await res.json();
}

export async function fetchSessions() {
  const headers = await getAuthHeaders();
  const res = await fetch(`${API_BASE}/api/sessions`, { headers });
  await checkAuthError(res, 'Failed to fetch sessions');
  return await res.json();
}

export async function createSession(title = 'New Study Session') {
  // Do not send user_name - backend securely sets it to the authenticated user's email
  const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
  const res = await fetch(`${API_BASE}/api/sessions`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ title }),
  });
  await checkAuthError(res, 'Failed to create session');
  return await res.json();
}

export async function fetchSessionMessages(sessionId) {
  const headers = await getAuthHeaders();
  const res = await fetch(`${API_BASE}/api/sessions/${encodeURIComponent(sessionId)}/messages`, { headers });
  await checkAuthError(res, 'Failed to fetch session messages');
  return await res.json();
}

export async function deleteSession(sessionId) {
  const headers = await getAuthHeaders();
  const res = await fetch(`${API_BASE}/api/sessions/${encodeURIComponent(sessionId)}`, {
    method: 'DELETE',
    headers,
  });
  await checkAuthError(res, 'Failed to delete session');
  return await res.json();
}

export async function updateSession(sessionId, { title, tag } = {}) {
  const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
  const res = await fetch(`${API_BASE}/api/sessions/${encodeURIComponent(sessionId)}`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ title, tag }),
  });
  await checkAuthError(res, 'Failed to update session');
  return await res.json();
}
