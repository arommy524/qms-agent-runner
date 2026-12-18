// Tiny static server for the dashboard (no dependencies).
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "dashboard");
const port = Number(process.env.PORT) || 4173;
createServer(async (req, res) => {
  try {
    const file = req.url === "/" ? "index.html" : req.url.slice(1);
    const body = await readFile(join(root, file));
    res.writeHead(200, { "content-type": file.endsWith(".html") ? "text/html" : "text/plain" });
    res.end(body);
  } catch { res.writeHead(404); res.end("not found"); }
}).listen(port, () => console.log(`QMS Agent Runner dashboard: http://localhost:${port}`));
