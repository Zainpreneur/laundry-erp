import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { apiRoute, HttpError, parseBody } from "@/lib/http";
import { requireUser } from "@/lib/auth";

const schema = z.object({ amount: z.number().positive(), method: z.enum(["CASH", "CARD", "MOBILE_MONEY", "BANK_TRANSFER", "ONLINE"]).default("CASH") });
const orderInclude = { customer: true, createdBy: { select: { id: true, name: true } }, items: { include: { service: true } }, payments: { orderBy: { createdAt: "desc" as const } } };
type Ctx = { params: Promise<{ id: string }> };

function computeTotal(items: { subtotal: number }[], discount: number, taxRate: number) {
  const itemsTotal = items.reduce((s, i) => s + i.subtotal, 0);
  const afterDiscount = Math.max(0, itemsTotal - discount);
  return Math.round((afterDiscount + afterDiscount * taxRate) * 100) / 100;
}

export const POST = apiRoute(async (request, ctx: any) => {
  const user = await requireUser(request);
  const { id } = await (ctx as Ctx).params;
  const data = await parseBody(request, schema);
  const order = await prisma.order.findUnique({ where: { id }, include: { items: true, payments: true } });
  if (!order) throw new HttpError(404, "Order not found");

  const total = computeTotal(order.items, order.discount, order.taxRate);
  const paid = order.payments.reduce((s, p) => s + p.amount, 0);
  if (paid + data.amount > total + 0.01) {
    throw new HttpError(400, `Payment of ${data.amount} exceeds remaining balance of ${Math.max(0, total - paid).toFixed(2)}`);
  }

  await prisma.payment.create({ data: { orderId: id, amount: data.amount, method: data.method, recordedById: user.sub } });
  const newPaid = paid + data.amount;
  const paymentStatus = newPaid <= 0 ? "UNPAID" : newPaid >= total - 0.01 ? "PAID" : "PARTIAL";
  const updated = await prisma.order.update({ where: { id }, data: { paymentStatus }, include: orderInclude });
  const upTotal = computeTotal(updated.items, updated.discount, updated.taxRate);
  const upPaid = updated.payments.reduce((s, p) => s + p.amount, 0);
  return NextResponse.json({ order: { ...updated, total: upTotal, balanceDue: Math.max(0, Math.round((upTotal - upPaid) * 100) / 100) } }, { status: 201 });
});
