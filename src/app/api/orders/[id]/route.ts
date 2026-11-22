import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { apiRoute, HttpError } from "@/lib/http";
import { requireUser, requireRoles } from "@/lib/auth";

const orderInclude = {
  customer: true,
  createdBy: { select: { id: true, name: true } },
  items: { include: { service: true } },
  payments: { orderBy: { createdAt: "desc" as const } },
};

function computeTotals(items: { subtotal: number }[], discount: number, taxRate: number) {
  const itemsTotal = items.reduce((s, i) => s + i.subtotal, 0);
  const afterDiscount = Math.max(0, itemsTotal - discount);
  const tax = afterDiscount * taxRate;
  return { itemsTotal, total: Math.round((afterDiscount + tax) * 100) / 100 };
}

type Ctx = { params: Promise<{ id: string }> };

export const GET = apiRoute(async (request, ctx: any) => {
  await requireUser(request);
  const { id } = await (ctx as Ctx).params;
  const order = await prisma.order.findUnique({ where: { id }, include: orderInclude });
  if (!order) throw new HttpError(404, "Order not found");
  const { total } = computeTotals(order.items, order.discount, order.taxRate);
  const paid = order.payments.reduce((s, p) => s + p.amount, 0);
  return NextResponse.json({ order: { ...order, total, balanceDue: Math.max(0, Math.round((total - paid) * 100) / 100) } });
});

export const DELETE = apiRoute(async (request, ctx: any) => {
  await requireRoles(request, ["ADMIN", "MANAGER"]);
  const { id } = await (ctx as Ctx).params;
  await prisma.order.delete({ where: { id } });
  return new NextResponse(null, { status: 204 });
});
