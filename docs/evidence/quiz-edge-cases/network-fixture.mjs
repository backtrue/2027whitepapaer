import http from "node:http";
import fs from "node:fs/promises";
import crypto from "node:crypto";
import path from "node:path";
const root = path.resolve("dist/client");
const upstream = "http://127.0.0.1:5173";
const records = [];
let attempts = 0;
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://127.0.0.1:4179");
    if (url.pathname.startsWith("/api/")) {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const body = Buffer.concat(chunks);
      const isSubmission =
        url.pathname === "/api/submissions" && req.method === "POST";
      let entry;
      if (isSubmission) {
        const input = JSON.parse(body);
        attempts++;
        entry = {
          attempt: attempts,
          submission_id: input.submission_id,
          answer_count: input.answers.length,
          payload_sha256: crypto
            .createHash("sha256")
            .update(body)
            .digest("hex"),
        };
        records.push(entry);
        if (attempts === 1) {
          entry.outcome = "connection closed before upstream";
          await fs.writeFile(
            "/tmp/quiz-edge-proxy-records.json",
            JSON.stringify(records, null, 2),
          );
          req.socket.destroy();
          return;
        }
      }
      const reply = await fetch(upstream + url.pathname + url.search, {
        method: req.method,
        headers: { "Content-Type": "application/json", Origin: upstream },
        ...(req.method === "POST" ? { body } : {}),
      });
      const result = Buffer.from(await reply.arrayBuffer());
      if (entry) {
        entry.upstream_status = reply.status;
        entry.receipt_sha256 = crypto
          .createHash("sha256")
          .update(result)
          .digest("hex");
        if (attempts === 2) {
          entry.outcome = "saved upstream; response connection closed";
          await fs.writeFile(
            "/tmp/quiz-edge-proxy-records.json",
            JSON.stringify(records, null, 2),
          );
          req.socket.destroy();
          return;
        }
        entry.outcome = "receipt returned";
        await fs.writeFile(
          "/tmp/quiz-edge-proxy-records.json",
          JSON.stringify(records, null, 2),
        );
      }
      res.writeHead(reply.status, {
        "Content-Type": reply.headers.get("content-type") || "application/json",
        "Cache-Control": "no-store",
      });
      res.end(result);
      return;
    }
    const relative = url.pathname.startsWith("/assets/")
      ? url.pathname
      : "/index.html";
    const file = path.join(root, relative);
    const data = await fs.readFile(file);
    const ext = path.extname(file);
    const type =
      {
        ".js": "application/javascript",
        ".css": "text/css",
        ".webp": "image/webp",
        ".html": "text/html",
      }[ext] || "application/octet-stream";
    res.writeHead(200, { "Content-Type": type, "Cache-Control": "no-store" });
    res.end(data);
  } catch (error) {
    res.writeHead(500, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: String(error) }));
  }
});
server.listen(4179, "127.0.0.1", () =>
  console.log("local edge-case network fixture listening on 4179"),
);
