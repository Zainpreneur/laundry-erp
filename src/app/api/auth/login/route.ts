import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { apiRoute, HttpError, parseBody } from "@/lib/http";
import { signToken, TOKEN_COOKIE, sessionCookieOptions, type Role } from "@/lib/auth";

const schema = z.object({ email: z.string().email(), password: z.string().min(1) });

export const POST = apiRoute(async (request) => {
  const data = await parseBody(request, schema);
  const user = await prisma.user.findUnique({ where: { email: data.email.toLowerCase() } });
  if (!user || !user.active) throw new HttpError(401, "Invalid email or password");
  const valid = await bcrypt.compare(data.password, user.passwordHash);
  if (!valid) throw new HttpError(401, "Invalid email or password");

  const token = signToken({ sub: user.id, role: user.role as Role, name: user.name, email: user.email });
  const res = NextResponse.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role, active: user.active } });
  res.cookies.set(TOKEN_COOKIE, token, sessionCookieOptions);
  return res;
});
