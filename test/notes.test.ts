import { readFile } from "node:fs/promises";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp, v1Spec } from "../src/server/app.ts";
import { openPglite } from "../src/server/db/client.ts";
import { normaliseTitle } from "../src/server/features/notes/logic.ts";

// Each test gets a fresh in-memory Postgres (PGlite) with all migrations applied, and calls the app without a port.

let app: ReturnType<typeof createApp>;
beforeEach(async () => {
  app = createApp(await openPglite());
});

const post = (path: string, body: unknown) =>
  app.request(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

describe("logic", () => {
  it("collapses whitespace in titles", () => {
    expect(normaliseTitle("  Buy \n  milk  ")).toBe("Buy milk");
  });
});

describe("internal notes routes", () => {
  it("creates notes and lists them newest first", async () => {
    expect((await post("/api/notes", { title: "  First  " })).status).toBe(201);
    const second = await post("/api/notes", { title: "Second", body: "Text\r\n" });
    expect(await second.json()).toMatchObject({ title: "Second", body: "Text" });

    const res = await app.request("/api/notes");
    const { notes } = (await res.json()) as { notes: { title: string }[] };
    expect(notes.map((n) => n.title)).toEqual(["Second", "First"]);
  });

  it("answers invalid input with a 400 in the error shape", async () => {
    const res = await post("/api/notes", { title: "   " });
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({
      error: "Give the note a title.",
      issues: [{ path: ["title"], message: "Give the note a title." }],
    });
    expect(((await (await post("/api/notes", {})).json()) as { error: string }).error).toBe("Give the note a title.");
  });

  it("removes a note once", async () => {
    const { id } = (await (await post("/api/notes", { title: "Gone soon" })).json()) as { id: number };
    expect((await app.request(`/api/notes/${id}`, { method: "DELETE" })).status).toBe(204);
    expect((await app.request(`/api/notes/${id}`, { method: "DELETE" })).status).toBe(404);
    expect((await app.request("/api/notes/abc", { method: "DELETE" })).status).toBe(400);
    expect(await (await app.request("/api/notes")).json()).toEqual({ notes: [] });
  });

  it("answers unknown API paths with a JSON 404", async () => {
    const res = await app.request("/api/nope");
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "Not found." });
  });
});

describe("public v1", () => {
  it("lists notes", async () => {
    await post("/api/notes", { title: "Shared" });
    const { notes } = (await (await app.request("/api/v1/notes")).json()) as { notes: { title: string }[] };
    expect(notes.map((n) => n.title)).toEqual(["Shared"]);
  });

  it("serves its spec and docs", async () => {
    const spec = (await (await app.request("http://localhost/api/v1/openapi.json")).json()) as { paths: object };
    expect(Object.keys(spec.paths)).toEqual(["/notes"]);
    expect((await app.request("/api/v1/docs")).status).toBe(200);
  });

  it("matches the committed openapi/v1.json (run pnpm openapi:export)", async () => {
    expect(JSON.parse(await readFile("openapi/v1.json", "utf8"))).toEqual(v1Spec());
  });
});
