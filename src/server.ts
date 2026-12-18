import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";
import { fetchGlobalMaintenanceConfig } from "./lib/useGlobalMaintenance";

function renderServerMaintenanceHtml(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>This site can’t be reached</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      background: #ffffff;
      color: #202124;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
      display: flex;
      justify-content: center;
      padding: 14vh 24px 24px;
      user-select: none;
    }
    .wrap { width: 100%; max-width: 600px; }
    svg { width: 48px; height: 48px; color: #5f6368; margin-bottom: 20px; }
    h1 { margin: 0 0 16px; font-size: 22px; font-weight: 400; color: #202124; line-height: 1.3; }
    p, li { font-size: 14px; color: #5f6368; line-height: 1.6; }
    ul { margin: 12px 0; padding-left: 20px; }
    .code { margin-top: 16px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; color: #5f6368; letter-spacing: 0.03em; }
    button {
      margin-top: 20px;
      background: #1a73e8;
      color: #fff;
      border: 0;
      border-radius: 4px;
      padding: 7px 16px;
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
    }
    button:hover { background: #1765cc; }
  </style>
</head>
<body>
  <div class="wrap">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="9" y1="15" x2="15" y2="15" />
      <line x1="9.5" y1="11.5" x2="9.51" y2="11.5" stroke-width="2" />
      <line x1="14.5" y1="11.5" x2="14.51" y2="11.5" stroke-width="2" />
    </svg>
    <h1>This site can&rsquo;t be reached</h1>
    <p>The server is temporarily unable to service your request due to maintenance downtime or capacity problems. Please try again later.</p>
    <ul>
      <li>Try reloading the page in a few minutes</li>
      <li>Checking the network connection</li>
    </ul>
    <div class="code">ERR_SERVICE_UNAVAILABLE (HTTP 503)</div>
    <button type="button" onclick="window.location.reload()">Reload</button>
  </div>
</body>
</html>`;
}

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    try {
      const url = new URL(request.url);
      const path = url.pathname;
      const isExempt =
        path.startsWith("/server-maintenance-8660144040") ||
        path.startsWith("/assets/") ||
        path === "/favicon.png";

      if (!isExempt) {
        const config = await fetchGlobalMaintenanceConfig();
        if (config.enabled) {
          return new Response(renderServerMaintenanceHtml(), {
            status: 503,
            headers: {
              "content-type": "text/html; charset=utf-8",
              "cache-control": "no-store, no-cache, must-revalidate",
            },
          });
        }
      }

      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      return await normalizeCatastrophicSsrResponse(response);
    } catch (error) {
      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
  },
};
