import React, { useState } from 'react';
import { CreditCard, Package, Search, Truck, X } from 'lucide-react';
import type { Order } from '../types/ezzic';
import { formatIDR, getPaymentMethodLabel, getStatusLabel } from '../utils/commerce';

interface OrdersModalProps {
  open: boolean;
  orders: Order[];
  clientId: string;
  onClose: () => void;
  onPayOrder: (order: Order) => void;
}

const TIMELINE_STEPS: Order['status'][] = [
  'pending_payment',
  'paid',
  'processing',
  'shipped',
  'completed',
];

export const OrdersModal: React.FC<OrdersModalProps> = ({
  open,
  orders,
  clientId,
  onClose,
  onPayOrder,
}) => {
  const [searchCode, setSearchCode] = useState('');
  const [searchedOrders, setSearchedOrders] = useState<Order[] | null>(null);
  const [searching, setSearching] = useState(false);

  if (!open) return null;

  const displayedOrders = searchedOrders ?? orders;

  const handleTrackSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchCode.trim()) {
      setSearchedOrders(null);
      return;
    }
    setSearching(true);
    try {
      const res = await fetch(
        `/api/orders/my?orderNumber=${encodeURIComponent(searchCode.trim())}&clientId=${encodeURIComponent(clientId)}`
      );
      const data = await res.json();
      setSearchedOrders(data.orders ?? []);
    } finally {
      setSearching(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pesanan Saya"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-[#141414] border border-white/15 w-full max-w-2xl max-h-[88vh] flex flex-col shadow-2xl">
        <div className="p-5 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Package className="w-4 h-4 text-[#f7f1e1]" />
            <h2 className="text-base font-bold text-white">Status &amp; Lacak Pesanan</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup daftar pesanan"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center text-neutral-400 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleTrackSearch} className="p-4 border-b border-white/10 bg-[#191919] flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchCode}
              onChange={(e) => {
                setSearchCode(e.target.value);
                if (!e.target.value.trim()) setSearchedOrders(null);
              }}
              placeholder="Cari nomor pesanan (contoh: EZZ-2611...)"
              className="w-full h-10 pl-9 pr-3 bg-[#141414] border border-white/15 text-xs text-white focus:outline-none focus:border-[#f7f1e1]"
            />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="px-4 h-10 bg-white text-[#111111] text-xs font-bold cursor-pointer whitespace-nowrap"
          >
            {searching ? 'Mencari...' : 'Lacak'}
          </button>
        </form>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {displayedOrders.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm font-semibold text-white mb-1">Belum ada pesanan</p>
              <p className="text-xs text-neutral-400">
                Pesanan yang Anda buat akan muncul di sini beserta pembaruan resi secara langsung.
              </p>
            </div>
          ) : (
            displayedOrders.map((order) => {
              const currentStepIdx = TIMELINE_STEPS.indexOf(order.status);
              return (
                <div
                  key={order.id}
                  className="p-4 bg-[#191919] border border-white/10 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-mono text-xs font-bold text-[#f7f1e1]">
                        {order.orderNumber}
                      </p>
                      <p className="text-[11px] text-neutral-400 tabular-nums">
                        {new Date(order.createdAt).toLocaleString('id-ID')} ·{' '}
                        {getPaymentMethodLabel(order.paymentMethod)}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-bold ${
                        order.status === 'cancelled'
                          ? 'text-red-400'
                          : order.status === 'pending_payment'
                            ? 'text-amber-300'
                            : 'text-emerald-400'
                      }`}
                    >
                      {getStatusLabel(order.status)}
                    </span>
                  </div>

                  {/* Step Progress Bar */}
                  {order.status !== 'cancelled' && (
                    <div className="grid grid-cols-5 gap-1 pt-1">
                      {TIMELINE_STEPS.map((stepStatus, i) => {
                        const reached = currentStepIdx >= i;
                        return (
                          <div key={stepStatus} className="space-y-1">
                            <div
                              className={`h-1.5 rounded-full ${
                                reached ? 'bg-[#f7f1e1]' : 'bg-white/10'
                              }`}
                            />
                            <p
                              className={`text-[10px] truncate ${
                                reached ? 'text-white font-semibold' : 'text-neutral-500'
                              }`}
                            >
                              {getStatusLabel(stepStatus)}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <div className="space-y-1 pt-2 border-t border-white/10">
                    {order.items.map((it, idx) => (
                      <div key={idx} className="flex justify-between text-xs text-neutral-300">
                        <span>
                          {it.name} ({it.size} · {it.colorName}) × {it.quantity}
                        </span>
                        <span className="tabular-nums">{formatIDR(it.lineTotal)}</span>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
                    <div className="text-xs">
                      <span className="text-neutral-400">Total: </span>
                      <span className="font-bold text-white tabular-nums">
                        {formatIDR(order.total)}
                      </span>
                      {order.trackingNumber && (
                        <span className="ml-3 inline-flex items-center gap-1 text-sky-400 font-mono">
                          <Truck className="w-3.5 h-3.5" />
                          {order.trackingNumber}
                        </span>
                      )}
                    </div>

                    {order.status === 'pending_payment' && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onPayOrder(order);
                        }}
                        className="px-3.5 py-2 bg-white text-[#111111] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <CreditCard className="w-3.5 h-3.5" />
                        <span>Bayar Sekarang</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
