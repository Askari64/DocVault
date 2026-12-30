import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";
import { getCachedIsSignedIn, setCachedIsSignedIn } from "../src/utils/signedInCache.js";

import { fileURLToPath } from "node:url";
import { MemoryRouter } from "react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

let server, App, clerk;
const originalStorage = Object.getOwnPropertyDescriptor(globalThis, "sessionStorage");

before(async () => {
  // Transform the real JSX without starting an HTTP server or loading app config.
  server = await createServer({
    configFile: false,
    envDir: false,
    resolve: { alias: { "@": fileURLToPath(new URL("../src", import.meta.url)) } },
    ssr: { noExternal: ["@clerk/react"] },
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true },
    plugins: [{
      name: "route-test",
      enforce: "pre",
      resolveId(id) {
        if (id === "@clerk/react") return "\0" + id;
      },
      load(id) {
        if (id === "\0@clerk/react") return `
          export const state = {};
          export const useUser = () => state;
          export const useAuth = () => ({ ...state, orgId: "org", userId: "user" });
          export const useOrganization = () => ({ organization: { name: "PrivateOrg" } });
          export const Show = ({ when, children }) =>
            state.isLoaded && (when === "signed-in" ? state.isSignedIn === true : state.isSignedIn === false)
              ? children : null;
          export const SignUpButton = () => null;
          export const SignInButton = () => null;
          export const OrganizationSwitcher = () => null;
          export const UserButton = () => null;
        `;
      },
    }],
  });
  App = (await server.ssrLoadModule("/src/App.jsx")).default;
  clerk = (await server.ssrLoadModule("@clerk/react")).state;
});

beforeEach(() => {
  const values = new Map();
  Object.defineProperty(globalThis, "sessionStorage", {
    configurable: true,
    value: {
      getItem: key => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value),
      removeItem: key => values.delete(key),
    },
  });
});

after(async () => {
  if (originalStorage) Object.defineProperty(globalThis, "sessionStorage", originalStorage);
  else delete globalThis.sessionStorage;
  await server?.close();
});

function render(path, isLoaded, isSignedIn, { uploaderId = "user", role } = {}) {
  Object.assign(clerk, { isLoaded, isSignedIn, has: check => check.role === role });
  const client = new QueryClient();
  // Seed a fresh query to catch accidental exposure even if fetching is disabled.
  const pagination = { limit: 20, hasNextPage: false, nextCursor: null };
  client.setQueryData(["documents", "org", "all", "", 20, null], { pagination, data: [{
    id: "1", name: "private.pdf", uploaderId, size: 100,
    mimeType: "application/pdf", createdAt: "2026-01-01",
  }] });
  client.setQueryData(["documents", "org", "mine", "user", "", 20, null], { pagination, data: [{
    id: "2", name: "mine.pdf", uploaderId: "user", size: 200,
    mimeType: "application/pdf", createdAt: "2026-01-02",
  }] });
  return renderToStaticMarkup(createElement(QueryClientProvider, { client },
    createElement(MemoryRouter, { initialEntries: [path] }, createElement(App))));
}

test("both document lists offer 20, 50 and 100 rows with navigation disabled on a single page", () => {
  for (const path of ["/documents", "/my-files"]) {
    const html = render(path, true, true);
    assert.match(html, /type="search" aria-label="Search by filename"/);
    assert.match(html, /Rows per page/);
    assert.deepEqual(Array.from(html.matchAll(/<option[^>]*>(\d+)/g), match => match[1]), ["20", "50", "100"]);
    const footer = html.split('aria-label="Document pages"')[1];
    assert.match(footer, /Page 1/);
    assert.equal(footer.match(/<button[^>]*disabled/g)?.length, 2);
  }
});

test("document requests encode filename searches and forward cancellation", async t => {
  const { documentService } = await server.ssrLoadModule("/src/services/documentService.js");
  const fetchMock = t.mock.method(globalThis, "fetch", async () => Response.json({ data: [] }));
  const search = "Q&A + 50%_#1";
  const { signal } = new AbortController();
  await documentService.getDocuments("test", { mine: true, search, limit: 50, cursor: "next", signal });
  const [url, options] = fetchMock.mock.calls[0].arguments;
  const params = new URL(url, "http://localhost").searchParams;
  assert.deepEqual(Object.fromEntries(params), { mine: "true", search, limit: "50", cursor: "next" });
  assert.equal(options.signal, signal);
  await documentService.getDocuments("test", { search: "", limit: 20 });
  assert.doesNotMatch(fetchMock.mock.calls[1].arguments[0], /search=/);
});

test("only uploaders and admins see the delete action", () => {
  const action = /aria-label="Delete private.pdf"/;
  assert.match(render("/documents", true, true), action);
  assert.match(render("/documents", true, true, { uploaderId: "other", role: "org:admin" }), action);
  for (const role of ["org:member", "org:owner"]) {
    assert.doesNotMatch(render("/documents", true, true, { uploaderId: "other", role }), action);
  }
});

test("public demo only shows example files and respects session state", () => {
  const loading = render("/", false, undefined);
  assert.match(loading, /Start for free/);
  assert.match(loading, /Sign in/);
  assert.doesNotMatch(loading, /href="\/documents"/);
  const home = render("/", true, false);
  assert.match(home, /Search sample files/);
  assert.match(home, /Project brief.pdf/);
  assert.doesNotMatch(home, /private\.pdf|mine\.pdf|PrivateOrg/);
  assert.match(render("/", true, true), /Open vault/);
});

test("cache distinguishes missing, signed-in and signed-out hints", () => {
  assert.equal(getCachedIsSignedIn(), null);
  for (const value of [true, false]) {
    setCachedIsSignedIn(value);
    assert.equal(getCachedIsSignedIn(), value);
  }
});

for (const [path, heading, content] of [
  ["/documents", /Organization Documents/, /private\.pdf/],
  ["/my-files", /My Files/, /mine\.pdf/],
  ["/upload?from=vault", /Upload Document/, /type="file"/],
]) {
  for (const value of [null, "true", "false", "invalid"]) {
    test(`${path} with stored value ${value}`, () => {
      if (value !== null) sessionStorage.setItem("docvault:isSignedIn", value);
      const preview = value === "true" ? heading :
        value === "false" ? /One secure vault/ : /Verifying session/;
      for (const state of [[false, undefined], [false, true], [true, undefined]]) {
        const html = render(path, ...state);
        assert.match(html, preview);
        assert.doesNotMatch(html, /type="search"/);
        assert.doesNotMatch(html, /PrivateOrg|private\.pdf|mine\.pdf|<form|type="file"|<button|href="\/upload"/);
      }
      assert.match(render(path, true, true), content);
      const denied = render(path, true, false);
      assert.doesNotMatch(denied, /PrivateOrg|private\.pdf|mine\.pdf|type="file"|aria-busy="true"/);
    });
  }
}

test("blocked storage cannot interrupt verification, sign-in or sign-out", t => {
  const warn = t.mock.method(console, "warn", () => {});
  Object.defineProperty(globalThis, "sessionStorage", {
    configurable: true,
    get() { throw new DOMException("Blocked", "SecurityError"); },
  });
  assert.match(render("/documents", false, undefined), /Verifying session/);
  setCachedIsSignedIn(true);
  setCachedIsSignedIn(false);
  assert.equal(warn.mock.callCount(), 3);
  assert.match(render("/documents", true, true), /private\.pdf/);
  assert.doesNotMatch(render("/documents", true, false), /private\.pdf/);
});
