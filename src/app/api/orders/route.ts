import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { apiRoute, HttpError, parseBody } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { generateOrderNumber } from "@/lib/order-number";

const orderItemSchema = z.object({ serviceId: z.string().min(1), quantity: z.number().positive() });
const createSchema = z.object({
  customerId: z.string().min(1),
  items: z.array(orderItemSchema).min(1),
  pickupDate: z.string().datetime().optional().or(z.literal("")).optional(),
  deliveryDate: z.string().datetime().optional().or(z.literal("")).optional(),
  notes: z.string().optional(),
  discount: z.number().min(0).optional(),
  taxRate: z.number().min(0).max(1).optional(),
});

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

export const GET = apiRoute(async (request) => {
  await requireUser(request);
  const sp = new URL(request.url).searchParams;
  const status = sp.get("status") || undefined;
  const customerId = sp.get("customerId") || undefined;
  const search = sp.get("search") || undefined;

  const orders = await prisma.order.findMany({
    where: {
      status: status as any,
      customerId,
      OR: search ? [{ orderNumber: { contains: search } }, { customer: { name: { contains: search } } }, { customer: { phone: { contains: search } } }] : undefined,
    },
    orderBy: { createdAt: "desc" },
    include: orderInclude,
  });

  const withTotals = orders.map((o) => {
    const { total } = computeTotals(o.items, o.discount, o.taxRate);
    const paid = o.payments.reduce((s, p) => s + p.amount, 0);
    return { ...o, total, balanceDue: Math.max(0, Math.round((total - paid) * 100) / 100) };
  });
  return NextResponse.json({ orders: withTotals });
});

export const POST = apiRoute(async (request) => {
  const user = await requireUser(request);
  const data = await parseBody(request, createSchema);

  const services = await prisma.service.findMany({ where: { id: { in: data.items.map((i) => i.serviceId) } } });
  if (services.length !== new Set(data.items.map((i) => i.serviceId)).size) throw new HttpError(400, "One or more selected services could not be found");
  const customer = await prisma.customer.findUnique({ where: { id: data.customerId } });
  if (!customer) throw new HttpError(404, "Customer not found");

  const itemsData = data.items.map((i) => {
    const svc = services.find((s) => s.id === i.serviceId)!;
    const subtotal = Math.round(svc.price * i.quantity * 100) / 100;
    return { serviceId: svc.id, quantity: i.quantity, unitPrice: svc.price, subtotal };
  });

  const order = await prisma.order.create({
    data: {
      orderNumber: generateOrderNumber(),
      customerId: data.customerId,
      notes: data.notes,
      discount: data.discount ?? 0,
      taxRate: data.taxRate ?? 0,
      pickupDate: data.pickupDate ? new Date(data.pickupDate) : undefined,
      deliveryDate: data.deliveryDate ? new Date(data.deliveryDate) : undefined,
      createdById: user.sub,
      items: { create: itemsData },
    },
    include: orderInclude,
  });

  const { total } = computeTotals(order.items, order.discount, order.taxRate);
  return NextResponse.json({ order: { ...order, total, balanceDue: total } }, { status: 201 });
});
