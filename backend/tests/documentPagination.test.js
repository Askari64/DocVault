// Run with node --experimental-test-module-mocks --test tests/documentPagination.test.js
import assert from "node:assert/strict";
import { mock, test } from "node:test";

const findMany = mock.fn();
mock.module("../src/config/db.js", {
  namedExports: { prisma: { document: { findMany } } },
});
mock.module("@clerk/express", {
  namedExports: { getAuth: () => ({ orgId: "team", userId: "me" }) },
});
const { listDocuments } = await import("../src/controllers/DocumentController.js");

function request(query, expectedStatus = 200) {
  return listDocuments({ query }, {
    status(code) {
      assert.equal(code, expectedStatus);
      return this;
    },
    json(body) { return body; },
  });
}

// Every group of 10 files shares an upload timestamp.
const files = Array.from({ length: 500 }, (_, i) => ({
  id: "00000000-0000-4000-8000-" + String(500 - i).padStart(12, "0"),
  createdAt: new Date(1700000000000 - Math.floor(i / 10)),
}));

test("reject invalid limits, searches and cursors before querying", async () => {
  for (const query of [{ limit: "10" }, { limit: "101" }, { limit: ["20"] },
    { search: ["one", "two"] }, { search: "a".repeat(101) }, { search: "a\0b" },
    { cursor: "" }, { cursor: "invalid" }, { cursor: ["bad"] }]) {
    await request(query, 400);
  }
  assert.equal(findMany.mock.callCount(), 0);
});

test("filename search preserves scope and matches special characters literally", async () => {
  findMany.mock.mockImplementation(() => []);
  await request({ search: "  Q1_50%\\Final.pdf  " });
  assert.deepEqual(findMany.mock.calls.at(-1).arguments[0].where, {
    orgId: "team",
    name: { contains: "Q1\\_50\\%\\\\Final.pdf", mode: "insensitive" },
  });
  await request({ search: "   " });
  assert.deepEqual(findMany.mock.calls.at(-1).arguments[0].where, { orgId: "team" });
});

test("short and exact pages have no continuation", async () => {
  for (const count of [0, 1, 19, 20]) {
    findMany.mock.mockImplementation(() => files.slice(0, count));
    const page = await request({});
    assert.deepEqual(page.pagination, { limit: 20, hasNextPage: false, nextCursor: null });
    assert.equal(page.data.length, count);
  }
});

test("My Files continues after a deleted boundary, including tied timestamps", async () => {
  findMany.mock.mockImplementation(() => files.slice(1, 22));
  const first = await request({ mine: "true", search: "report" });
  assert.equal(first.data.length, 20);
  const last = files[20];
  findMany.mock.mockImplementation(() => [files[21]]);
  await request({ mine: "true", search: "report", cursor: first.pagination.nextCursor });
  const query = findMany.mock.calls.at(-1).arguments[0];
  assert.deepEqual(query.where, {
    orgId: "team", uploaderId: "me",
    name: { contains: "report", mode: "insensitive" },
    OR: [
      { createdAt: { lt: last.createdAt } },
      { createdAt: last.createdAt, id: { lt: last.id } },
    ],
  });
});

test("walk all 500 documents once for every supported page size", async () => {
  findMany.mock.mockImplementation(({ where, orderBy, take }) => {
    assert.equal(where.orgId, "team");
    assert.equal(where.uploaderId, undefined);
    assert.deepEqual(orderBy, [{ createdAt: "desc" }, { id: "desc" }]);
    if (!where.OR) return files.slice(0, take);
    const [older, tied] = where.OR;
    return files.filter(file =>
      file.createdAt < older.createdAt.lt ||
      (file.createdAt.getTime() === tied.createdAt.getTime() && file.id < tied.id.lt)
    ).slice(0, take);
  });

  for (const limit of ["20", "50", "100"]) {
    let cursor;
    const seen = [];
    do {
      const page = await request({ limit, cursor });
      assert.equal(page.data.length, Number(limit));
      seen.push(...page.data);
      assert.ok(seen.length <= files.length);
      cursor = page.pagination.nextCursor;
    } while (cursor);
    assert.deepEqual(seen, files);
  }
});
