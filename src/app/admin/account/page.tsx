import React from "react";
import { getSessionUser } from "@/lib/auth/session";
import { SecurityPanel } from "@/app/(storefront)/account/security/SecurityPanel";

/** The signed-in admin's own login: change password, change email, sign out everywhere. */
export default async function AdminAccountPage() {
  const user = await getSessionUser();
  if (!user) return null;
  return (
    <div className="max-w-2xl">
      <SecurityPanel email={user.email} />
    </div>
  );
}
