'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, apiErrorMessage } from '@/lib/api-client';
import type { Order, OrderStatus } from '@/lib/types';
import { OrderStatusBadge, PaymentStatusBadge } from '@/components/status-badge';
import { formatCurrency, formatDateTime, titleCase } from '@/lib/format';
import NewOrderModal from '@/components/new-order-modal';

const STATUSES: OrderStatus[] = ['RECEIVED', 'IN_PROGRESS', 'READY_FOR_PICKUP', 'OUT_FOR_DELIVERY', 'COMPLETED', 'CANCELLED'];

export default function OrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<OrderStatus | ''>('');
  const [search, setSearch] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [error, setError] = useState('');

  async function load() {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams();
      if (status) qs.set('status', status);
      if (search) qs.set('search', search);
      const r = await api.get<{ orders: Order[] }>(`/orders${qs.toString() ? `?${qs}` : ''}`);
      setOrders(r.orders);
    } catch (e) { setError(apiErrorMessage(e)); }
    finally { setLoading(false); }
  }

  useEffect(() => { void load(); }, [status]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const t = setTimeout(() => void load(), 300); return () => clearTimeout(t); }, [search]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-xl font-semibold">Orders</h1><p className="text-sm text-slate-500">Track drop-offs through to delivery.</p></div>
        <button className="btn-primary" onClick={() => setShowNew(true)}>+ New Order</button>
      </div>
      <div className="flex flex-wrap gap-3">
        <input className="input max-w-xs" placeholder="Search order #, customer name/phone…" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className="input max-w-[200px]" value={status} onChange={(e) => setStatus(e.target.value as OrderStatus | '')}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{titleCase(s)}</option>)}
        </select>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="border-b border-slate-200 bg-slate-50 text-left text-slate-500">
            <th className="px-4 py-2.5 font-medium">Order</th><th className="px-4 py-2.5 font-medium">Customer</th><th className="px-4 py-2.5 font-medium">Status</th><th className="px-4 py-2.5 font-medium">Payment</th><th className="px-4 py-2.5 text-right font-medium">Total</th><th className="px-4 py-2.5 text-right font-medium">Balance</th><th className="px-4 py-2.5 font-medium">Created</th>
          </tr></thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id} className="cursor-pointer border-b border-slate-100 last:border-0 hover:bg-slate-50" onClick={() => router.push(`/orders/${o.id}`)}>
                <td className="px-4 py-2.5 font-medium"><Link href={`/orders/${o.id}`} className="text-sky-700 hover:underline" onClick={(e) => e.stopPropagation()}>{o.orderNumber}</Link></td>
                <td className="px-4 py-2.5">{o.customer.name}</td>
                <td className="px-4 py-2.5"><OrderStatusBadge status={o.status} /></td>
                <td className="px-4 py-2.5"><PaymentStatusBadge status={o.paymentStatus} /></td>
                <td className="px-4 py-2.5 text-right font-medium">{formatCurrency(o.total)}</td>
                <td className="px-4 py-2.5 text-right text-slate-500">{formatCurrency(o.balanceDue)}</td>
                <td className="px-4 py-2.5 text-slate-500">{formatDateTime(o.createdAt)}</td>
              </tr>
            ))}
            {!loading && orders.length === 0 && <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-400">No orders found.</td></tr>}
          </tbody>
        </table>
      </div>
      {showNew && <NewOrderModal onClose={() => setShowNew(false)} onCreated={(o) => { setShowNew(false); router.push(`/orders/${o.id}`); }} />}
    </div>
  );
}
