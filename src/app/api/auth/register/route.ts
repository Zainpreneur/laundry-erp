import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { apiRoute, HttpError, parseBody } from "@/lib/http";
import { signToken, TOKEN_COOKIE, sessionCookieOptions, type Role } from "@/lib/auth";

const schema = z.object({ name: z.string().min(2), email: z.string().email(), password: z.string().min(6) });

export const POST = apiRoute(async (request) => {
  const data = await parseBody(request, schema);
  const existing = await prisma.user.findUnique({ where: { email: data.email.toLowerCase() } });
  if (existing) throw new HttpError(409, "An account with this email already exists");

  const userCount = await prisma.user.count();
  const role: Role = userCount === 0 ? "ADMIN" : "STAFF";
  const passwordHash = await bcrypt.hash(data.password, 10);
  const user = await prisma.user.create({
    data: { name: data.name, email: data.email.toLowerCase(), passwordHash, role },
  });

  const token = signToken({ sub: user.id, role: user.role as Role, name: user.name, email: user.email });
  const res = NextResponse.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role, active: user.active } }, { status: 201 });
  res.cookies.set(TOKEN_COOKIE, token, sessionCookieOptions);
  return res;
});
