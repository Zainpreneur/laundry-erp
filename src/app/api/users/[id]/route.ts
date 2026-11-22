import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { apiRoute, HttpError, parseBody } from "@/lib/http";
import { requireRoles } from "@/lib/auth";

const schema = z.object({ name: z.string().min(2).optional(), role: z.enum(["ADMIN", "MANAGER", "STAFF"]).optional(), active: z.boolean().optional() });
const publicFields = { id: true, name: true, email: true, role: true, active: true, createdAt: true } as const;
type Ctx = { params: Promise<{ id: string }> };

export const PUT = apiRoute(async (request, ctx: any) => {
  const session = await requireRoles(request, ["ADMIN"]);
  const { id } = await (ctx as Ctx).params;
  const data = await parseBody(request, schema);
  if (id === session.sub && data.active === false) throw new HttpError(400, "You cannot deactivate your own account");
  const user = await prisma.user.update({ where: { id }, data, select: publicFields });
  return NextResponse.json({ user });
});
