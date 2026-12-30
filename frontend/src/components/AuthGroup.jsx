import { useUser, SignInButton, SignUpButton, OrganizationSwitcher, UserButton } from "@clerk/react";
import { ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AuthGroup() {
  const { isLoaded, isSignedIn } = useUser();
  const ready = isLoaded && typeof isSignedIn === "boolean";

  if (ready && isSignedIn) {
    return (
      <div className="flex min-w-0 items-center gap-2 justify-self-end sm:gap-4">
        <OrganizationSwitcher
          appearance={{
            elements: {
              rootBox: "rounded-lg bg-white",
              organizationSwitcherTrigger: "max-w-[clamp(5rem,calc(100vw-13rem),14rem)]",
              organizationPreviewMainIdentifier: "truncate max-w-32 max-sm:hidden",
            },
          }}
        />
        <UserButton appearance={{ elements: { avatarBox: "size-9" } }} />
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3 text-sm font-medium max-[360px]:text-xs sm:gap-6 lg:justify-self-end">
      {ready ? (
        <SignInButton mode="modal"><button className="py-2 hover:text-ice">Sign in</button></SignInButton>
      ) : <span className="py-2">Sign in</span>}
      {ready ? (
        <SignUpButton mode="modal">
          <Button className="h-9 max-[360px]:text-xs sm:h-10 sm:px-4">Get started <ArrowUpRight className="max-sm:hidden" /></Button>
        </SignUpButton>
      ) : <span className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-3 sm:h-10 sm:px-4">Get started <ArrowUpRight size={16} className="max-sm:hidden" /></span>}
    </div>
  );
}
