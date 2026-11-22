import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { apiRoute, HttpError, parseBody } from "@/lib/http";
import { requireRoles } from "@/lib/auth";

const createSchema = z.object({ name: z.string().min(2), email: z.string().email(), password: z.string().min(6), role: z.enum(["ADMIN", "MANAGER", "STAFF"]).default("STAFF") });
const publicFields = { id: true, name: true, email: true, role: true, active: true, createdAt: true } as const;

export const GET = apiRoute(async (request) => {
  await requireRoles(request, ["ADMIN"]);
  const users = await prisma.user.findMany({ select: publicFields, orderBy: { createdAt: "asc" } });
  return NextResponse.json({ users });
});

export const POST = apiRoute(async (request) => {
  await requireRoles(request, ["ADMIN"]);
  const data = await parseBody(request, createSchema);
  const existing = await prisma.user.findUnique({ where: { email: data.email.toLowerCase() } });
  if (existing) throw new HttpError(409, "An account with this email already exists");
  const passwordHash = await bcrypt.hash(data.password, 10);
  const user = await prisma.user.create({ data: { name: data.name, email: data.email.toLowerCase(), passwordHash, role: data.role }, select: publicFields });
  return NextResponse.json({ user }, { status: 201 });
});
