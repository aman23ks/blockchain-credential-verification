// Minimal static server for the web client: npm run frontend
const http = require("http");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..", "frontend");
const port = process.env.PORT || 5173;
const types = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css" };

/**
 * Maps a request URL to a file inside `frontend/`.
 * Returns null for anything that must not be served: malformed URL encoding,
 * paths that escape the folder, directories and missing files.
 */
function resolveFile(url) {
  let urlPath;
  try {
    urlPath = decodeURIComponent(url.split("?")[0]);
  } catch {
    return null; // e.g. "/%": decodeURIComponent throws on invalid escapes
  }
  const file = path.join(root, urlPath === "/" ? "index.html" : urlPath);
  if (!file.startsWith(root + path.sep)) return null;
  try {
    return fs.statSync(file).isFile() ? file : null;
  } catch {
    return null;
  }
}

http
  .createServer((req, res) => {
    const file = resolveFile(req.url);
    if (!file) {
      res.writeHead(404).end("Not found");
      return;
    }
    // No caching, so a new deployment.json is picked up on reload.
    res.writeHead(200, { "Content-Type": types[path.extname(file)] || "application/octet-stream", "Cache-Control": "no-store" });
    fs.createReadStream(file)
      .on("error", () => res.destroy())
      .pipe(res);
  })
  .listen(port, () => console.log(`Frontend at http://localhost:${port}`));
