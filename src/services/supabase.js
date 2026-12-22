/* Accès à Supabase : compte (e-mail et mot de passe) et table `ultradien_docs`. Aucune logique de fusion ici. */
import { readJSON, write } from "../lib/storage.js";

const URL_BASE = String(import.meta.env.VITE_SUPABASE_URL || "")
  .trim()
  .replace(/\/+$/, "");
const KEY = String(import.meta.env.VITE_SUPABASE_KEY || "").trim();
export const CONFIGURED = /^https?:\/\//.test(URL_BASE) && KEY.length > 20;

const SESSION_KEY = "ultradien.session";
let session = readJSON(SESSION_KEY, null);
export const account = () => session;

const fail = (message, status) => Object.assign(new Error(message), { status });

async function auth(path, body) {
  const r = await fetch(`${URL_BASE}/auth/v1/${path}`, {
    method: "POST",
    headers: { apikey: KEY, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw fail(j.error_description || j.msg || j.message || "auth", r.status);
  return j;
}

function keepSession(j) {
  session = {
    access: j.access_token,
    refresh: j.refresh_token,
    exp: Date.now() + ((j.expires_in || 3600) - 90) * 1000,
    email: (j.user && j.user.email) || (session && session.email) || "",
  };
  write(SESSION_KEY, JSON.stringify(session));
}

export function forgetSession() {
  session = null;
  write(SESSION_KEY, null);
}

export async function signIn(email, password) {
  keepSession(await auth("token?grant_type=password", { email, password }));
}

async function accessToken(force) {
  if (!session) return null;
  if (force || Date.now() > session.exp) {
    try {
      keepSession(await auth("token?grant_type=refresh_token", { refresh_token: session.refresh }));
    } catch (e) {
      if (e.status === 400 || e.status === 401) {
        forgetSession();
        e.expired = true;
      }
      throw e;
    }
  }
  return session.access;
}

async function rest(method, query, body, retried) {
  const token = await accessToken(false),
    json = body ? JSON.stringify(body) : undefined;
  const r = await fetch(`${URL_BASE}/rest/v1/ultradien_docs${query}`, {
    method,
    body: json,
    keepalive: document.hidden && !!json && json.length < 60000, // l'envoi continue quand l'appli se ferme
    headers: {
      apikey: KEY,
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates,return=representation",
    },
  });
  if (r.status === 401 && !retried) {
    await accessToken(true);
    return rest(method, query, body, true);
  }
  if (!r.ok) throw fail(`HTTP ${r.status}`, r.status);
  return r.json().catch(() => []);
}

/* Identifiants et dates seulement : la petite requête qui ouvre chaque synchro */
export const fetchHeads = () => rest("GET", "?select=id,updated_at");
export const fetchDocs = (ids) => rest("GET", `?select=id,body,updated_at&id=in.(${ids.map((id) => `"${id}"`).join(",")})`);
export const upsertDocs = (docs) => rest("POST", "?on_conflict=user_id,id&select=id,updated_at", docs);
