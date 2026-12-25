const KEY = "docvault:isSignedIn";

// This hint selects a public preview. Clerk decides route access.
export function getCachedIsSignedIn() {
  try {
    const value = sessionStorage.getItem(KEY);
    if (value === "true") return true;
    if (value === "false") return false;
    return null;
  } catch (error) {
    console.warn("Cannot read the session hint. Waiting for Clerk.", error);
    return null;
  }
}

export function setCachedIsSignedIn(isSignedIn) {
  try {
    sessionStorage.setItem(KEY, String(isSignedIn));
  } catch (error) {
    console.warn("Cannot update the session hint. Routing still uses Clerk.", error);
  }
}
