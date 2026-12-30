import { useEffect, useRef, useState } from "react";
import { useAuth, useOrganization } from "@clerk/react";
import { useDocuments } from "../hooks/useDocuments";
import { useDocumentDownload } from "@/hooks/useDocumentDownload";
import { useDocumentDelete } from "@/hooks/useDocumentDelete";
import { Link } from "react-router";
import {
  Search,
  X,
  FileText,
  Download,
  Trash2,
  Plus,
  FolderOpen,
  Loader2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import formatDate from "@/utils/formatDates";
import formatBytes from "@/utils/formatBytes";

// Shadcn UI Imports
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";

export default function DocumentList({ mine = false }) {
  const { orgId, userId } = useAuth();
  // Changing the workspace, user or view starts a fresh cursor history.
  return <DocumentPage key={`${orgId}:${userId}:${mine}`} mine={mine} />;
}

function DocumentPage({ mine }) {
  const { orgId, userId, has } = useAuth();
  const { organization } = useOrganization();

  const [limit, setLimit] = useState(20);
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");
  const searchRef = useRef(null);
  // Each entry is the starting cursor for one page. Page 1 has no cursor.
  const [cursorHistory, setCursorHistory] = useState([null]);
  const cursor = cursorHistory.at(-1);
  const pageNumber = cursorHistory.length;
  const { data, isLoading, isFetching, isError, error, refetch } =
    useDocuments({ mine, search, limit, cursor });
  const documents = data?.data;
  const pagination = data?.pagination;
  const downloadMutation = useDocumentDownload();
  const deleteMutation = useDocumentDelete();

  useEffect(() => {
    const term = input.trim();
    if (term === search) return;

    // Apply the new filter and its first cursor together.
    const timer = setTimeout(() => {
      setSearch(term);
      setCursorHistory([null]);
    }, term ? 300 : 0);
    return () => clearTimeout(timer);
  }, [input, search]);

  function changePage(history) {
    setCursorHistory(history);
    window.scrollTo(0, 0);
  }

  // If deletion emptied a later page, step back to the last available page.
  if (pageNumber > 1 && documents?.length === 0 && !isFetching && !isError) {
    setCursorHistory(cursorHistory.slice(0, -1));
    return null;
  }

  const handleDownload = (s3Key, name, id) =>
    downloadMutation.mutate({
      s3Key: s3Key,
      fileName: name,
      id: id, // We pass the ID just for the loading UI logic
    });

const handleDelete = (id, s3Key, name) => {
    if (window.confirm(`Are you sure you want to permanently delete "${name}"?`)) {
      deleteMutation.mutate({ id, s3Key }); 
    }
  };

  // 1. Handle "No Organization Selected" state
  if (!orgId) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-gray-500">
        <FolderOpen className="w-12 h-12 mb-4 text-gray-300" />
        <h2 className="text-lg font-medium">
          Please select an organization to view your documents.
        </h2>
      </div>
    );
  }

  let results;
  if (isLoading) {
    results = (
      <div className="flex flex-col items-center justify-center py-12 text-gray-500">
        <Loader2 className="w-8 h-8 mb-4 animate-spin text-blue-500" />
        <p role="status" className="text-sm font-medium">
          {search ? "Searching files…" : "Loading your secure workspace..."}
        </p>
      </div>
    );
  } else if (isError) {
    results = (
      <div className="max-w-3xl mx-auto mt-10 flex items-start p-4 bg-red-50 border border-red-200 rounded-xl text-red-700">
        <AlertCircle className="w-5 h-5 mr-3 shrink-0 mt-0.5" />
        <div>
          <h3 className="font-semibold">Error loading documents</h3>
          <p className="text-sm mt-1 text-red-600">{error.message}</p>
          <Button variant="outline" className="mt-3" onClick={() => refetch()} disabled={isFetching}>
            Retry
          </Button>
          {pageNumber > 1 && (
            <Button variant="ghost" onClick={() => changePage([null])} disabled={isFetching}>
              Back to first page
            </Button>
          )}
        </div>
      </div>
    );
  } else if (!documents?.length && search) {
    results = (
      <div role="status" className="py-12 text-center">
        <h3 className="font-semibold text-gray-900">No matching documents</h3>
        <p className="mt-1 text-sm text-gray-600">Try another filename or clear the search.</p>
      </div>
    );
  } else if (!documents?.length) {
    results = (
      <div className="max-w-4xl mx-auto mt-12 flex flex-col items-center justify-center p-12 bg-white border border-dashed border-gray-300 rounded-2xl shadow-sm">
        <div className="p-4 bg-gray-50 rounded-full mb-4">
          <FolderOpen className="w-8 h-8 text-gray-400" />
        </div>
        <h3 className="text-xl font-semibold text-gray-900 mb-1">
          {mine ? "No uploads yet" : "No documents found"}
        </h3>
        <p className="text-gray-500 mb-6 text-sm text-center max-w-sm">
          {mine
            ? "Files you upload to this organization will appear here."
            : "Your organization's workspace is currently empty. Upload a file to get started."}
        </p>
      </div>
    );
  } else {
    results = (
      <div className="border border-gray-200 rounded-xl bg-white shadow-sm overflow-hidden">
        <Table>
          <TableHeader className="bg-gray-50/80">
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-100 font-semibold text-gray-600">
                File Name
              </TableHead>
              <TableHead className="font-semibold text-gray-600">
                Size
              </TableHead>
              <TableHead className="font-semibold text-gray-600">
                Type
              </TableHead>
              <TableHead className="font-semibold text-gray-600">
                Uploaded
              </TableHead>
              <TableHead className="text-right font-semibold text-gray-600">
                Actions
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {documents.map((doc) => (
              <TableRow
                key={doc.id}
                className="hover:bg-gray-50/50 transition-colors"
              >
                {/* Name Column with Icon */}
                <TableCell className="font-medium text-gray-900">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-50 text-blue-600 rounded-lg shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                    <span className="truncate max-w-75" title={doc.name}>
                      {doc.name}
                    </span>
                  </div>
                </TableCell>

                {/* Size Column */}
                <TableCell className="text-gray-500 text-sm">
                  {formatBytes(doc.size)}
                </TableCell>

                {/* Type Column (Stylized Badge) */}
                <TableCell>
                  <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-gray-100 text-gray-600 border border-gray-200 uppercase tracking-wider">
                    {doc.mimeType.split("/")[1] || "FILE"}
                  </span>
                </TableCell>

                {/* Date Column */}
                <TableCell className="text-gray-500 text-sm">
                  {formatDate(doc.createdAt)}
                </TableCell>

                {/* Actions Column (Icon Buttons) */}
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-blue-600 hover:text-blue-700 hover:bg-blue-50 disabled:opacity-50"
                      title="Download"
                      // Disable the button while THIS specific file is downloading
                      disabled={downloadMutation.isPending}
                      onClick={() =>
                        handleDownload(doc.s3Key, doc.name, doc.id)
                      }
                    >
                      {/* UI Polish: Show a spinner ONLY on the button that was clicked */}
                      {downloadMutation.isPending &&
                      downloadMutation.variables?.id === doc.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Download className="w-4 h-4" />
                      )}
                    </Button>

                    {/* RBAC LOGIC: Use has() to check roles cleanly */}
                    {(doc.uploaderId === userId ||
                      has({ role: "org:admin" }) ||
                      has({ role: "org:owner" })) && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-red-600 hover:text-red-700 hover:bg-red-50 disabled:opacity-50"
                        title="Delete"
                        disabled={
                          deleteMutation.isPending &&
                          deleteMutation.variables?.id === doc.id
                        }
                        onClick={() =>
                          handleDelete(doc.id, doc.s3Key, doc.name)
                        }
                      >
                        {deleteMutation.isPending &&
                        deleteMutation.variables?.id === doc.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <nav
          aria-label="Document pages"
          aria-busy={isFetching}
          className="flex flex-wrap items-center justify-center gap-3 border-t bg-gray-50/80 px-3 py-3 text-sm text-gray-600 sm:justify-between"
        >
          <div className="flex items-center gap-2">
            <label htmlFor="page-size">Rows per page</label>
            <NativeSelect
              id="page-size"
              value={limit}
              disabled={isFetching}
              onChange={(event) => {
                setLimit(Number(event.target.value));
                changePage([null]);
              }}
            >
              <option>20</option>
              <option>50</option>
              <option>100</option>
            </NativeSelect>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              disabled={isFetching || pageNumber === 1}
              onClick={() => changePage(cursorHistory.slice(0, -1))}
            >
              <ChevronLeft aria-hidden="true" /> Previous
            </Button>
            <span aria-live="polite" className="whitespace-nowrap tabular-nums">
              Page {pageNumber}
            </span>
            <Button
              variant="outline"
              disabled={isFetching || !pagination.hasNextPage}
              onClick={() => changePage([...cursorHistory, pagination.nextCursor])}
            >
              Next <ChevronRight aria-hidden="true" />
            </Button>
          </div>
        </nav>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto mt-10 p-5 font-sans">
      {/* Header Section */}
      <div className="flex flex-wrap justify-between items-end gap-3 mb-5">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 tracking-tight">
            {mine ? "My Files" : organization?.name
              ? `${organization.name} Vault`
              : "Organization Documents"}
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            {mine
              ? `Files you uploaded to ${organization?.name || "this organization"}.`
              : "Manage and securely download your team's files."}
          </p>
        </div>
        <Button
          asChild
          className="bg-blue-600 hover:bg-blue-700 text-white shadow-sm"
        >
          <Link to="/upload">
            <Plus className="w-4 h-4 mr-2" />
            Upload File
          </Link>
        </Button>
      </div>

      <div className="relative mb-4 w-full sm:max-w-sm">
        <Search aria-hidden="true" className="pointer-events-none absolute top-3 left-3 size-4 text-gray-500" />
        <input
          ref={searchRef}
          type="search"
          aria-label="Search by filename"
          placeholder="Search by filename"
          maxLength={100}
          value={input}
          onChange={event => setInput(event.target.value)}
          className="h-10 w-full rounded-lg border border-gray-300 bg-white px-10 text-base text-gray-900 placeholder:text-gray-500 focus-visible:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-100 focus-visible:outline-none sm:text-sm [&::-webkit-search-cancel-button]:hidden"
        />
        {input && (
          <Button
            variant="ghost"
            size="icon"
            aria-label="Clear search"
            className="absolute top-1 right-1 text-gray-600"
            onClick={() => {
              setInput("");
              searchRef.current.focus();
            }}
          >
            <X aria-hidden="true" />
          </Button>
        )}
      </div>
      {results}
    </div>
  );
}
