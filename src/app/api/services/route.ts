import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { apiRoute, parseBody } from "@/lib/http";
import { requireUser, requireRoles } from "@/lib/auth";

const schema = z.object({
  name: z.string().min(1),
  category: z.enum(["WASH_FOLD", "DRY_CLEAN", "IRONING", "ALTERATION", "BEDDING", "OTHER"]),
  unit: z.enum(["PER_ITEM", "PER_KG", "PER_LOAD"]),
  price: z.number().positive(),
  active: z.boolean().optional(),
});

export const GET = apiRoute(async (request) => {
  await requireUser(request);
  const includeInactive = new URL(request.url).searchParams.get("includeInactive") === "true";
  const services = await prisma.service.findMany({ where: includeInactive ? undefined : { active: true }, orderBy: { name: "asc" } });
  return NextResponse.json({ services });
});

export const POST = apiRoute(async (request) => {
  await requireRoles(request, ["ADMIN", "MANAGER"]);
  const data = await parseBody(request, schema);
  const service = await prisma.service.create({ data });
  return NextResponse.json({ service }, { status: 201 });
});
