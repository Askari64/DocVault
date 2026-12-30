import { useUser } from "@clerk/react";
import { Link, NavLink } from "react-router";
import AuthGroup from "./AuthGroup";

const publicLinks = [
  ["/#features", "Features"], ["/#demo", "Live demo"],
  ["/#security", "Security"], ["/#pricing", "Pricing"],
];
const workspaceLinks = [
  ["/documents", "Documents"], ["/my-files", "My Files"], ["/upload", "Upload"],
];

export default function Navbar() {
  const { isLoaded, isSignedIn } = useUser();
  const signedIn = isLoaded && isSignedIn;

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-vault text-white">
      <nav aria-label="Main" className="shell flex flex-wrap items-center justify-between gap-y-2 py-3 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:py-4">
        <Link to="/" className="flex w-fit items-center gap-1.5 text-lg font-semibold tracking-tight min-[360px]:text-xl sm:text-2xl">
          <img src="/favicon.svg" alt="" width="32" height="36" className="w-7 sm:w-8" />
          DocVault
        </Link>
        <div className="order-last flex w-full justify-between gap-2 py-1 text-sm font-medium text-slate-300 sm:justify-center sm:gap-9 lg:order-none">
          {(signedIn ? workspaceLinks : publicLinks).map(([url, label]) =>
            signedIn ? (
              <NavLink key={url} to={url} className="py-1 hover:text-white aria-[current=page]:text-ice">{label}</NavLink>
            ) : (
              <Link key={url} to={url} className="py-1 hover:text-white">{label}</Link>
            )
          )}
        </div>
        <AuthGroup />
      </nav>
    </header>
  );
}
