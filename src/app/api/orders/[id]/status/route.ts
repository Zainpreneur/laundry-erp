import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { apiRoute, parseBody } from "@/lib/http";
import { requireUser } from "@/lib/auth";

const schema = z.object({ status: z.enum(["RECEIVED", "IN_PROGRESS", "READY_FOR_PICKUP", "OUT_FOR_DELIVERY", "COMPLETED", "CANCELLED"]) });
const orderInclude = { customer: true, createdBy: { select: { id: true, name: true } }, items: { include: { service: true } }, payments: { orderBy: { createdAt: "desc" as const } } };
type Ctx = { params: Promise<{ id: string }> };

function totals(order: { items: { subtotal: number }[]; discount: number; taxRate: number; payments: { amount: number }[] }) {
  const itemsTotal = order.items.reduce((s, i) => s + i.subtotal, 0);
  const afterDiscount = Math.max(0, itemsTotal - order.discount);
  const total = Math.round((afterDiscount + afterDiscount * order.taxRate) * 100) / 100;
  const paid = order.payments.reduce((s, p) => s + p.amount, 0);
  return { total, balanceDue: Math.max(0, Math.round((total - paid) * 100) / 100) };
}

export const PATCH = apiRoute(async (request, ctx: any) => {
  await requireUser(request);
  const { id } = await (ctx as Ctx).params;
  const { status } = await parseBody(request, schema);
  const order = await prisma.order.update({ where: { id }, data: { status }, include: orderInclude });
  return NextResponse.json({ order: { ...order, ...totals(order) } });
});
