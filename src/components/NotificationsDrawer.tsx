import React from 'react';
import { Bell, CheckCheck, CreditCard, Package, Truck, AlertTriangle, X } from 'lucide-react';
import type { AppNotification } from '../types/ezzic';

interface NotificationsDrawerProps {
  open: boolean;
  notifications: AppNotification[];
  wsConnected: boolean;
  onClose: () => void;
  onMarkAllRead: () => void;
  onInspectOrder: (orderId?: string) => void;
}

export const NotificationsDrawer: React.FC<NotificationsDrawerProps> = ({
  open,
  notifications,
  wsConnected,
  onClose,
  onMarkAllRead,
  onInspectOrder,
}) => {
  if (!open) return null;

  const getIcon = (type: AppNotification['type']) => {
    switch (type) {
      case 'payment':
        return <CreditCard className="w-4 h-4 text-emerald-400" />;
      case 'shipping':
        return <Truck className="w-4 h-4 text-sky-400" />;
      case 'stock':
        return <AlertTriangle className="w-4 h-4 text-amber-400" />;
      default:
        return <Package className="w-4 h-4 text-[#f7f1e1]" />;
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Notifikasi Real-Time"
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex justify-end"
    >
      <div className="w-full max-w-md bg-[#141414] border-l border-white/15 h-full flex flex-col shadow-2xl">
        <div className="p-5 border-b border-white/10 flex items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#f7f1e1]" />
              <h2 className="text-base font-bold text-white">Notifikasi Pelanggan</h2>
            </div>
            <p className="text-[11px] text-neutral-400 mt-0.5 flex items-center gap-1.5">
              {wsConnected && (
                <span className="inline-block w-2 h-2 rounded-full bg-emerald-400" aria-hidden="true" />
              )}
              <span>
                {wsConnected ? 'Terhubung secara real-time' : 'Menghubungkan ulang pembaruan langsung...'}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel notifikasi"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center text-neutral-400 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 py-2.5 border-b border-white/10 flex items-center justify-between bg-[#191919]">
          <span className="text-xs text-neutral-400 tabular-nums">
            {notifications.length} aktivitas terbaru
          </span>
          <button
            type="button"
            onClick={onMarkAllRead}
            className="text-xs font-semibold text-[#f7f1e1] hover:underline flex items-center gap-1 cursor-pointer"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            <span>Tandai semua dibaca</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-white/10">
          {notifications.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-semibold text-white mb-1">Belum ada notifikasi</p>
              <p className="text-xs text-neutral-400">
                Pembaruan pembayaran otomatis dan pengiriman akan muncul di sini seketika.
              </p>
            </div>
          ) : (
            notifications.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => {
                  onClose();
                  onInspectOrder(n.orderId);
                }}
                className={`w-full text-left p-4 hover:bg-white/5 transition-colors flex items-start gap-3 cursor-pointer ${
                  n.read ? 'opacity-75' : 'bg-white/[0.03]'
                }`}
              >
                <div className="w-9 h-9 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center shrink-0 mt-0.5">
                  {getIcon(n.type)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-white truncate">{n.title}</p>
                    {!n.read && (
                      <span className="text-[10px] font-semibold text-emerald-400 shrink-0">
                        Baru
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-neutral-300 mt-1 leading-relaxed">{n.message}</p>
                  <p className="text-[10px] text-neutral-500 mt-1.5 tabular-nums">
                    {new Date(n.createdAt).toLocaleString('id-ID', {
                      day: '2-digit',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
