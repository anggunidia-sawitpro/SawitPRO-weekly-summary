import { useState } from 'react';
import { AdminInputView } from './components/AdminInputView';
import { ExecutiveDashboard } from './components/ExecutiveDashboard';
import { PinModal } from './components/PinModal';
import { TopHeader } from './components/TopHeader';
import {
  loadLocalReports,
  resetSeedReports,
  upsertReportLocal,
} from './services/storageService';
import type { ReportMode, WeeklyReport } from './types/summary';

export default function App() {
  const [reports, setReports] = useState<WeeklyReport[]>(() => loadLocalReports());
  const [activeView, setActiveView] = useState<'executive' | 'admin'>('executive');
  const [activeMode, setActiveMode] = useState<ReportMode>('leads_mapping');
  const [selectedWeek, setSelectedWeek] = useState<string>('Week 50');

  const [isAdminUnlocked, setIsAdminUnlocked] = useState<boolean>(false);
  const [isPinModalOpen, setIsPinModalOpen] = useState<boolean>(false);

  const handleSelectExecutive = (mode?: ReportMode) => {
    if (mode) setActiveMode(mode);
    setActiveView('executive');
  };

  const handleRequestAdmin = () => {
    if (isAdminUnlocked) {
      setActiveView('admin');
    } else {
      setIsPinModalOpen(true);
    }
  };

  const handlePublishReport = async (report: WeeklyReport): Promise<void> => {
    const updated = upsertReportLocal(report);
    setReports(updated);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <TopHeader
        activeView={activeView}
        isAdminUnlocked={isAdminUnlocked}
        onSelectExecutive={handleSelectExecutive}
        onRequestAdmin={handleRequestAdmin}
      />

      <div className="flex-1">
        {activeView === 'executive' ? (
          <ExecutiveDashboard
            reports={reports}
            mode={activeMode}
            onModeChange={setActiveMode}
            selectedWeek={selectedWeek}
            onWeekChange={setSelectedWeek}
            onOpenAdmin={handleRequestAdmin}
          />
        ) : (
          <AdminInputView
            onPublishReport={handlePublishReport}
            onResetSeed={() => setReports(resetSeedReports())}
            onGoToDashboard={(targetMode, targetWeek) => {
              setActiveMode(targetMode);
              setSelectedWeek(targetWeek.trim() || 'ALL');
              setActiveView('executive');
            }}
          />
        )}
      </div>

      <PinModal
        isOpen={isPinModalOpen}
        onClose={() => setIsPinModalOpen(false)}
        onSuccess={() => {
          setIsAdminUnlocked(true);
          setIsPinModalOpen(false);
          setActiveView('admin');
        }}
      />
    </div>
  );
}
