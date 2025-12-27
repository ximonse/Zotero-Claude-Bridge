import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const defaultCliPath = path.resolve(__dirname, "..", "..", "pdf-search", "search_cli.py");

export async function runPdfSearch(params: Record<string, unknown>): Promise<Record<string, unknown>> {
  const paths = params.paths as string[] | undefined;
  if (!paths || paths.length === 0) {
    throw new Error("paths is required for zotero_search_pdf_local");
  }

  const pythonExe = process.env.PDF_SEARCH_PYTHON || "python";
  const cliPath = process.env.PDF_SEARCH_CLI || defaultCliPath;

  const args: string[] = [cliPath, "--paths", ...paths];

  if (typeof params.query === "string" && params.query.trim()) {
    args.push("--query", params.query);
  }
  if (typeof params.proximityTerm1 === "string" && typeof params.proximityTerm2 === "string") {
    args.push("--proximity-term1", params.proximityTerm1, "--proximity-term2", params.proximityTerm2);
  }
  if (typeof params.proximityDistance === "number") {
    args.push("--proximity-distance", String(params.proximityDistance));
  }
  if (typeof params.contextBefore === "number") {
    args.push("--context-before", String(params.contextBefore));
  }
  if (typeof params.contextAfter === "number") {
    args.push("--context-after", String(params.contextAfter));
  }
  if (typeof params.citationsText === "string" && params.citationsText.trim()) {
    args.push("--citations-text", params.citationsText);
  }
  if (params.includeZoteroHtml === true) {
    args.push("--include-zotero-html");
  }

  const child = spawn(pythonExe, args, {
    stdio: ["ignore", "pipe", "pipe"],
    env: {
      ...process.env,
      PYTHONUTF8: "1",
      PYTHONIOENCODING: "utf-8"
    }
  });
  let stdout = "";
  let stderr = "";

  child.stdout.on("data", (chunk: Buffer) => {
    stdout += chunk.toString();
  });
  child.stderr.on("data", (chunk: Buffer) => {
    stderr += chunk.toString();
  });

  const exitCode: number = await new Promise((resolve, reject) => {
    child.on("error", reject);
    child.on("close", (code: number | null) => resolve(code ?? 0));
  });

  if (exitCode !== 0) {
    throw new Error(stderr.trim() || `pdf-search exited with code ${exitCode}`);
  }

  try {
    return JSON.parse(stdout) as Record<string, unknown>;
  } catch (error) {
    throw new Error(`Failed to parse pdf-search output: ${stdout.slice(0, 500)}`);
  }
}
