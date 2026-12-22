import page from "./index.html";
import { controlAccess } from "./access.js";
import script from "./preview-client.js";

const files = new Map([
  ["/control", [page, "text/html"]],
  ["/control/", [page, "text/html"]],
  ["/control/client.js", [script, "text/javascript"]],
]);

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.protocol === "http:") {
      url.protocol = "https:";
      return Response.redirect(url.href, 308);
    }
    const denied = await controlAccess(request, env);
    if (denied) return denied;
    const file = files.get(url.pathname);
    if (!file) return new Response(null, { status: 404 });
    if (!["GET", "HEAD"].includes(request.method))
      return new Response(null, { status: 405 });
    return new Response(request.method === "HEAD" ? null : file[0], {
      headers: {
        "Content-Type": file[1] + "; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex, nofollow",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy":
          "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
      },
    });
  },
};
