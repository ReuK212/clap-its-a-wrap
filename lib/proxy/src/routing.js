// Model routing: rewrites the model Claude Code asks for (claude-opus-5-5,
// claude-haiku-4-5-..., ...) into an upstream catalog id (swe-2-max, ...).
//
// Rules come from routes.json, overlaid by CCP_ROUTES_FILE (a JSON file) and
// then CCP_ROUTES (inline JSON). Keys are exact ids or globs with "*"; an
// exact key beats any glob, and among globs the longest pattern wins. A rule
// whose target is "" or the id itself passes the model through unchanged.
// CCP_ROUTING=off disables routing entirely.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DEFAULT_ROUTES = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "routes.json"
);

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

export function loadRoutes(env = process.env) {
  if (/^(off|0|false)$/i.test(env.CCP_ROUTING || "")) return {};
  const routes = { ...readJson(DEFAULT_ROUTES) };
  if (env.CCP_ROUTES_FILE) Object.assign(routes, readJson(env.CCP_ROUTES_FILE));
  if (env.CCP_ROUTES) Object.assign(routes, JSON.parse(env.CCP_ROUTES));
  return routes;
}

function globToRegExp(glob) {
  const body = glob.split("*").map((s) => s.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join(".*");
  return new RegExp(`^${body}$`);
}

// Returns the upstream model id for `requested`. The "[1m]" context suffix
// Claude Code uses in model pickers is not part of any upstream id.
export function routeModel(requested, routes) {
  const model = requested.replace(/\[1m\]$/i, "");
  let target = routes[model];
  if (target === undefined) {
    const glob = Object.keys(routes)
      .filter((k) => k.includes("*") && globToRegExp(k).test(model))
      .sort((a, b) => b.length - a.length)[0];
    if (glob) target = routes[glob];
  }
  return target || model;
}
