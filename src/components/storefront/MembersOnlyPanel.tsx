import Link from "next/link";
import { Crown, Lock } from "lucide-react";

/**
 * Shown in place of "Add to bag" on a members' collection piece for anyone
 * who is not a VIP member: what the piece is, and the way in.
 */
export function MembersOnlyPanel({ signedIn, loaded }: { signedIn: boolean; loaded: boolean }) {
  return (
    <div className="rounded-brand-xl border border-brand-border bg-brand-tint p-5" aria-busy={!loaded}>
      <p className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.22em] text-brand-primary">
        <Crown className="h-4 w-4" aria-hidden="true" /> Members&apos; collection
      </p>
      <p className="mt-2 font-heading text-2xl font-medium leading-tight text-brand-ink">
        Reserved for Rarevo VIP members
      </p>
      <p className="mt-2 text-sm leading-relaxed text-brand-muted-ink">
        {signedIn
          ? "Your account is not a VIP membership yet. Request membership and our team will be in touch."
          : "Sign in to your VIP account to buy this piece, or request membership to join."}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {!signedIn && (
          <Link href="/login?redirectTo=/members" className="btn-action-primary">
            <Lock className="h-4 w-4" aria-hidden="true" /> Member sign in
          </Link>
        )}
        <Link href="/members#join" className={signedIn ? "btn-action-primary" : "btn-action-secondary"}>
          Request membership
        </Link>
        <Link href="/visit" className="btn-action-secondary">
          See it in the showroom
        </Link>
      </div>
    </div>
  );
}
