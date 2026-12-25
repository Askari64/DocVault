import { Navigate, Outlet, useMatch } from "react-router";
import LandingPage from "../pages/LandingPage";
import { getCachedIsSignedIn } from "./signedInCache";

export default function ProtectedRoute({ signedIn }) {
  if (signedIn === true) return <Outlet />;
  if (signedIn === false) return <Navigate to="/" replace />;

  // Preserve the requested URL until Clerk resolves a potentially stale hint.
  const cached = getCachedIsSignedIn();
  if (cached === false) return <LandingPage />;
  if (cached === true) return <WorkspacePreview />;

  return (
    <div className="flex h-screen items-center justify-center">
      <p role="status" className="text-gray-500">Verifying session...</p>
    </div>
  );
}

// Static markup only. The real pages mount their queries and actions together.
function WorkspacePreview() {
  const upload = useMatch("/upload");
  const mine = useMatch("/my-files");
  if (upload) {
    return (
      <main aria-busy="true" className="min-h-[calc(100vh-5rem)] flex items-center justify-center p-4 bg-gray-50/50">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-gray-200">
          <h1 className="p-6 border-b border-gray-100 text-xl font-semibold text-gray-900">Upload Document</h1>
          <div aria-hidden="true" className="m-6 h-48 rounded-xl bg-gray-100 motion-safe:animate-pulse" />
        </div>
      </main>
    );
  }

  return (
    <main aria-busy="true" className="max-w-6xl mx-auto mt-10 p-5">
      <h1 className="mb-6 text-2xl font-bold text-gray-900 tracking-tight">
        {mine ? "My Files" : "Organization Documents"}
      </h1>
      <div aria-hidden="true" className="rounded-xl border border-gray-200 divide-y divide-gray-100 motion-safe:animate-pulse">
        {[1, 2, 3, 4].map(row => (
          <div key={row} className="flex items-center gap-4 p-5">
            <div className="size-9 rounded-lg bg-gray-100" />
            <div className="h-4 w-1/3 rounded bg-gray-100" />
            <div className="ml-auto h-4 w-1/6 rounded bg-gray-100" />
          </div>
        ))}
      </div>
    </main>
  );
}
