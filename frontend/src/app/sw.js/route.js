import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";

// Generated once per production build, never per visitor.
export const dynamic = "force-static";

export async function GET() {
  const script = await readFile(process.cwd() + "/src/worker.js", "utf8");
  return new Response(script.replace("__BUILD__", randomUUID()), {
    headers: { "Content-Type": "application/javascript; charset=utf-8" },
  });
}
