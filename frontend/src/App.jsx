import { useEffect } from "react";
import { useUser } from "@clerk/react";
import { setCachedIsSignedIn } from "./utils/signedInCache";
import Navbar from "./components/Navbar";
import { Routes, Route } from "react-router";
import LandingPage from "./pages/LandingPage";
import NotFound from "./pages/NotFound";
import DocumentList from "./pages/DocumentList";
import Uploader from "./pages/Uploader";
import ProtectedRoute from "./utils/ProtectedRoutes";
import { Toaster } from "@/components/ui/sonner"

function App() {
  const { isLoaded, isSignedIn } = useUser();
  const signedIn = isLoaded && typeof isSignedIn === "boolean" ? isSignedIn : null;

  // Also record sign-out when Clerk finishes on the public landing page.
  useEffect(() => {
    if (signedIn !== null) setCachedIsSignedIn(signedIn);
  }, [signedIn]);

  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route element={<ProtectedRoute signedIn={signedIn} />}>
          <Route path="/documents" element={<DocumentList />} />
          <Route path="/my-files" element={<DocumentList mine />} />
          <Route path="/upload" element={<Uploader />} />
        </Route>
        {/* 404-Not Found Page */}
        <Route path="*" element={<NotFound />} />
      </Routes>

      <Toaster position="top-center" richColors />
    </>
  );
}

export default App;
