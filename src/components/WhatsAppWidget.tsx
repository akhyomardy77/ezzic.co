import React, { useState } from 'react';
import { Send, X } from 'lucide-react';
import { buildWhatsAppUrl } from '../utils/commerce';

const WA_NUMBER = '0895341225238';
const WA_DISPLAY = '0895-3412-25238';

export const WhatsAppWidget: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState(
    'Halo Admin EZZIC, saya ingin tanya stok dan ukuran produk.'
  );

  const waHref = buildWhatsAppUrl(WA_NUMBER, message);

  return (
    <div className="fixed bottom-[68px] md:bottom-5 right-4 sm:right-5 z-40 flex flex-col items-end gap-2.5">
      {open && (
        <div
          role="dialog"
          aria-label="Chat WhatsApp EZZIC"
          className="w-[288px] sm:w-[310px] bg-[#141414] border border-white/15 shadow-2xl overflow-hidden"
        >
          <div className="bg-[#1b2e22] border-b border-white/10 px-4 py-3 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-white leading-tight">Chat Admin EZZIC</p>
              <p className="text-[11px] text-emerald-300 tabular-nums mt-0.5">{WA_DISPLAY}</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Tutup chat WhatsApp"
              className="w-7 h-7 flex items-center justify-center text-neutral-300 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-3.5 space-y-3">
            <div className="bg-[#1d1d1d] border border-white/10 p-2.5 text-[11px] text-neutral-200 leading-relaxed">
              Assalamu&apos;alaikum! Tulis pesan Anda di bawah untuk langsung terhubung ke WhatsApp{' '}
              <span className="font-semibold text-[#f7f1e1] tabular-nums">{WA_DISPLAY}</span>.
            </div>

            <div>
              <label htmlFor="wa-quick-message" className="sr-only">
                Pesan WhatsApp
              </label>
              <textarea
                id="wa-quick-message"
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tulis pertanyaan Anda..."
                className="w-full p-2.5 bg-[#191919] border border-white/15 text-xs text-white placeholder:text-neutral-500 focus:outline-none focus:border-emerald-400 resize-none"
              />
            </div>

            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full h-10 bg-[#25D366] hover:bg-[#20bd5a] text-[#111111] text-xs font-bold flex items-center justify-center gap-2 transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Kirim via WhatsApp</span>
            </a>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Buka Chat WhatsApp 0895341225238"
        aria-expanded={open}
        className="h-10 px-3.5 rounded-full bg-[#25D366] hover:bg-[#20bd5a] text-[#111111] shadow-xl flex items-center gap-2 text-xs font-bold transition-transform hover:scale-[1.03] cursor-pointer"
      >
        <svg
          viewBox="0 0 24 24"
          className="w-4 h-4 fill-current shrink-0"
          aria-hidden="true"
        >
          <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.469 3.484 1.344 5l-1.406 5.156 5.281-1.391c1.469.797 3.109 1.219 4.75 1.219 5.516 0 9.969-4.453 9.969-9.984s-4.453-9.969-9.969-9.969zm5.813 14.125c-.25.703-1.438 1.344-2 1.422-.516.078-1.172.109-1.891-.125-.438-.141-1-.328-1.719-.641-3.031-1.313-5-4.375-5.156-4.578-.156-.203-1.234-1.641-1.234-3.125s.781-2.219 1.063-2.516c.281-.297.609-.375.813-.375s.406 0 .578.016c.188.016.438-.078.688.516.25.609.859 2.094.938 2.25.078.156.125.344.031.547-.094.203-.141.328-.297.5-.156.172-.313.391-.453.516-.156.156-.313.313-.141.609.172.297.781 1.281 1.672 2.078 1.156 1.031 2.125 1.344 2.422 1.5.297.156.469.125.641-.078.172-.203.75-.875.953-1.172.203-.297.406-.25.672-.156.266.094 1.719.813 2.016.953.297.156.484.234.563.359.078.125.078.734-.172 1.438z" />
        </svg>
        <span>Chat WA</span>
      </button>
    </div>
  );
};
