"use server";

import { redirect } from "next/navigation";
import {
  isAdminConfigured,
  passwordMatches,
  signInAdmin,
  signOutAdmin,
} from "@/lib/admin-auth";

export type AdminLoginState = {
  error: string | null;
};

const NOT_CONFIGURED = "Admin access isn't set up on this deployment.";

export async function signIn(
  _previousState: AdminLoginState,
  formData: FormData,
): Promise<AdminLoginState> {
  void _previousState;

  if (!isAdminConfigured()) {
    return { error: NOT_CONFIGURED };
  }

  const password = formData.get("password");

  if (typeof password !== "string" || password.length === 0) {
    return { error: "Please enter the password." };
  }

  if (!passwordMatches(password)) {
    return { error: "That password isn't right." };
  }

  if (!(await signInAdmin())) {
    return { error: NOT_CONFIGURED };
  }

  redirect("/admin/results");
}

export async function signOut(): Promise<void> {
  await signOutAdmin();
  redirect("/admin/results");
}
