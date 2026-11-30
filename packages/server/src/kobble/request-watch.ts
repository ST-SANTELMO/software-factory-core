// What the app answered when a request failed, as a test's browser sees
// it: a script run in every page before the app's own reports each fetch
// and XMLHttpRequest that answered 400 or more to the browser's console, as
// one line with a mark and the request as JSON (the reply's first part).
// The console's log files (Playwright's MCP server keeps them in the test's
// folder) carry it to the recorder, which reads it back with requestOf.

import { REPRO_BODY_MOST, type ReproRequest } from "@software-factory/core";

const MARK = "[kobble:request]";

export const REQUEST_WATCH = `(() => {
  const MARK = ${JSON.stringify(MARK)};
  const MOST = ${String(REPRO_BODY_MOST)};
  const tell = (method, url, status, body) => {
    try {
      console.error(MARK + " " + JSON.stringify({ method: String(method || "GET").toUpperCase(), url: String(url), status, body: String(body || "").slice(0, MOST) }));
    } catch {}
  };
  const fetched = window.fetch;
  if (fetched) window.fetch = async (...asked) => {
    const answer = await fetched(...asked);
    if (answer.status >= 400) {
      const first = asked[0];
      const method = (asked[1] && asked[1].method) || (first && first.method) || "GET";
      const body = await answer.clone().text().catch(() => "");
      tell(method, answer.url || (first && first.url) || first, answer.status, body);
    }
    return answer;
  };
  const open = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (method, url, ...rest) {
    this.addEventListener("loadend", () => {
      if (this.status >= 400) {
        let body = "";
        try { body = typeof this.response === "string" ? this.response : JSON.stringify(this.response); } catch {}
        tell(method, this.responseURL || url, this.status, body);
      }
    });
    return open.call(this, method, url, ...rest);
  };
})();
`;

// A console line's request, or null when the line is not one ("… [ERROR]
// [kobble:request] {…} @ http://…/watch-requests.js:4").
export function requestOf(line: string): ReproRequest | null {
  const at = line.indexOf(MARK);
  if (at === -1) return null;
  const rest = line.slice(at + MARK.length).trim();
  const end = rest.lastIndexOf("}");
  try {
    const said = JSON.parse(rest.slice(0, end + 1)) as Partial<ReproRequest>;
    if (typeof said.url !== "string" || typeof said.status !== "number")
      return null;
    return {
      method: typeof said.method === "string" ? said.method : "GET",
      url: said.url,
      status: said.status,
      body:
        typeof said.body === "string"
          ? said.body.slice(0, REPRO_BODY_MOST)
          : "",
    };
  } catch {
    return null;
  }
}

// A request line, which the console's errors leave out (the request has
// its own place).
export const isRequestLine = (line: string): boolean => line.includes(MARK);
