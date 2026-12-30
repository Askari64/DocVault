import { useState } from "react";
import { FileText, ImageIcon, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { sampleFiles } from "@/data/landingPageData";

// This public example never mounts workspace hooks or reads the document cache.
export default function VaultDemo() {
  const [mine, setMine] = useState(false);
  const [term, setTerm] = useState("");
  const files = sampleFiles.filter(file =>
    (!mine || file.mine) && file.name.toLowerCase().includes(term.trim().toLowerCase())
  );

  return (
    <section id="demo" className="shell grid items-center gap-8 py-16 lg:grid-cols-[2fr_3fr] lg:gap-20 lg:py-24">
      <div>
        <p className="font-semibold text-primary">Live demo</p>
        <h2 className="section-heading">Find your files in a shared vault.</h2>
        <p className="mt-5 leading-relaxed text-muted-foreground">
          Try searching for “pdf” in this sample workspace. Switch to My Files to see just your uploads.
          Your team can still find them in Documents.
        </p>
      </div>
      <div className="min-h-96 min-w-0 rounded-2xl border bg-card p-4 shadow-[0_16px_64px_#1027500d] sm:p-7">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-semibold">Studio vault</h3>
          <span className="text-sm text-muted-foreground">Sample files</span>
        </div>
        <div className="flex flex-wrap items-center gap-1">
          {["Documents", "My Files"].map(label => (
            <Button key={label} variant="ghost" aria-pressed={mine === (label === "My Files")}
              className="aria-pressed:bg-accent aria-pressed:text-primary"
              onClick={() => setMine(label === "My Files")}>{label}</Button>
          ))}
          <label className="flex h-10 min-w-36 flex-1 items-center gap-2 rounded-lg border px-3 focus-within:ring-2 focus-within:ring-primary sm:ml-2">
            <Search className="size-4 text-muted-foreground" aria-hidden="true" />
            <input type="search" value={term} onChange={event => setTerm(event.target.value)}
              aria-label="Search sample files" placeholder="Search sample files" maxLength={100}
              className="min-w-0 flex-1 outline-none sm:text-sm" />
          </label>
        </div>
        <ul aria-live="polite" className="mt-4 divide-y text-sm">
          {files.map(file => {
            const Icon = file.name.endsWith(".jpg") ? ImageIcon : FileText;
            return (
              <li key={file.name} className="flex items-center gap-2 py-4 sm:gap-3">
                <Icon aria-hidden="true" className="size-5 shrink-0 text-primary" />
                <span className="min-w-0 break-words font-medium">{file.name}</span>
                <span className="ml-auto shrink-0 text-muted-foreground">{file.size}</span>
              </li>
            );
          })}
          {!files.length && <li className="py-6 text-muted-foreground">No matches. Try another filename.</li>}
        </ul>
      </div>
    </section>
  );
}
