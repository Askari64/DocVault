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

test("reject unsupported limits and malformed cursors before querying", async () => {
  for (const query of [{ limit: "10" }, { limit: "101" }, { limit: ["20"] },
    { cursor: "" }, { cursor: "invalid" }, { cursor: ["bad"] }]) {
    await request(query, 400);
  }
  assert.equal(findMany.mock.callCount(), 0);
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
  const first = await request({ mine: "true" });
  assert.equal(first.data.length, 20);
  const last = files[20];
  findMany.mock.mockImplementation(() => [files[21]]);
  await request({ mine: "true", cursor: first.pagination.nextCursor });
  const query = findMany.mock.calls.at(-1).arguments[0];
  assert.deepEqual(query.where, {
    orgId: "team", uploaderId: "me",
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
