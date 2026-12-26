// First-run / forced password change. The dashboard password MUST be
// created at setup: this endpoint is the only write path while
// passwordMustChange is true. The password is bcrypt-hashed before storage
// and never logged.
import { NextResponse } from "next/server";
import {
  ensurePasswordReady,
  hashDashboardPassword,
  verifyDashboardAuthToken,
} from "@/lib/auth/dashboardSession";
import { updateSettings } from "@/lib/localDb";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

export async function POST(request) {
  try {
    const settings = await ensurePasswordReady().catch(() => null);
    const body = await request.json().catch(() => null);
    const password = body?.password;
    if (typeof password !== "string" || password.length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters" },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }
    // Allowed only during the forced-change window (first run / reset
    // default) or by an authenticated owner session.
    const token = request.cookies?.get?.("auth_token")?.value || null;
    const isOwner = token ? await verifyDashboardAuthToken(token) : false;
    const allowed = settings?.passwordMustChange === true || isOwner;
    if (!allowed) {
      return NextResponse.json(
        { error: "Password change requires the setup window or an owner session" },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }
    const hashed = await hashDashboardPassword(password);
    const nextVersion = Number.isInteger(settings?.tokenVersion) ? settings.tokenVersion + 1 : 1;
    await updateSettings({ password: hashed, passwordMustChange: false, tokenVersion: nextVersion });
    return NextResponse.json({ success: true }, { headers: NO_STORE_HEADERS });
  } catch {
    return NextResponse.json(
      { error: "Setup failed. Please try again." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}