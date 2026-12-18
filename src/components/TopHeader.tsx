import { Lock, Unlock } from 'lucide-react';
import type { ReportMode } from '../types/summary';

interface TopHeaderProps {
  activeView: 'executive' | 'admin';
  isAdminUnlocked: boolean;
  onSelectExecutive: (mode?: ReportMode) => void;
  onRequestAdmin: () => void;
}

export function TopHeader({
  activeView,
  isAdminUnlocked,
  onSelectExecutive,
  onRequestAdmin,
}: TopHeaderProps) {
  return (
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => onSelectExecutive()}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-800 rounded-md"
        >
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-[#064E3B] text-white font-bold text-sm tracking-tight">
            SP
          </span>
          <span className="text-base sm:text-lg font-bold tracking-tight text-slate-900">
            SawitPRO Weekly Summary
          </span>
        </button>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onRequestAdmin}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-800 ${
              activeView === 'admin'
                ? 'bg-slate-900 text-white hover:bg-slate-800'
                : 'bg-[#064E3B] text-white hover:bg-emerald-900'
            }`}
          >
            {isAdminUnlocked ? (
              <Unlock className="w-4 h-4 shrink-0" />
            ) : (
              <Lock className="w-4 h-4 shrink-0" />
            )}
            <span>Admin</span>
          </button>
        </div>
      </div>
    </header>
  );
}
