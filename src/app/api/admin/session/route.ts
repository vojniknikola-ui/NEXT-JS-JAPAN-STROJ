import { NextResponse } from "next/server";
import { loginBlocked, recordLoginFailure, sameSecret } from "@/lib/auth/loginAttempts";
import {
  canDeleteAdmin,
  canEditAdmin,
  canReadAdmin,
  clearAdminSessionCookie,
  createAdminSessionCookie,
  getAdminRoleFromRequest,
  hasSessionSecret,
  roleLabel,
  type AdminRole,
} from "@/lib/auth/adminSession";

export const runtime = "nodejs";

type LoginPayload = {
  username?: string;
  password?: string;
};

function resolveRole(username: string, password: string): AdminRole | null {
  const adminUsername = process.env.ADMIN_USERNAME || "admin";
  const editorUsername = process.env.EDITOR_USERNAME || "editor";
  const readOnlyUsername = process.env.READ_ONLY_USERNAME || "viewer";

  const adminPassword = process.env.ADMIN_PASSWORD;
  const editorPassword = process.env.EDITOR_PASSWORD;
  const readOnlyPassword = process.env.READ_ONLY_PASSWORD;

  if (username === adminUsername && sameSecret(password, adminPassword)) return "admin";
  if (username === editorUsername && sameSecret(password, editorPassword)) return "editor";
  if (username === readOnlyUsername && sameSecret(password, readOnlyPassword)) return "read_only";
  return null;
}

function permissionsForRole(role: AdminRole | null) {
  return {
    canRead: canReadAdmin(role),
    canEdit: canEditAdmin(role),
    canDelete: canDeleteAdmin(role),
  };
}

export async function GET(request: Request) {
  const role = getAdminRoleFromRequest(request);
  if (!role) {
    return NextResponse.json(
      {
        authenticated: false,
        role: null,
        roleLabel: null,
        permissions: permissionsForRole(null),
      },
      { status: 401 }
    );
  }

  return NextResponse.json({
    authenticated: true,
    role,
    roleLabel: roleLabel(role),
    permissions: permissionsForRole(role),
  });
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as LoginPayload;
  const username = typeof body?.username === "string" ? body.username.trim() : "";
  const password = typeof body?.password === "string" ? body.password : "";

  if (!username || !password) {
    return NextResponse.json(
      { error: "Korisničko ime i lozinka su obavezni." },
      { status: 400 }
    );
  }

  if (!hasSessionSecret()) {
    return NextResponse.json({ error: "Prijava nije podešena. Provjerite postavke administracije na serveru." }, { status: 503 });
  }
  if (await loginBlocked(request)) {
    return NextResponse.json({ error: "Previše pokušaja prijave. Pokušajte ponovo za 15 minuta." }, { status: 429 });
  }
  const role = resolveRole(username, password);
  if (!role) {
    await recordLoginFailure(request);
    return NextResponse.json(
      { error: "Neispravni pristupni podaci." },
      { status: 401 }
    );
  }

  const response = NextResponse.json({
    authenticated: true,
    role,
    roleLabel: roleLabel(role),
    permissions: permissionsForRole(role),
  });
  response.headers.set("Set-Cookie", createAdminSessionCookie(role));
  return response;
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.headers.set("Set-Cookie", clearAdminSessionCookie());
  return response;
}
