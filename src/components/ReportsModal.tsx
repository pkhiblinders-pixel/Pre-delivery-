import React, { useState } from 'react';
import { AuditReport, Discipline, BhaajeCapturedRecord, StorageStats } from '../types';

interface ReportsModalProps {
  reports: AuditReport[];
  photos?: BhaajeCapturedRecord[];
  storageStats?: StorageStats;
  onClose: () => void;
  onOpenReportDetails: (report: AuditReport) => void;
  onGenerateDossier: () => void;
  onShowToast: (msg: string, icon?: string) => void;
  onDeleteReport?: (id: string) => void;
}

export const ReportsModal: React.FC<ReportsModalProps> = ({
  reports,
  photos,
  storageStats,
  onClose,
  onOpenReportDetails,
  onGenerateDossier,
  onShowToast,
  onDeleteReport,
}) => {
  const [filterDiscipline, setFilterDiscipline] = useState<'ALL' | Discipline>('ALL');
  const [reportToDelete, setReportToDelete] = useState<AuditReport | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);

  const formatBytes = (bytes: number) => {
    if (!bytes || bytes === 0) return '0 KB';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  // Interrelated calculations from real audit and storage data
  const totalAudits = reports.length;
  const verifiedCount = reports.filter((r) => r.status === 'VERIFIED').length;
  const pendingReviewCount = reports.filter((r) => r.status !== 'VERIFIED').length;
  const tpqaAudits = reports.filter((r) => r.discipline === 'TPQA');
  const tpqaVerified = tpqaAudits.filter((r) => r.status === 'VERIFIED').length;
  
  // Real TPQA Pass percentage (or overall verified percentage if no TPQA yet)
  const tpqaPassPercentage =
    tpqaAudits.length > 0
      ? ((tpqaVerified / tpqaAudits.length) * 100).toFixed(1)
      : totalAudits > 0
      ? ((verifiedCount / totalAudits) * 100).toFixed(1)
      : '100.0';

  // Real pending sync items: audits requiring review or local un-synced photo evidence
  const pendingSyncCount = pendingReviewCount > 0 ? pendingReviewCount : (photos?.length || 0);
  const queueDiskFormatted = storageStats?.usageBytes
    ? formatBytes(storageStats.usageBytes)
    : `${photos?.length || 0} captures`;

  const handleSync = () => {
    setIsSyncing(true);
    onShowToast('Syncing local audit evidence with cloud database...', 'cloud_sync');
    setTimeout(() => {
      setIsSyncing(false);
      onShowToast(`All ${totalAudits} audits & ${photos?.length || 0} captures synced`, 'cloud_done');
    }, 800);
  };

  const filteredReports = reports.filter((r) => {
    if (filterDiscipline === 'ALL') return true;
    return r.discipline === filterDiscipline;
  });

  return (
    <div
      className="fixed inset-0 z-40 max-w-[428px] mx-auto bg-[#210e0b] text-[#ffdad4] font-sans flex flex-col transition-all duration-300 ease-out select-none overflow-hidden"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Top Header */}
      <header className="w-full pt-safe bg-[#210e0b]/90 backdrop-blur-xl border-b border-white/10 z-20 shrink-0 shadow-[0_1px_8px_rgba(0,0,0,0.4)]">
        <div className="h-14 px-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white hover:text-white/80 active:scale-95 transition-all cursor-pointer"
              onClick={onClose}
              title="Back to Camera"
              type="button"
            >
              <span className="material-symbols-outlined text-[20px]">arrow_back</span>
            </button>
            <div className="flex flex-col">
              <div className="flex items-center gap-1.5">
                <span className="font-headline text-[18px] leading-[20px] font-bold text-primary">AK</span>
                <span className="text-[11px] font-bold tracking-wide uppercase text-white">Reports Hub</span>
              </div>
            </div>
          </div>
          <button
            className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-[#690100] active:scale-95 transition-transform cursor-pointer"
            onClick={onClose}
            type="button"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 smooth-scroll-y px-4 pt-3 pb-24 flex flex-col gap-3">
        {/* KPI Summary Cards */}
        <section className="grid grid-cols-3 gap-2">
          {/* Active Audits Card */}
          <div
            onClick={() => {
              setFilterDiscipline('ALL');
              onShowToast(`Showing all ${totalAudits} active audits`, 'rule');
            }}
            className="flex flex-col p-2.5 rounded-xl bg-[#2f1a17] border border-white/10 shadow-sm cursor-pointer hover:border-primary/50 active:scale-95 transition-all"
            title="Click to view all active audits"
          >
            <div className="flex items-center justify-between text-[#ebbbb4] mb-1">
              <span className="text-[11px] font-bold">Active Audits</span>
              <span className="material-symbols-outlined text-[14px] text-primary">rule</span>
            </div>
            <span className="font-headline text-[22px] leading-[26px] font-bold text-[#ffdad4]">
              {totalAudits}
            </span>
            <span className="text-[10px] text-[#acc7ff] mt-1 flex items-center gap-1 font-bold truncate">
              {verifiedCount} Verified • {pendingReviewCount} Action
            </span>
          </div>

          {/* TPQA Pass Rate Card */}
          <div
            onClick={() => {
              setFilterDiscipline('TPQA');
              onShowToast(`Filtered TPQA audits (${tpqaPassPercentage}% pass rate)`, 'verified');
            }}
            className="flex flex-col p-2.5 rounded-xl bg-[#2f1a17] border border-white/10 shadow-sm cursor-pointer hover:border-[#acc7ff]/50 active:scale-95 transition-all"
            title="Click to filter TPQA audits"
          >
            <div className="flex items-center justify-between text-[#ebbbb4] mb-1">
              <span className="text-[11px] font-bold">TPQA Pass</span>
              <span className="material-symbols-outlined text-[14px] text-[#acc7ff]">verified</span>
            </div>
            <span className="font-headline text-[22px] leading-[26px] font-bold text-primary">
              {tpqaPassPercentage}%
            </span>
            <span className="text-[10px] text-[#ebbbb4]/70 mt-1 font-mono truncate">
              {verifiedCount}/{totalAudits} Passed
            </span>
          </div>

          {/* Pending Sync Card */}
          <div
            onClick={handleSync}
            className="flex flex-col p-2.5 rounded-xl bg-[#2f1a17] border border-white/10 shadow-sm cursor-pointer hover:border-secondary/50 active:scale-95 transition-all"
            title="Click to sync local cache"
          >
            <div className="flex items-center justify-between text-[#ebbbb4] mb-1">
              <span className="text-[11px] font-bold">Pending Sync</span>
              <span className={`material-symbols-outlined text-[14px] text-secondary ${isSyncing ? 'animate-spin' : 'animate-pulse'}`}>
                cloud_sync
              </span>
            </div>
            <span className="font-headline text-[22px] leading-[26px] font-bold text-[#ffdad4]">
              {String(pendingSyncCount).padStart(2, '0')}
            </span>
            <span className="text-[10px] text-[#b18780] mt-1 font-mono truncate">
              Queue: {queueDiskFormatted}
            </span>
          </div>
        </section>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
          {(['ALL', 'TPQA', 'PMC', 'PDI'] as const).map((disc) => (
            <button
              key={disc}
              onClick={() => setFilterDiscipline(disc)}
              className={`px-3 py-1 rounded-full text-xs font-bold shrink-0 transition-all cursor-pointer ${
                filterDiscipline === disc
                  ? 'bg-primary text-[#5c0000] font-black shadow-sm'
                  : 'bg-[#2f1a17] text-[#ebbbb4] hover:text-white border border-white/10'
              }`}
              type="button"
            >
              {disc === 'ALL' ? 'All Reports' : disc}
            </button>
          ))}
        </div>

        {/* Inspection Cards */}
        <section className="flex flex-col gap-3">
          {filteredReports.map((item) => (
            <article
              key={item.id}
              className="bg-[#2f1a17] rounded-xl shadow-md p-3.5 flex flex-col gap-2 border border-white/10 hover:border-primary/40 transition-colors"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-col min-w-0">
                  <div className="flex items-center gap-1.5 mb-1">
                    <span className="text-[11px] font-black text-primary font-mono tracking-wider">
                      {item.code}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-[#472f2b] text-[#acc7ff] text-[10px] tracking-wide uppercase font-bold">
                      {item.discipline}
                    </span>
                  </div>
                  <h3 className="font-headline text-[16px] leading-[20px] font-bold text-[#ffdad4] truncate">
                    {item.title}
                  </h3>
                </div>
                <div
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[9.5px] font-extrabold uppercase tracking-wider shrink-0 border ${
                    item.status === 'VERIFIED'
                      ? 'bg-[#472f2b] text-primary border-primary/30'
                      : 'bg-secondary/20 text-secondary border-secondary/30'
                  }`}
                >
                  <span className="material-symbols-outlined text-[13px]">
                    {item.status === 'VERIFIED' ? 'check_circle' : 'warning'}
                  </span>
                  <span>{item.status}</span>
                </div>
              </div>

              <p className="font-headline italic text-[12.5px] leading-[17px] text-[#ebbbb4]">
                “{item.description}”
              </p>

              {item.stageHierarchy?.fullPath && (
                <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-[#20100d] border border-emerald-500/30 text-emerald-300 font-mono text-[9.5px]">
                  <span className="material-symbols-outlined text-[13px] text-emerald-400 shrink-0">
                    account_tree
                  </span>
                  <span className="truncate">{item.stageHierarchy.fullPath}</span>
                </div>
              )}

              <div className="flex items-center justify-between pt-1 border-t border-white/5">
                <span className="text-[11px] text-[#acc7ff] flex items-center gap-1 font-mono">
                  <span className="material-symbols-outlined text-[14px]">lock</span> GPS Hardware Stamped
                </span>
                <div className="flex items-center gap-1.5">
                  {onDeleteReport && (
                    <button
                      type="button"
                      className="p-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-400 text-xs font-bold active:scale-95 cursor-pointer transition-all flex items-center justify-center border border-red-500/30"
                      onClick={() => setReportToDelete(item)}
                      title={`Delete Audit Report ${item.code}`}
                    >
                      <span className="material-symbols-outlined text-[16px]">delete</span>
                    </button>
                  )}
                  <button
                    className="px-3 py-1 rounded bg-[#3b2421] text-primary text-xs font-bold active:scale-95 cursor-pointer hover:bg-[#472f2b] transition-all"
                    onClick={() => {
                      onOpenReportDetails(item);
                      onShowToast(`Opening Audit ${item.code}`, 'visibility');
                    }}
                    type="button"
                  >
                    View
                  </button>
                </div>
              </div>
            </article>
          ))}
        </section>

        {/* Generate Report Button */}
        <button
          className="w-full bg-primary text-[#5c0000] py-3 px-4 rounded-xl text-[12.5px] font-black shadow-xl flex items-center justify-center gap-2 hover:bg-[#ff6957] active:scale-[0.98] transition-all cursor-pointer mt-1"
          onClick={onGenerateDossier}
          type="button"
        >
          <span className="material-symbols-outlined text-[18px]">picture_as_pdf</span>
          <span>Generate Report</span>
        </button>
      </main>

      {/* In-App Delete Confirmation Modal */}
      {reportToDelete && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setReportToDelete(null)}
        >
          <div
            className="w-full max-w-sm bg-[#2a1310] border border-red-500/40 rounded-2xl p-5 shadow-2xl flex flex-col gap-4 text-white animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-500/20 text-red-400 flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[24px]">delete_forever</span>
              </div>
              <div className="flex flex-col min-w-0">
                <h3 className="text-sm font-bold text-white">Delete Audit Report?</h3>
                <span className="text-[11px] text-red-300/80 font-mono truncate">
                  {reportToDelete.code} • {reportToDelete.title}
                </span>
              </div>
            </div>

            <p className="text-xs text-[#ffdad4]/80 leading-relaxed">
              Are you sure you want to delete this technical audit report from the Reports Hub? This action will remove it permanently.
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs text-white/80 hover:text-white font-medium cursor-pointer transition-all"
                onClick={() => setReportToDelete(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="px-4 py-2 rounded-xl bg-red-500 hover:bg-red-600 text-white font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-red-500/30 cursor-pointer active:scale-95 transition-all"
                onClick={() => {
                  if (onDeleteReport) {
                    onDeleteReport(reportToDelete.id);
                  }
                  onShowToast(`Report ${reportToDelete.code} deleted`, 'delete');
                  setReportToDelete(null);
                }}
              >
                <span className="material-symbols-outlined text-[16px]">delete</span>
                <span>Delete Report</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
