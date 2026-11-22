import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { apiRoute, HttpError, parseBody } from "@/lib/http";
import { requireUser, requireRoles } from "@/lib/auth";

const schema = z.object({
  name: z.string().min(1).optional(),
  phone: z.string().min(3).optional(),
  email: z.string().email().optional().or(z.literal("")).optional(),
  address: z.string().optional(),
  notes: z.string().optional(),
});

type Ctx = { params: Promise<{ id: string }> };

export const GET = apiRoute(async (request, ctx: any) => {
  await requireUser(request);
  const { id } = await (ctx as Ctx).params;
  const customer = await prisma.customer.findUnique({
    where: { id },
    include: { orders: { orderBy: { createdAt: "desc" }, include: { items: { include: { service: true } } } } },
  });
  if (!customer) throw new HttpError(404, "Customer not found");
  return NextResponse.json({ customer });
});

export const PUT = apiRoute(async (request, ctx: any) => {
  await requireUser(request);
  const { id } = await (ctx as Ctx).params;
  const data = await parseBody(request, schema);
  const customer = await prisma.customer.update({ where: { id }, data: { ...data, email: data.email === "" ? null : data.email } });
  return NextResponse.json({ customer });
});

export const DELETE = apiRoute(async (request, ctx: any) => {
  await requireRoles(request, ["ADMIN", "MANAGER"]);
  const { id } = await (ctx as Ctx).params;
  const count = await prisma.order.count({ where: { customerId: id } });
  if (count > 0) throw new HttpError(400, "Cannot delete a customer with existing orders");
  await prisma.customer.delete({ where: { id } });
  return new NextResponse(null, { status: 204 });
});
