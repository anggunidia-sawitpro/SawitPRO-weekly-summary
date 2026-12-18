import { useState, type FormEvent } from 'react';
import { Lock, X } from 'lucide-react';

interface PinModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function PinModal({ isOpen, onClose, onSuccess }: PinModalProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const expectedPin = (import.meta.env.VITE_ADMIN_PIN || '1234').trim();

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (pin.trim() === expectedPin) {
      setPin('');
      setError('');
      onSuccess();
    } else {
      setError('PIN tidak sesuai. Gunakan PIN default 1234 atau sesuai konfigurasi VITE_ADMIN_PIN.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white border border-slate-200 rounded-xl w-full max-w-md p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-[#064E3B] border border-emerald-200">
              <Lock className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Akses Admin / Input Data</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Masukkan PIN Admin untuk mengelola data mingguan
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            aria-label="Tutup modal PIN"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="admin-pin-input" className="block text-xs font-semibold text-slate-700 mb-1.5">
              PIN Admin (Default: 1234)
            </label>
            <input
              id="admin-pin-input"
              type="password"
              inputMode="numeric"
              autoFocus
              value={pin}
              onChange={(e) => {
                setPin(e.target.value);
                if (error) setError('');
              }}
              placeholder="••••"
              className="w-full h-11 px-3.5 text-base font-mono tracking-widest text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#064E3B]"
            />
            {error && <p className="mt-2 text-xs font-medium text-rose-700">{error}</p>}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold text-white bg-[#064E3B] rounded-lg hover:bg-emerald-900 transition-colors"
            >
              Buka Halaman Admin
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
