/**
 * enVivo 360° — Secure encrypted GitHub vault
 * Secrets required: GITHUB_TOKEN, APP_KEY
 * Plain variables: ALLOWED_ORIGIN, GITHUB_OWNER, GITHUB_REPO, GITHUB_BRANCH
 */
const DEFAULT_OWNER = "carlosmarcenaro64-cell";
const DEFAULT_REPO = "envivo";
const DEFAULT_BRANCH = "main";

function json(data, status = 200, cors = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...cors }
  });
}
function corsHeaders(origin, env) {
  const allowed = env.ALLOWED_ORIGIN || "https://carlosmarcenaro64-cell.github.io";
  if (origin && origin !== allowed) return {};
  return {
    "Access-Control-Allow-Origin": origin || allowed,
    "Access-Control-Allow-Methods": "GET, PUT, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, X-App-Key",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin"
  };
}
function validPath(path) {
  return typeof path === "string" &&
    /^historial\/\d{4}\/\d{2}\/\d{4}-\d{2}-\d{2}_[a-zA-Z0-9-]{8,50}\/(?:resumen|barra-\d{2})\.enc\.json$/.test(path) &&
    !path.split("/").includes("..");
}
function toBase64(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}
function fromBase64(base64) {
  const binary = atob(base64.replace(/\s/g, ""));
  const bytes = Uint8Array.from(binary, c => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}
async function githubFetch(url, env, init = {}) {
  const response = await fetch(url, {
    ...init,
    headers: {
      "Authorization": `Bearer ${env.GITHUB_TOKEN}`,
      "Accept": "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "enVivo-360-Encrypted-Backup",
      ...(init.headers || {})
    }
  });
  return response;
}
function repoConfig(env) {
  const owner = env.GITHUB_OWNER || DEFAULT_OWNER;
  const repo = env.GITHUB_REPO || DEFAULT_REPO;
  const branch = env.GITHUB_BRANCH || DEFAULT_BRANCH;
  return { owner, repo, branch, root: `https://api.github.com/repos/${owner}/${repo}` };
}
async function getGithubFile(path, env) {
  const cfg = repoConfig(env);
  const encodedPath = path.split("/").map(encodeURIComponent).join("/");
  const response = await githubFetch(`${cfg.root}/contents/${encodedPath}?ref=${encodeURIComponent(cfg.branch)}`, env);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`GitHub GET falló (${response.status}): ${await response.text()}`);
  const file = await response.json();
  return { sha: file.sha, content: fromBase64(file.content || "") };
}
async function putGithubFile(path, content, env) {
  const cfg = repoConfig(env);
  const existing = await getGithubFile(path, env);
  const encodedPath = path.split("/").map(encodeURIComponent).join("/");
  const payload = {
    message: `Respaldo cifrado enVivo 360°: ${path.split("/").slice(-1)[0]}`,
    content: toBase64(content),
    branch: cfg.branch
  };
  if (existing?.sha) payload.sha = existing.sha;
  const response = await githubFetch(`${cfg.root}/contents/${encodedPath}`, env, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  if (!response.ok) throw new Error(`GitHub PUT falló (${response.status}): ${await response.text()}`);
  const result = await response.json();
  return { saved: true, path, commit: result.commit?.sha || null };
}
async function getTree(env) {
  const cfg = repoConfig(env);
  const refResponse = await githubFetch(`${cfg.root}/git/ref/heads/${encodeURIComponent(cfg.branch)}`, env);
  if (!refResponse.ok) throw new Error(`No se pudo consultar la rama (${refResponse.status}).`);
  const ref = await refResponse.json();
  const commitResponse = await githubFetch(`${cfg.root}/git/commits/${ref.object.sha}`, env);
  if (!commitResponse.ok) throw new Error(`No se pudo consultar el commit (${commitResponse.status}).`);
  const commit = await commitResponse.json();
  const treeResponse = await githubFetch(`${cfg.root}/git/trees/${commit.tree.sha}?recursive=1`, env);
  if (!treeResponse.ok) throw new Error(`No se pudo consultar el historial (${treeResponse.status}).`);
  const tree = await treeResponse.json();
  return (tree.tree || []).filter(item => item.type === "blob" && item.path.startsWith("historial/") && item.path.endsWith(".enc.json")).map(item => item.path);
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin");
    const cors = corsHeaders(origin, env);
    if (origin && !cors["Access-Control-Allow-Origin"]) return json({ error: "Origen no autorizado." }, 403);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    const url = new URL(request.url);
    if (!["GET", "PUT"].includes(request.method)) return json({ error: "Método no permitido." }, 405, cors);
    if (!env.GITHUB_TOKEN || !env.APP_KEY) return json({ error: "Faltan secretos GITHUB_TOKEN o APP_KEY en Cloudflare." }, 500, cors);
    if (request.headers.get("X-App-Key") !== env.APP_KEY) return json({ error: "Clave de acceso incorrecta." }, 401, cors);
    try {
      if (url.pathname === "/api/health" && request.method === "GET") {
        return json({ ok: true, service: "enVivo 360° encrypted vault" }, 200, cors);
      }
      if (url.pathname === "/api/tree" && request.method === "GET") {
        const paths = await getTree(env);
        return json({ paths }, 200, cors);
      }
      if (url.pathname === "/api/file" && request.method === "GET") {
        const path = url.searchParams.get("path") || "";
        if (!validPath(path)) return json({ error: "Ruta de archivo no válida." }, 400, cors);
        const file = await getGithubFile(path, env);
        if (!file) return json({ error: "Archivo no encontrado." }, 404, cors);
        return json({ path, content: file.content }, 200, cors);
      }
      if (url.pathname === "/api/file" && request.method === "PUT") {
        const body = await request.json();
        const path = body.path || "";
        const content = body.content;
        if (!validPath(path)) return json({ error: "Ruta de archivo no válida." }, 400, cors);
        if (typeof content !== "string" || content.length > 2_500_000) return json({ error: "Contenido no válido o demasiado grande." }, 400, cors);
        let envelope;
        try { envelope = JSON.parse(content); } catch { return json({ error: "El contenido no es JSON cifrado." }, 400, cors); }
        if (envelope.version !== 1 || envelope.algorithm !== "AES-256-GCM" || !envelope.ciphertext || !envelope.salt || !envelope.iv) {
          return json({ error: "El archivo no contiene un sobre cifrado válido." }, 400, cors);
        }
        const result = await putGithubFile(path, content, env);
        return json(result, 200, cors);
      }
      return json({ error: "Ruta no encontrada." }, 404, cors);
    } catch (error) {
      return json({ error: error.message || "Error interno del Worker." }, 500, cors);
    }
  }
};
