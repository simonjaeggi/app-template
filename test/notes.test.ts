import { readFile } from "node:fs/promises";
import { createAuth } from "@bottomstearablesesameremover/auth";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp, v1Spec } from "../src/server/app.ts";
import { type Db, openPglite } from "../src/server/db/client.ts";
import { account, user } from "../src/server/db/schema.ts";
import { normaliseTitle } from "../src/server/features/notes/logic.ts";

// Each test gets a fresh in-memory Postgres (PGlite) with all migrations applied, and calls the app without a port.
// People sign in the development way: an emailed code, caught here instead of printed.

const ORIGIN = "http://localhost";
const env = { NODE_ENV: "test", BETTER_AUTH_URL: ORIGIN, BETTER_AUTH_SECRET: "test-secret-that-is-long-enough-123456" };

let app: ReturnType<typeof createApp>;
let db: Db;
const codes = new Map<string, string>();
beforeEach(async () => {
  db = await openPglite();
  const auth = createAuth({ db, env, sendCode: (email, code) => void codes.set(email, code) });
  app = createApp({ db, auth, env: { ...env, ...provider, API_AUDIENCE: "app-project" } });
});
afterEach(() => vi.unstubAllGlobals());

const send = (path: string, method: string, body: unknown, cookie = "") =>
  app.request(path, {
    method,
    headers: { "content-type": "application/json", origin: ORIGIN, cookie },
    body: JSON.stringify(body),
  });

/** Signs in with an emailed code; resolves to the session cookie. */
async function signIn(email: string): Promise<string> {
  await send("/api/auth/email-otp/send-verification-otp", "POST", { email, type: "sign-in" });
  const res = await send("/api/auth/sign-in/email-otp", "POST", { email, otp: codes.get(email) });
  expect(res.status).toBe(200);
  return res.headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .join("; ");
}

describe("logic", () => {
  it("collapses whitespace in titles", () => {
    expect(normaliseTitle("  Buy \n  milk  ")).toBe("Buy milk");
  });
});

describe("signing in", () => {
  it("tells the pages who's signed in and how to sign in", async () => {
    expect(await (await app.request("/api/session")).json()).toEqual({
      user: null,
      signIn: { sso: { name: "ZITADEL" }, emailCode: true },
    });
    const cookie = await signIn("ann@x.ch");
    const { user } = (await (await app.request("/api/session", { headers: { cookie } })).json()) as {
      user: { email: string };
    };
    expect(user.email).toBe("ann@x.ch");
  });

  it("keeps everything else under /api for signed-in people", async () => {
    const res = await app.request("/api/notes");
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: "Sign in first." });
    expect((await send("/api/notes", "POST", { title: "x" })).status).toBe(401);
  });
});

describe("internal notes routes", () => {
  let cookie: string;
  beforeEach(async () => {
    cookie = await signIn("ann@x.ch");
  });
  const post = (body: unknown) => send("/api/notes", "POST", body, cookie);

  it("creates notes and lists them newest first", async () => {
    expect((await post({ title: "  First  " })).status).toBe(201);
    const second = await post({ title: "Second", body: "Text\r\n" });
    expect(await second.json()).toMatchObject({ title: "Second", body: "Text" });

    const res = await app.request("/api/notes", { headers: { cookie } });
    const { notes } = (await res.json()) as { notes: { title: string }[] };
    expect(notes.map((n) => n.title)).toEqual(["Second", "First"]);
  });

  it("answers invalid input with a 400 in the error shape", async () => {
    const res = await post({ title: "   " });
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({
      error: "Give the note a title.",
      issues: [{ path: ["title"], message: "Give the note a title." }],
    });
    expect(((await (await post({})).json()) as { error: string }).error).toBe("Give the note a title.");
  });

  it("removes a note once", async () => {
    const { id } = (await (await post({ title: "Gone soon" })).json()) as { id: number };
    const del = (path: string) => app.request(path, { method: "DELETE", headers: { cookie, origin: ORIGIN } });
    expect((await del(`/api/notes/${id}`)).status).toBe(204);
    expect((await del(`/api/notes/${id}`)).status).toBe(404);
    expect((await del("/api/notes/abc")).status).toBe(400);
    expect(await (await app.request("/api/notes", { headers: { cookie } })).json()).toEqual({ notes: [] });
  });

  it("shows each person only their own notes", async () => {
    const { id } = (await (await post({ title: "Ann's" })).json()) as { id: number };
    const bob = await signIn("bob@x.ch");
    expect(await (await app.request("/api/notes", { headers: { cookie: bob } })).json()).toEqual({ notes: [] });
    expect((await app.request(`/api/notes/${id}`, { method: "DELETE", headers: { cookie: bob } })).status).toBe(404);
    const { notes } = (await (await app.request("/api/notes", { headers: { cookie } })).json()) as { notes: unknown[] };
    expect(notes).toHaveLength(1);
  });

  it("answers unknown API paths with a JSON 404", async () => {
    const res = await app.request("/api/nope", { headers: { cookie } });
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "Not found." });
  });
});

// The provider, faked: its discovery document and its answer about tokens (introspection).
const provider = { OIDC_ISSUER: "https://id.example.com", OIDC_CLIENT_ID: "app", OIDC_CLIENT_SECRET: "s3cret" };
function fakeProvider(tokens: Record<string, string>) {
  vi.stubGlobal("fetch", async (url: string | URL | Request, init?: RequestInit) => {
    const u = String(url instanceof Request ? url.url : url);
    if (u.endsWith("/.well-known/openid-configuration"))
      return Response.json({
        userinfo_endpoint: `${provider.OIDC_ISSUER}/userinfo`,
        introspection_endpoint: `${provider.OIDC_ISSUER}/introspect`,
      });
    if (u === `${provider.OIDC_ISSUER}/introspect`) {
      const sub = tokens[new URLSearchParams(String(init?.body)).get("token") ?? ""];
      return Response.json(sub ? { active: true, sub, aud: ["app-project"] } : { active: false });
    }
    return new Response("unexpected", { status: 500 });
  });
}

describe("public v1", () => {
  it("needs a token", async () => {
    fakeProvider({});
    const res = await app.request("/api/v1/notes");
    expect(res.status).toBe(401);
    expect(res.headers.get("www-authenticate")).toBe("Bearer");
    expect((await app.request("/api/v1/notes", { headers: { authorization: "Bearer nope" } })).status).toBe(401);
  });

  it("lists the notes of the token's owner", async () => {
    const cookie = await signIn("ann@x.ch");
    await send("/api/notes", "POST", { title: "Ann's note" }, cookie);
    // Ann's single sign-on account: what a ZITADEL sign-in would have stored
    const [ann] = await db.select().from(user);
    await db
      .insert(account)
      .values({ id: "acc-ann", userId: ann?.id ?? "", providerId: "zitadel", accountId: "sub-ann" });
    fakeProvider({ "ann-token": "sub-ann" });
    const res = await app.request("/api/v1/notes", { headers: { authorization: "Bearer ann-token" } });
    expect(((await res.json()) as { notes: { title: string }[] }).notes.map((n) => n.title)).toEqual(["Ann's note"]);
  });

  it("lists nothing for someone who never signed in here", async () => {
    // a stranger's token: valid, but they never signed in here
    fakeProvider({ "stranger-token": "sub-stranger" });
    const res = await app.request("/api/v1/notes", { headers: { authorization: "Bearer stranger-token" } });
    expect(await res.json()).toEqual({ notes: [] });
  });

  it("lets pages of other origins ask, and read a refusal", async () => {
    fakeProvider({});
    const headers = { origin: "https://other.example" };
    const refused = await app.request("/api/v1/notes", { headers });
    expect(refused.status).toBe(401);
    expect(refused.headers.get("access-control-allow-origin")).toBe("*");
    const preflight = await app.request("/api/v1/notes", {
      method: "OPTIONS",
      headers: {
        ...headers,
        "access-control-request-method": "GET",
        "access-control-request-headers": "authorization",
      },
    });
    expect(preflight.status).toBe(204);
    expect(preflight.headers.get("access-control-allow-headers")?.toLowerCase()).toContain("authorization");
  });

  it("serves its spec and docs without a token", async () => {
    const spec = (await (await app.request("http://localhost/api/v1/openapi.json")).json()) as {
      paths: object;
      components: { securitySchemes: object };
    };
    expect(Object.keys(spec.paths)).toEqual(["/notes"]);
    expect(Object.keys(spec.components.securitySchemes)).toEqual(["bearer"]);
    expect((await app.request("/api/v1/docs")).status).toBe(200);
  });

  it("matches the committed openapi/v1.json (run pnpm openapi:export)", async () => {
    expect(JSON.parse(await readFile("openapi/v1.json", "utf8"))).toEqual(v1Spec());
  });
});
