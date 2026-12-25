-- CreateIndex
CREATE INDEX "Document_orgId_createdAt_id_idx" ON "Document"("orgId", "createdAt", "id");

-- CreateIndex
CREATE INDEX "Document_orgId_uploaderId_createdAt_id_idx" ON "Document"("orgId", "uploaderId", "createdAt", "id");
