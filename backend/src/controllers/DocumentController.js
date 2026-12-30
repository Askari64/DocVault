import { prisma } from "../config/db.js";
import { getAuth } from "@clerk/express";
import { decodeCursor, encodeCursor } from "../helpers/documentCursor.js";

export const saveDocument = async (req, res) => {
  try {
    // Verify User and organization from clerk
    const auth = getAuth(req);

    if (!auth.userId) {
      return res.status(401).json({ error: "Unauthorised" });
    }

    if (!auth.orgId) {
      return res.status(403).json({ error: "Organization Required" });
    }

    // Get file details
    const { name, s3Key, size, mimeType } = req.body;

    // Validate all required data
    if (!name || !s3Key || !size || !mimeType) {
      return res.status(400).json({ error: "Missing required document data." });
    }

    //Security Check: Validate user is uploading to correct organization path
    if (!s3Key.startsWith(`organizations/${auth.orgId}/`)) {
      return res
        .status(403)
        .json({ error: "File key does not match your active organization." });
    }

    // All checks passed: Save data to db
    const savedDocument = await prisma.document.create({
      data: {
        name: name,
        s3Key: s3Key,
        size: size,
        mimeType: mimeType,
        orgId: auth.orgId,
        uploaderId: auth.userId,
      },
    });

    return res.status(201).json({
      message: "Document saved successfully.",
      document: savedDocument,
    });
  } catch (error) {
    console.error("Error saving document to DB:", error);
    return res.status(500).json({ error: "Failed to save document record." });
  }
};

export const listDocuments = async (req, res) => {
  try {
    // Verify User and organization from clerk
    const auth = getAuth(req);

    if (!auth.userId) {
      return res.status(401).json({ error: "Unauthorised" });
    }

    if (!auth.orgId) {
      return res.status(403).json({ error: "Organization Required" });
    }

    // Express reads ?mine=true as the string "true". Omitting it lists the whole organization.
    const { mine } = req.query;
    if (mine !== undefined && mine !== "true" && mine !== "false") {
      return res.status(400).json({ error: "mine must be true or false." });
    }

    const { limit = "20", cursor, search = "" } = req.query;
    if (typeof search !== "string" || search.length > 100 || search.includes("\0")) {
      return res.status(400).json({ error: "Use a single search term of up to 100 characters." });
    }
    if (!["20", "50", "100"].includes(limit)) {
      return res.status(400).json({ error: "Choose 20, 50 or 100 rows per page." });
    }
    const pageSize = Number(limit);
    const documentFilter = { orgId: auth.orgId };
    const term = search.trim();
    if (term) {
      // Escape PostgreSQL LIKE patterns so filename characters match literally.
      const literal = term.replace(/[\\%_]/g, "\\$&");
      documentFilter.name = { contains: literal, mode: "insensitive" };
    }

    // Filter My Files in the database so pagination will count only this user's uploads.
    if (mine === "true") {
      documentFilter.uploaderId = auth.userId;
    }

    if (cursor !== undefined) {
      const position = decodeCursor(cursor);
      if (!position) {
        return res.status(400).json({ error: "Invalid document cursor." });
      }

      // Continue after the last visible row, even if it has since been deleted.
      // For uploads at the same time, the ID breaks the tie.
      documentFilter.OR = [
        { createdAt: { lt: position.createdAt } },
        { createdAt: position.createdAt, id: { lt: position.id } },
      ];
    }

    const documents = await prisma.document.findMany({
      where: documentFilter,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: pageSize + 1,
    });

    // One extra row tells us whether Next is available without counting every file.
    const hasNextPage = documents.length > pageSize;
    let nextCursor = null;
    if (hasNextPage) {
      documents.pop();
      nextCursor = encodeCursor(documents.at(-1));
    }

    return res.status(200).json({
      status: "success",
      data: documents,
      pagination: { limit: pageSize, hasNextPage, nextCursor },
    });
  } catch (error) {
    console.error("Error fetching documents from DB:", error);
    return res.status(500).json({ error: "Failed to fetch documents from DB" });
  }
};

export const deleteDocument = async (req, res) => {
  try {
    const auth = getAuth(req);

    if (!auth.userId) return res.status(401).json({ error: "Unauthorized" });
    if (!auth.orgId)
      return res.status(403).json({ error: "Organization Required" });

    const documentId = req.params.id;

    // 1. Fetch the document to ensure it belongs to this organization
    const document = await prisma.document.findUnique({
      where: { id: documentId },
    });

    if (!document) {
      return res.status(404).json({ error: "Document not found." });
    }

    // Security Check: Prevent deleting another organization's records
    if (document.orgId !== auth.orgId) {
      return res.status(403).json({ error: "Access Denied." });
    }

    // Security Check 2: Only Uploader and Admin can delete files
    const isUploader = document.uploaderId == auth.userId;
    const isAdmin = auth.has({ role: "org:admin" });

    if (!isUploader && !isAdmin) {
      return res
        .status(403)
        .json({ error: "only uploader or admin can delete this record" });
    }

    // 2. Delete the record from Neon Database
    await prisma.document.delete({
      where: { id: documentId },
    });

    return res
      .status(200)
      .json({ message: "Database record deleted successfully." });
  } catch (error) {
    console.error("Error deleting document record:", error);
    return res.status(500).json({ error: "Failed to delete database record." });
  }
};
