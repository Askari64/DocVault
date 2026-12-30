import { Link } from "react-router";

export default function Footer() {
  return (
    <footer className="bg-vault text-white">
      <div className="shell flex flex-wrap items-center justify-between gap-6 py-9">
        <Link to="/" className="flex items-center gap-2 text-xl font-semibold">
          <img src="/favicon.svg" alt="" width="26" height="29" />DocVault
        </Link>
        <div className="flex gap-5 text-sm text-slate-300">
          <Link to="/#features">Features</Link>
          <Link to="/#security">Security</Link>
          <Link to="/#pricing">Pricing</Link>
        </div>
      </div>
    </footer>
  );
}
