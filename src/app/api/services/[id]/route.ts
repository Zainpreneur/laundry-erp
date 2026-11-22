import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { apiRoute, parseBody } from "@/lib/http";
import { requireRoles } from "@/lib/auth";

const schema = z.object({
  name: z.string().min(1).optional(),
  category: z.enum(["WASH_FOLD", "DRY_CLEAN", "IRONING", "ALTERATION", "BEDDING", "OTHER"]).optional(),
  unit: z.enum(["PER_ITEM", "PER_KG", "PER_LOAD"]).optional(),
  price: z.number().positive().optional(),
  active: z.boolean().optional(),
});

type Ctx = { params: Promise<{ id: string }> };

export const PUT = apiRoute(async (request, ctx: any) => {
  await requireRoles(request, ["ADMIN", "MANAGER"]);
  const { id } = await (ctx as Ctx).params;
  const data = await parseBody(request, schema);
  const service = await prisma.service.update({ where: { id }, data });
  return NextResponse.json({ service });
});

export const DELETE = apiRoute(async (request, ctx: any) => {
  await requireRoles(request, ["ADMIN", "MANAGER"]);
  const { id } = await (ctx as Ctx).params;
  const used = await prisma.orderItem.count({ where: { serviceId: id } });
  if (used > 0) {
    const service = await prisma.service.update({ where: { id }, data: { active: false } });
    return NextResponse.json({ service, softDeleted: true });
  }
  await prisma.service.delete({ where: { id } });
  return new NextResponse(null, { status: 204 });
});
