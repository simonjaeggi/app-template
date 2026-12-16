// `pnpm openapi:export`: writes the public v1 spec to openapi/v1.json. Commit it: CI fails if it's out of date, and
// compares it with main to catch breaking changes. Other apps generate their typed clients from it.
import { mkdir, writeFile } from "node:fs/promises";
import { v1Spec } from "../src/server/app.ts";

await mkdir("openapi", { recursive: true });
await writeFile("openapi/v1.json", `${JSON.stringify(v1Spec(), null, 2)}\n`);
console.log("Wrote openapi/v1.json");
