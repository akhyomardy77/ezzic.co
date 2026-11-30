import React, { useImperativeHandle, useRef, useState } from 'react';
import {
  Check,
  FlipHorizontal2,
  RotateCcw,
  RotateCw,
  Upload,
} from 'lucide-react';
import { resolveAssetUrl } from '../utils/assets';

export interface PresetImageOption {
  label: string;
  url: string;
}

export interface ProductImageEditorHandle {
  resolveEditedImage: () => Promise<string>;
}

interface ProductImageEditorProps {
  value: string;
  presets: PresetImageOption[];
  onChange: (nextUrl: string) => void;
}

interface EditorAdjustments {
  rotation: number;
  flipH: boolean;
  zoom: number;
  offsetX: number;
  offsetY: number;
  brightness: number;
  contrast: number;
  saturate: number;
}

const DEFAULT_ADJUSTMENTS: EditorAdjustments = {
  rotation: 0,
  flipH: false,
  zoom: 1,
  offsetX: 0,
  offsetY: 0,
  brightness: 100,
  contrast: 100,
  saturate: 100,
};

function isDefaultAdjustments(adj: EditorAdjustments): boolean {
  return (
    adj.rotation === 0 &&
    !adj.flipH &&
    adj.zoom === 1 &&
    adj.offsetX === 0 &&
    adj.offsetY === 0 &&
    adj.brightness === 100 &&
    adj.contrast === 100 &&
    adj.saturate === 100
  );
}

export const ProductImageEditor = React.forwardRef<
  ProductImageEditorHandle,
  ProductImageEditorProps
>(({ value, presets, onChange }, ref) => {
  const [adj, setAdj] = useState<EditorAdjustments>(DEFAULT_ADJUSTMENTS);
  const [urlInput, setUrlInput] = useState('');
  const [applying, setApplying] = useState(false);
  const [appliedFlash, setAppliedFlash] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const previewSrc = resolveAssetUrl(value);
  const hasPendingEdits = !isDefaultAdjustments(adj);

  const renderCanvasDataUrl = async (
    src: string,
    settings: EditorAdjustments
  ): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const outW = 720;
          const outH = 900;
          const canvas = document.createElement('canvas');
          canvas.width = outW;
          canvas.height = outH;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(src);
            return;
          }

          ctx.fillStyle = '#e6e6e6';
          ctx.fillRect(0, 0, outW, outH);
          ctx.filter = `brightness(${settings.brightness}%) contrast(${settings.contrast}%) saturate(${settings.saturate}%)`;

          ctx.save();
          const rad = (settings.rotation * Math.PI) / 180;
          const isRotated90 = Math.abs(settings.rotation) % 180 === 90;
          const baseW = isRotated90 ? img.height : img.width;
          const baseH = isRotated90 ? img.width : img.height;
          const coverScale = Math.max(outW / baseW, outH / baseH) * settings.zoom;

          ctx.translate(
            outW / 2 + (settings.offsetX / 100) * outW,
            outH / 2 + (settings.offsetY / 100) * outH
          );
          ctx.rotate(rad);
          ctx.scale(settings.flipH ? -coverScale : coverScale, coverScale);
          ctx.drawImage(img, -img.width / 2, -img.height / 2);
          ctx.restore();

          resolve(canvas.toDataURL('image/jpeg', 0.86));
        } catch {
          resolve(src);
        }
      };
      img.onerror = () => resolve(src);
      img.src = src;
    });
  };

  useImperativeHandle(ref, () => ({
    resolveEditedImage: async () => {
      if (!hasPendingEdits) return value;
      const edited = await renderCanvasDataUrl(previewSrc, adj);
      setAdj(DEFAULT_ADJUSTMENTS);
      onChange(edited);
      return edited;
    },
  }));

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const res = ev.target?.result;
      if (typeof res === 'string') {
        setAdj(DEFAULT_ADJUSTMENTS);
        onChange(res);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleApplyEdit = async () => {
    setApplying(true);
    try {
      const edited = await renderCanvasDataUrl(previewSrc, adj);
      onChange(edited);
      setAdj(DEFAULT_ADJUSTMENTS);
      setAppliedFlash(true);
      window.setTimeout(() => setAppliedFlash(false), 1800);
    } finally {
      setApplying(false);
    }
  };

  const handleUrlApply = () => {
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    if (trimmed.startsWith('https://') || trimmed.startsWith('/src/assets/')) {
      setAdj(DEFAULT_ADJUSTMENTS);
      onChange(trimmed);
      setUrlInput('');
    }
  };

  return (
    <div className="border border-white/15 bg-[#191919] p-3.5 space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-[#f7f1e1]">Editor Gambar Produk</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAdj(DEFAULT_ADJUSTMENTS)}
            disabled={!hasPendingEdits}
            className="px-2 py-1 border border-white/15 text-[11px] text-neutral-300 hover:text-white disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={handleApplyEdit}
            disabled={!hasPendingEdits || applying}
            className="px-2.5 py-1 bg-[#f7f1e1] hover:bg-white disabled:opacity-40 text-[#111111] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <Check className="w-3 h-3" />
            <span>{applying ? 'Memproses...' : appliedFlash ? 'Tersimpan' : 'Terapkan'}</span>
          </button>
        </div>
      </div>

      {/* Preview + Quick Sources */}
      <div className="grid grid-cols-1 sm:grid-cols-[136px_1fr] gap-3.5 items-start">
        <div className="relative aspect-[4/5] w-[136px] mx-auto sm:mx-0 bg-[#e6e6e6] overflow-hidden border border-white/15">
          <img
            src={previewSrc}
            alt="Preview gambar produk"
            referrerPolicy="no-referrer"
            style={{
              transform: `translate(${adj.offsetX}%, ${adj.offsetY}%) scale(${adj.zoom}) rotate(${adj.rotation}deg) scaleX(${adj.flipH ? -1 : 1})`,
              filter: `brightness(${adj.brightness}%) contrast(${adj.contrast}%) saturate(${adj.saturate}%)`,
            }}
            className="w-full h-full object-cover object-top transition-transform duration-150"
          />
        </div>

        <div className="space-y-2.5">
          <div className="flex flex-wrap gap-2">
            <label className="flex-1 min-w-[140px] h-9 px-3 bg-white hover:bg-[#f7f1e1] text-[#111111] text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>Unggah Foto Sendiri</span>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileUpload}
              />
            </label>
            <button
              type="button"
              onClick={() => setAdj((prev) => ({ ...prev, rotation: (prev.rotation + 90) % 360 }))}
              className="h-9 px-2.5 border border-white/15 hover:border-white/40 text-[11px] text-white inline-flex items-center gap-1 cursor-pointer"
              aria-label="Putar gambar 90 derajat"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>Putar</span>
            </button>
            <button
              type="button"
              onClick={() => setAdj((prev) => ({ ...prev, flipH: !prev.flipH }))}
              className={`h-9 px-2.5 border text-[11px] inline-flex items-center gap-1 cursor-pointer ${
                adj.flipH
                  ? 'border-[#f7f1e1] text-[#f7f1e1]'
                  : 'border-white/15 hover:border-white/40 text-white'
              }`}
              aria-label="Balik horizontal gambar"
            >
              <FlipHorizontal2 className="w-3.5 h-3.5" />
              <span>Balik</span>
            </button>
          </div>

          {/* Preset Thumbnail Strip */}
          <div>
            <p className="text-[11px] text-neutral-400 mb-1.5">Pilih Foto Studio:</p>
            <div className="flex flex-wrap gap-1.5">
              {presets.map((img) => {
                const active = value === img.url;
                return (
                  <button
                    key={img.url}
                    type="button"
                    onClick={() => {
                      setAdj(DEFAULT_ADJUSTMENTS);
                      onChange(img.url);
                    }}
                    title={img.label}
                    aria-label={`Pilih foto ${img.label}`}
                    className={`w-10 h-12 overflow-hidden border cursor-pointer transition-all ${
                      active ? 'border-[#f7f1e1] ring-1 ring-[#f7f1e1]' : 'border-white/15 opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={resolveAssetUrl(img.url)}
                      alt={img.label}
                      className="w-full h-full object-cover object-top"
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Direct HTTPS URL Input */}
          <div className="flex gap-1.5">
            <input
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="Atau tempel link gambar https://..."
              aria-label="URL gambar produk"
              className="flex-1 h-8 px-2.5 bg-[#141414] border border-white/15 text-[11px] text-white placeholder:text-neutral-500"
            />
            <button
              type="button"
              onClick={handleUrlApply}
              className="h-8 px-2.5 border border-white/20 hover:border-white/45 text-[11px] text-white cursor-pointer"
            >
              Pakai URL
            </button>
          </div>
        </div>
      </div>

      {/* Sliders: Crop/Zoom, Offset, Brightness, Contrast, Saturation */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-3 gap-y-2 pt-2 border-t border-white/10">
        <label className="text-[11px] text-neutral-300 space-y-1">
          <div className="flex justify-between">
            <span>Zoom / Crop</span>
            <span className="tabular-nums text-[#f7f1e1]">{adj.zoom.toFixed(1)}x</span>
          </div>
          <input
            type="range"
            min="1"
            max="2.2"
            step="0.1"
            value={adj.zoom}
            onChange={(e) => setAdj((prev) => ({ ...prev, zoom: Number(e.target.value) }))}
            className="w-full accent-[#f7f1e1]"
          />
        </label>

        <label className="text-[11px] text-neutral-300 space-y-1">
          <div className="flex justify-between">
            <span>Geser X</span>
            <span className="tabular-nums text-[#f7f1e1]">{adj.offsetX}%</span>
          </div>
          <input
            type="range"
            min="-35"
            max="35"
            step="1"
            value={adj.offsetX}
            onChange={(e) => setAdj((prev) => ({ ...prev, offsetX: Number(e.target.value) }))}
            className="w-full accent-[#f7f1e1]"
          />
        </label>

        <label className="text-[11px] text-neutral-300 space-y-1">
          <div className="flex justify-between">
            <span>Geser Y</span>
            <span className="tabular-nums text-[#f7f1e1]">{adj.offsetY}%</span>
          </div>
          <input
            type="range"
            min="-35"
            max="35"
            step="1"
            value={adj.offsetY}
            onChange={(e) => setAdj((prev) => ({ ...prev, offsetY: Number(e.target.value) }))}
            className="w-full accent-[#f7f1e1]"
          />
        </label>

        <label className="text-[11px] text-neutral-300 space-y-1">
          <div className="flex justify-between">
            <span>Cerah</span>
            <span className="tabular-nums text-[#f7f1e1]">{adj.brightness}%</span>
          </div>
          <input
            type="range"
            min="60"
            max="150"
            step="5"
            value={adj.brightness}
            onChange={(e) => setAdj((prev) => ({ ...prev, brightness: Number(e.target.value) }))}
            className="w-full accent-[#f7f1e1]"
          />
        </label>

        <label className="text-[11px] text-neutral-300 space-y-1">
          <div className="flex justify-between">
            <span>Kontras</span>
            <span className="tabular-nums text-[#f7f1e1]">{adj.contrast}%</span>
          </div>
          <input
            type="range"
            min="60"
            max="150"
            step="5"
            value={adj.contrast}
            onChange={(e) => setAdj((prev) => ({ ...prev, contrast: Number(e.target.value) }))}
            className="w-full accent-[#f7f1e1]"
          />
        </label>

        <label className="text-[11px] text-neutral-300 space-y-1">
          <div className="flex justify-between">
            <span>Warna</span>
            <span className="tabular-nums text-[#f7f1e1]">{adj.saturate}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="160"
            step="10"
            value={adj.saturate}
            onChange={(e) => setAdj((prev) => ({ ...prev, saturate: Number(e.target.value) }))}
            className="w-full accent-[#f7f1e1]"
          />
        </label>
      </div>
    </div>
  );
});

ProductImageEditor.displayName = 'ProductImageEditor';
