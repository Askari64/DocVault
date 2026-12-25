import { Buffer } from "node:buffer";

export function encodeCursor(document) {
  // Save the last visible row's sort values so we can continue even if it is deleted.
  // The ID breaks ties when multiple documents have the same upload time.
  const position = document.createdAt.toISOString() + "|" + document.id;
  // Base64url keeps the cursor safe to include in a URL query parameter.
  return Buffer.from(position).toString("base64url");
}

export function decodeCursor(cursor) {
  // A normal timestamp and UUID fit in 82 encoded characters. Reject oversized input early.
  if (typeof cursor !== "string" || cursor.length > 100) return null;

  // Reverse the encoding to recover the timestamp and ID for the Prisma filter.
  const position = Buffer.from(cursor, "base64url").toString();
  const [timestamp, id] = position.split("|");
  const createdAt = new Date(timestamp);
  // Anyone can edit a cursor in the URL, so validate both fields before querying.
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
  if (!uuid.test(id) || !Number.isFinite(createdAt.getTime())) return null;

  // Buffer tolerates stray characters. Accept only the exact format we issue.
  if (encodeCursor({ createdAt, id }) !== cursor) return null;
  return { createdAt, id };
}
