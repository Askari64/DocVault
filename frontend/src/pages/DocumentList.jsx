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
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-muted-foreground">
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
      <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
        <Loader2 className="w-8 h-8 mb-4 animate-spin text-primary" />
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
          <p className="text-sm mt-1 text-destructive">{error.message}</p>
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
        <h3 className="font-semibold text-foreground">No matching documents</h3>
        <p className="mt-1 text-sm text-muted-foreground">Try another filename or clear the search.</p>
      </div>
    );
  } else if (!documents?.length) {
    results = (
      <div className="max-w-4xl mx-auto mt-12 flex flex-col items-center justify-center p-12 bg-card border border-dashed border-input rounded-2xl shadow-sm">
        <div className="p-4 bg-muted rounded-full mb-4">
          <FolderOpen className="w-8 h-8 text-muted-foreground" />
        </div>
        <h3 className="text-xl font-semibold text-foreground mb-1">
          {mine ? "No uploads yet" : "No documents found"}
        </h3>
        <p className="text-muted-foreground mb-6 text-sm text-center max-w-sm">
          {mine
            ? "Files you upload to this organization will appear here."
            : "Your organization's workspace is currently empty. Upload a file to get started."}
        </p>
      </div>
    );
  } else {
    results = (
      <div className="border border-border rounded-xl bg-card shadow-sm overflow-hidden">
        <Table className="table-fixed">
          <TableHeader className="bg-muted">
            <TableRow className="hover:bg-transparent">
              <TableHead className="md:w-[35%] font-semibold text-muted-foreground">
                File Name
              </TableHead>
              <TableHead className="hidden md:table-cell font-semibold text-muted-foreground">
                Size
              </TableHead>
              <TableHead className="hidden md:table-cell font-semibold text-muted-foreground">
                Type
              </TableHead>
              <TableHead className="hidden md:table-cell font-semibold text-muted-foreground">
                Uploaded
              </TableHead>
              <TableHead className="w-28 text-right font-semibold text-muted-foreground">
                Actions
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {documents.map((doc) => (
              <TableRow
                key={doc.id}
                className="hover:bg-background transition-colors"
              >
                {/* Name Column with Icon */}
                <TableCell className="font-medium text-foreground">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-accent text-primary rounded-lg shrink-0 max-[420px]:hidden">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="block whitespace-normal [overflow-wrap:anywhere] md:truncate" title={doc.name}>{doc.name}</span>
                      <span className="block whitespace-normal text-xs font-normal text-muted-foreground md:hidden">
                        {formatBytes(doc.size)} · {formatDate(doc.createdAt)}
                      </span>
                    </div>
                  </div>
                </TableCell>

                {/* Size Column */}
                <TableCell className="hidden md:table-cell text-muted-foreground text-sm">
                  {formatBytes(doc.size)}
                </TableCell>

                {/* Type Column (Stylized Badge) */}
                <TableCell className="hidden md:table-cell">
                  <span className="block truncate w-fit max-w-full px-2 py-1 rounded-md text-xs font-medium bg-muted text-muted-foreground border border-border uppercase tracking-wider">
                    {doc.mimeType.split("/")[1] || "FILE"}
                  </span>
                </TableCell>

                {/* Date Column */}
                <TableCell className="hidden md:table-cell text-muted-foreground text-sm">
                  {formatDate(doc.createdAt)}
                </TableCell>

                {/* Actions Column (Icon Buttons) */}
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1">
                    <Button
                      variant="ghost"
                      size="icon-lg"
                      className="text-primary hover:text-accent-foreground hover:bg-accent disabled:opacity-50"
                      title="Download"
                      aria-label={`Download ${doc.name}`}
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
                    {(doc.uploaderId === userId || has({ role: "org:admin" })) && (
                      <Button
                        variant="ghost"
                        size="icon-lg"
                        className="text-destructive hover:text-red-700 hover:bg-red-50 disabled:opacity-50"
                        title="Delete"
                        aria-label={`Delete ${doc.name}`}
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
          className="flex flex-wrap items-center justify-center gap-3 border-t bg-muted px-3 py-3 text-sm text-muted-foreground sm:justify-between"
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
          <div className="flex flex-wrap justify-center items-center gap-2">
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
    <div className="shell mt-7 pb-10 sm:mt-12">
      {/* Header Section */}
      <div className="flex flex-wrap justify-between items-end gap-3 mb-5">
        <div>
          <h2 className="text-2xl [overflow-wrap:anywhere] font-semibold sm:text-3xl text-foreground tracking-tight">
            {mine ? "My Files" : organization?.name
              ? `${organization.name} Vault`
              : "Organization Documents"}
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            {mine
              ? `Files you uploaded to ${organization?.name || "this organization"}.`
              : "Manage and securely download your team's files."}
          </p>
        </div>
        <Button
          asChild
          className="h-10 px-4"
        >
          <Link to="/upload">
            <Plus className="w-4 h-4 mr-2" />
            Upload File
          </Link>
        </Button>
      </div>

      <div className="relative mb-4 w-full sm:max-w-sm">
        <Search aria-hidden="true" className="pointer-events-none absolute top-3 left-3 size-4 text-muted-foreground" />
        <input
          ref={searchRef}
          type="search"
          aria-label="Search by filename"
          placeholder="Search by filename"
          maxLength={100}
          value={input}
          onChange={event => setInput(event.target.value)}
          className="h-10 w-full rounded-lg border border-input bg-card px-10 text-base text-foreground placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:outline-none sm:text-sm [&::-webkit-search-cancel-button]:hidden"
        />
        {input && (
          <Button
            variant="ghost"
            size="icon"
            aria-label="Clear search"
            className="absolute top-1 right-1 text-muted-foreground"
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
