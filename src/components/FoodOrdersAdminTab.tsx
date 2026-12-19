import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Edit3,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  Trash2,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { formatCurrencyINR } from '../utils/studioLogic';

export type CafeOrderStatus = 'active' | 'preparing' | 'ready' | 'delivered' | 'cancelled';

export interface CafeOrderRecord {
  id: string;
  orderCode: string;
  customerName: string;
  customerPhone: string;
  seatingLocation?: string;
  slotLabel?: string;
  specialNote?: string;
  items: Array<{
    id: string;
    name: string;
    price: number;
    qty: number;
    itemTotal: number;
  }>;
  totalAmount: number;
  paymentMethod?: string;
  paymentStatus: 'pending' | 'paid' | 'failed';
  razorpayOrderId?: string | null;
  razorpayPaymentId?: string | null;
  status: CafeOrderStatus;
  createdAt: string;
  updatedAt?: string;
}

interface FoodOrdersAdminTabProps {
  initialOrders?: CafeOrderRecord[];
  onOrdersChange?: (orders: CafeOrderRecord[]) => void;
}

const ACTIVE_STATUSES = new Set<CafeOrderStatus>(['active', 'preparing', 'ready']);

const STATUS_BADGE: Record<CafeOrderStatus, { label: string; cls: string }> = {
  active: {
    label: 'Active',
    cls: 'bg-[#D8FF48]/15 text-[#D8FF48] border-[#D8FF48]/35',
  },
  preparing: {
    label: 'Preparing',
    cls: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
  },
  ready: {
    label: 'Ready',
    cls: 'bg-sky-500/15 text-sky-300 border-sky-500/35',
  },
  delivered: {
    label: 'Delivered',
    cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
  },
  cancelled: {
    label: 'Cancelled',
    cls: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
  },
};

export const FoodOrdersAdminTab: React.FC<FoodOrdersAdminTabProps> = ({
  initialOrders = [],
  onOrdersChange,
}) => {
  const [orders, setOrders] = useState<CafeOrderRecord[]>(initialOrders);
  const [loading, setLoading] = useState(initialOrders.length === 0);
  const [refreshing, setRefreshing] = useState(false);
  const [filterTab, setFilterTab] = useState<'active' | 'delivered' | 'cancelled' | 'all'>('active');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<{
    status: CafeOrderStatus;
    seatingLocation: string;
    slotLabel: string;
    specialNote: string;
  }>({
    status: 'active',
    seatingLocation: '',
    slotLabel: '',
    specialNote: '',
  });
  const [toast, setToast] = useState<string | null>(null);

  const getAuthHeaders = () => {
    const token = window.sessionStorage.getItem('kesari_admin_token');
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  };

  const fetchOrders = async (showSpinner = false) => {
    if (showSpinner) setRefreshing(true);
    try {
      const res = await fetch('/api/admin/cafe-orders', { headers: getAuthHeaders() });
      const data = await res.json();
      if (res.ok && data?.ok && Array.isArray(data.cafeOrders)) {
        setOrders(data.cafeOrders);
        onOrdersChange?.(data.cafeOrders);
      }
    } catch {
      // keep existing
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchOrders(false);
  }, []);

  useEffect(() => {
    if (initialOrders.length > 0 && orders.length === 0) {
      setOrders(initialOrders);
    }
  }, [initialOrders]);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2400);
  };

  const updateOrder = async (
    orderId: string,
    patch: Partial<{
      status: CafeOrderStatus;
      seatingLocation: string;
      slotLabel: string;
      specialNote: string;
    }>,
    successMsg?: string,
  ) => {
    setBusyId(orderId);
    try {
      const res = await fetch(`/api/admin/cafe-orders/${encodeURIComponent(orderId)}`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: JSON.stringify(patch),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.ok && data?.order) {
        setOrders((prev) => {
          const next = prev.map((o) => (o.id === orderId ? data.order : o));
          onOrdersChange?.(next);
          return next;
        });
        if (editingId === orderId) setEditingId(null);
        notify(successMsg || `Order ${data.order.orderCode} updated`);
      } else {
        notify(data?.error || 'Could not update order.');
      }
    } catch {
      notify('Could not update order. Check server connection.');
    } finally {
      setBusyId(null);
    }
  };

  const deleteOrder = async (orderId: string, orderCode: string) => {
    setBusyId(orderId);
    try {
      const res = await fetch(`/api/admin/cafe-orders/${encodeURIComponent(orderId)}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        setOrders((prev) => {
          const next = prev.filter((o) => o.id !== orderId);
          onOrdersChange?.(next);
          return next;
        });
        notify(`Removed #${orderCode}`);
      } else {
        const data = await res.json().catch(() => ({}));
        notify(data?.error || 'Could not delete order.');
      }
    } catch {
      notify('Could not delete order.');
    } finally {
      setBusyId(null);
    }
  };

  const counts = useMemo(() => {
    let active = 0;
    let delivered = 0;
    let cancelled = 0;
    for (const o of orders) {
      const isPaid = o.paymentStatus === 'paid';
      if (isPaid && ACTIVE_STATUSES.has(o.status)) active += 1;
      else if (isPaid && o.status === 'delivered') delivered += 1;
      else if (o.status === 'cancelled') cancelled += 1;
    }
    return { active, delivered, cancelled, all: orders.length };
  }, [orders]);

  const visibleOrders = useMemo(() => {
    const q = search.toLowerCase().trim();
    return orders.filter((o) => {
      const isPaid = o.paymentStatus === 'paid';
      if (filterTab === 'active' && (!isPaid || !ACTIVE_STATUSES.has(o.status))) return false;
      if (filterTab === 'delivered' && (!isPaid || o.status !== 'delivered')) return false;
      if (filterTab === 'cancelled' && o.status !== 'cancelled') return false;
      if (!q) return true;
      return (
        o.orderCode?.toLowerCase().includes(q) ||
        o.customerName?.toLowerCase().includes(q) ||
        o.customerPhone?.includes(q) ||
        (o.seatingLocation || '').toLowerCase().includes(q) ||
        (o.items || []).some((it) => it.name.toLowerCase().includes(q))
      );
    });
  }, [orders, filterTab, search]);

  return (
    <div className="space-y-4">
      {/* Header + Refresh */}
      <div className="rounded-3xl bg-[#0B0C10] border border-white/10 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D8FF48]">
              KESARI CAFE KITCHEN &amp; COUNTER
            </p>
            <h2 className="text-xl font-bold text-white mt-0.5">
              Food Orders ({counts.active} Active)
            </h2>
          </div>

          <button
            type="button"
            onClick={() => fetchOrders(true)}
            disabled={refreshing}
            className="h-9 px-4 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
          </button>
        </div>

        {/* Filter Tabs (Active remains main default tab) + Search */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {[
              { id: 'active', label: `Active (${counts.active})` },
              { id: 'delivered', label: `Delivered (${counts.delivered})` },
              { id: 'cancelled', label: `Cancelled (${counts.cancelled})` },
              { id: 'all', label: `All (${counts.all})` },
            ].map((t) => {
              const isSelected = filterTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setFilterTab(t.id as typeof filterTab)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
                    isSelected
                      ? 'bg-[#D8FF48] text-[#07070A]'
                      : 'bg-white/[0.05] text-white/70 hover:text-white border border-white/10'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-white/40 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search code, guest, item, table..."
              className="w-full h-9 pl-8 pr-3 rounded-full bg-white/[0.04] border border-white/10 text-xs text-white placeholder:text-white/40 focus:outline-none focus:border-[#D8FF48]/60"
            />
          </div>
        </div>

        {toast && (
          <div className="px-3.5 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs font-medium text-emerald-300">
            {toast}
          </div>
        )}
      </div>

      {/* Orders List */}
      {loading ? (
        <div className="rounded-3xl bg-[#0B0C10] border border-white/10 p-10 text-center text-xs text-white/50">
          Loading food orders...
        </div>
      ) : visibleOrders.length === 0 ? (
        <div className="rounded-3xl bg-[#0B0C10] border border-white/10 p-10 text-center space-y-2">
          <UtensilsCrossed className="w-7 h-7 text-white/30 mx-auto" />
          <p className="text-sm font-semibold text-white">
            {filterTab === 'active' ? 'No active food orders right now' : 'No food orders match this view'}
          </p>
          <p className="text-xs text-white/45">
            New Razorpay cafe orders appear here automatically as soon as guests check out.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {visibleOrders.map((order) => {
            const badge = STATUS_BADGE[order.status] || STATUS_BADGE.active;
            const isEditing = editingId === order.id;
            const isBusy = busyId === order.id;

            return (
              <div
                key={order.id}
                className={`rounded-2xl bg-[#0B0C10] border p-4 space-y-3 transition-colors ${
                  ACTIVE_STATUSES.has(order.status)
                    ? 'border-[#D8FF48]/25'
                    : 'border-white/10 opacity-85'
                }`}
              >
                {/* Top row: Code + Status + Payment */}
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-white font-mono">
                        #{order.orderCode}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                          order.paymentStatus === 'paid'
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                            : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                        }`}
                      >
                        {order.paymentStatus === 'paid' ? 'Paid · Razorpay' : 'Payment Pending'}
                      </span>
                    </div>
                    <p className="text-[11px] text-white/45 mt-1 flex items-center gap-1.5">
                      <Clock className="w-3 h-3" />
                      <span>
                        {new Date(order.createdAt).toLocaleString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                      {order.slotLabel && <span>· {order.slotLabel}</span>}
                    </p>
                  </div>

                  <span className="text-base font-extrabold text-[#D8FF48] tabular-nums shrink-0">
                    {formatCurrencyINR(order.totalAmount)}
                  </span>
                </div>

                {/* Guest + Table */}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-white/80">
                  <span className="font-semibold text-white">{order.customerName}</span>
                  <a
                    href={`tel:${order.customerPhone}`}
                    className="inline-flex items-center gap-1 text-white/65 hover:text-white font-mono"
                  >
                    <Phone className="w-3 h-3" />
                    <span>{order.customerPhone}</span>
                  </a>
                  {order.seatingLocation && (
                    <span className="inline-flex items-center gap-1 text-[#D8FF48]">
                      <MapPin className="w-3 h-3" />
                      <span>{order.seatingLocation}</span>
                    </span>
                  )}
                </div>

                {order.specialNote && (
                  <div className="px-2.5 py-1.5 rounded-lg bg-white/[0.04] border border-white/10 text-[11px] text-amber-200/90">
                    Note: {order.specialNote}
                  </div>
                )}

                {/* Items */}
                <div className="rounded-xl bg-white/[0.03] border border-white/8 p-2.5 space-y-1 text-xs">
                  {(order.items || []).map((it, idx) => (
                    <div key={`${it.id}-${idx}`} className="flex justify-between text-white/85">
                      <span>
                        <span className="font-bold text-[#D8FF48]">{it.qty}×</span> {it.name}
                      </span>
                      <span className="text-white/70 tabular-nums">₹{it.itemTotal}</span>
                    </div>
                  ))}
                  {order.razorpayPaymentId && (
                    <div className="pt-1.5 mt-1 border-t border-white/8 text-[10px] text-white/40 font-mono">
                      RZP Pay ID: {order.razorpayPaymentId}
                    </div>
                  )}
                </div>

                {/* Inline Change Editor */}
                {isEditing ? (
                  <div className="rounded-xl bg-white/[0.04] border border-white/15 p-3 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-white/70">
                        Change Order Details
                      </span>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="text-white/50 hover:text-white"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={editDraft.status}
                        onChange={(e) =>
                          setEditDraft((d) => ({
                            ...d,
                            status: e.target.value as CafeOrderStatus,
                          }))
                        }
                        className="h-9 px-2.5 rounded-lg bg-[#111218] border border-white/15 text-xs text-white"
                      >
                        <option value="active">Active</option>
                        <option value="preparing">Preparing</option>
                        <option value="ready">Ready</option>
                        <option value="delivered">Delivered</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                      <input
                        type="text"
                        placeholder="Table / Seating"
                        value={editDraft.seatingLocation}
                        onChange={(e) =>
                          setEditDraft((d) => ({ ...d, seatingLocation: e.target.value }))
                        }
                        className="h-9 px-2.5 rounded-lg bg-black/40 border border-white/15 text-xs text-white"
                      />
                    </div>
                    <input
                      type="text"
                      placeholder="Slot / Event"
                      value={editDraft.slotLabel}
                      onChange={(e) =>
                        setEditDraft((d) => ({ ...d, slotLabel: e.target.value }))
                      }
                      className="w-full h-9 px-2.5 rounded-lg bg-black/40 border border-white/15 text-xs text-white"
                    />
                    <input
                      type="text"
                      placeholder="Special note"
                      value={editDraft.specialNote}
                      onChange={(e) =>
                        setEditDraft((d) => ({ ...d, specialNote: e.target.value }))
                      }
                      className="w-full h-9 px-2.5 rounded-lg bg-black/40 border border-white/15 text-xs text-white"
                    />
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        updateOrder(order.id, editDraft, `Saved changes to #${order.orderCode}`)
                      }
                      className="w-full h-9 rounded-lg bg-[#D8FF48] hover:bg-[#C8EE38] text-[#07070A] font-bold text-xs"
                    >
                      {isBusy ? 'Saving...' : 'Save Changes'}
                    </button>
                  </div>
                ) : (
                  /* Quick Action Buttons */
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    {order.status !== 'preparing' && ACTIVE_STATUSES.has(order.status) && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          updateOrder(order.id, { status: 'preparing' }, `#${order.orderCode} → Preparing`)
                        }
                        className="h-8 px-3 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-200 text-[11px] font-semibold"
                      >
                        Preparing
                      </button>
                    )}

                    {order.status !== 'ready' && ACTIVE_STATUSES.has(order.status) && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          updateOrder(order.id, { status: 'ready' }, `#${order.orderCode} → Ready`)
                        }
                        className="h-8 px-3 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-200 text-[11px] font-semibold"
                      >
                        Ready
                      </button>
                    )}

                    {order.status !== 'delivered' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          updateOrder(order.id, { status: 'delivered' }, `#${order.orderCode} marked Delivered`)
                        }
                        className="h-8 px-3 rounded-lg bg-[#D8FF48] hover:bg-[#C8EE38] text-[#07070A] text-[11px] font-bold inline-flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Delivered</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => {
                        setEditingId(order.id);
                        setEditDraft({
                          status: order.status,
                          seatingLocation: order.seatingLocation || '',
                          slotLabel: order.slotLabel || '',
                          specialNote: order.specialNote || '',
                        });
                      }}
                      className="h-8 px-3 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-white text-[11px] font-semibold inline-flex items-center gap-1 ml-auto"
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>Change</span>
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => deleteOrder(order.id, order.orderCode)}
                      aria-label={`Delete order ${order.orderCode}`}
                      className="h-8 w-8 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-rose-300 flex items-center justify-center"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
