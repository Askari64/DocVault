import { SignUpButton, useUser } from "@clerk/react";
import { ArrowRight, Check, ShieldCheck, MousePointerClick, KeyRound, Users, Timer } from "lucide-react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { pricingPlans, productFeatures } from "@/data/landingPageData";
import Footer from "@/components/Footer";
import VaultDemo from "@/components/VaultDemo";

function StartButton({ label = "Start for free", className }) {
  const { isLoaded, isSignedIn } = useUser();
  if (!isLoaded || typeof isSignedIn !== "boolean") {
    return <span className={className}>{label} <ArrowRight size={18} /></span>;
  }
  if (isSignedIn) {
    return (
      <Button asChild className={className}>
        <Link to="/documents">Open vault <ArrowRight /></Link>
      </Button>
    );
  }
  return (
    <SignUpButton mode="modal">
      <Button className={className}>{label} <ArrowRight /></Button>
    </SignUpButton>
  );
}

// React Bits SpotlightCard, scoped to the hovered plan without re-rendering.
function moveSpotlight(event) {
  if (event.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const card = event.currentTarget;
  const bounds = card.getBoundingClientRect();
  card.style.setProperty("--x", (event.clientX - bounds.left) + "px");
  card.style.setProperty("--y", (event.clientY - bounds.top) + "px");
}

export default function LandingPage({ preview = false }) {
  return (
    <main>
      <div className="bg-vault text-white">
        <section className="vault-hero relative isolate overflow-hidden">
          <div className="shell grid items-center pt-14 md:grid-cols-[52%_48%] md:py-10 lg:py-12">
            <div className="relative z-10 text-center md:text-left">
              <p className="inline-flex items-center gap-2 rounded-full border border-blue-400/25 bg-blue-400/10 px-3.5 py-1.5 text-sm font-medium text-blue-200">
                <ShieldCheck size={16} className="text-ice" /> Secure document sharing
              </p>
              <h1 className="mt-6 text-[clamp(2.15rem,10vw,4.5rem)] leading-[1.06] font-semibold tracking-[-0.045em] md:text-[clamp(2rem,5.2vw,4.65rem)]">
                Your team’s files.<br />
                <span className="text-ice">One secure vault.</span>
              </h1>
              <p className="mx-auto mt-6 max-w-[27em] text-base leading-relaxed text-pretty text-slate-300 md:mx-0 lg:text-xl">
                Store, find, and share documents in a private workspace built for your team.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3 md:justify-start">
                <StartButton className="hero-action bg-primary shadow-[inset_0_1px_0_#ffffff40,0_6px_24px_#1664ff38]" />
                <Button asChild variant="outline" className="hero-action border-white/20 bg-white/5 text-white hover:bg-white/10 hover:text-white">
                  <Link to="/#demo"><MousePointerClick />Try live demo</Link>
                </Button>
              </div>
            </div>
            <div className="pointer-events-none mx-auto w-full max-w-lg py-5 md:max-w-none md:py-0">
              <img alt="" src="/vault.webp" fetchPriority="high" width="1402" height="1122"
                className="vault-art w-full md:-ml-[10%] md:w-[120%] md:max-w-none" />
            </div>
          </div>
        </section>

        <section id="features" aria-label="Features" className="border-y border-white/10 bg-white/3">
          <div className="shell grid divide-y divide-white/10 py-3 md:grid-cols-3 md:divide-x md:divide-y-0 md:py-10">
            {productFeatures.map(({ icon: Icon, title, description }) => (
              <article key={title} className="flex items-start gap-4 py-5 md:px-5 md:py-0 md:first:pl-0 md:last:pr-0 lg:px-9">
                <Icon aria-hidden="true" className="mt-1 size-7 shrink-0 text-ice" strokeWidth={1.7} />
                <div>
                  <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
                  <p className="mt-1 text-sm leading-relaxed text-slate-300">{description}</p>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>

      {!preview && <VaultDemo />}

      <section id="security" className="border-y bg-accent">
        <div className="shell grid gap-8 py-16 md:grid-cols-2 md:gap-16 lg:py-24">
          <div>
            <p className="font-semibold text-primary">Security</p>
            <h2 className="section-heading">Who can access your documents?</h2>
          </div>
          <div className="space-y-6">
            {[
              [Users, "Workspace members", "Sign in and choose an organization to see its shared files."],
              [KeyRound, "Deletion permissions", "Only the uploader or an organization admin can delete a file."],
              [Timer, "Short-lived links", "Download links expire after two minutes. Keep them private until they expire."],
            ].map(([Icon, title, text]) => (
              <div key={title} className="flex gap-4">
                <Icon className="mt-1 size-5 shrink-0 text-primary" aria-hidden="true" />
                <div>
                  <h3 className="font-semibold">{title}</h3>
                  <p className="mt-1 text-muted-foreground">{text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="pricing" className="shell py-16 lg:py-24">
        <h2 className="section-heading text-center">Pricing for your team</h2>
        <p className="mt-3 text-center text-muted-foreground">Monthly plans in USD, per organization.</p>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {pricingPlans.map(plan => (
            <article key={plan.id} onPointerMove={moveSpotlight}
              className="plan flex flex-col rounded-2xl border bg-card p-6 data-[featured=true]:border-primary lg:p-8"
              data-featured={plan.highlighted}>
              <h3 className="text-xl font-semibold">{plan.name}</h3>
              <p className="mt-2 text-sm text-muted-foreground md:min-h-10">{plan.blurb}</p>
              <p className="mt-6 text-4xl font-semibold tracking-tight">{plan.priceLabel}</p>
              <ul className="my-7 flex-1 space-y-3 text-sm">
                {plan.features.map(feature => (
                  <li key={feature} className="flex gap-2">
                    <Check aria-hidden="true" className="size-4 shrink-0 text-primary" />{feature}
                  </li>
                ))}
              </ul>
              <StartButton label={plan.cta} className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-primary text-sm font-medium text-white" />
            </article>
          ))}
        </div>
      </section>
      <Footer />
    </main>
  );
}
