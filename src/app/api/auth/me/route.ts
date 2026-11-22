import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { apiRoute, HttpError } from "@/lib/http";
import { requireUser } from "@/lib/auth";

export const GET = apiRoute(async (request) => {
  const session = await requireUser(request);
  const user = await prisma.user.findUnique({ where: { id: session.sub } });
  if (!user) throw new HttpError(404, "User not found");
  return NextResponse.json({ user: { id: user.id, name: user.name, email: user.email, role: user.role, active: user.active } });
});
