import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error?.message ?? 'Terjadi kesalahan tampilan.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#1d1d1d] text-white flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#141414] border border-white/15 p-6 text-center space-y-4">
            <h1 className="font-logo text-3xl text-white">EZZIC</h1>
            <p className="text-sm font-semibold text-[#f7f1e1]">
              Gagal memuat tampilan aplikasi
            </p>
            <p className="text-xs text-neutral-400">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-white text-[#111111] text-xs font-bold cursor-pointer"
            >
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
