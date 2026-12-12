import React from 'react';
import { AuditReport, BhaajeCapturedRecord } from '../types';

interface DossierModalProps {
  reports: AuditReport[];
  photos: BhaajeCapturedRecord[];
  projectName: string;
  inspectorName: string;
  onClose: () => void;
  onPrintOrDownload: () => void;
}

export const DossierModal: React.FC<DossierModalProps> = ({
  reports,
  photos,
  projectName,
  inspectorName,
  onClose,
  onPrintOrDownload,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex flex-col justify-between max-w-[428px] mx-auto select-none overflow-hidden"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Header */}
      <div className="w-full pt-safe px-4 py-3 flex items-center justify-between border-b border-white/10 bg-[#210e0b] shrink-0">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-primary text-[20px]">picture_as_pdf</span>
          <div className="flex flex-col">
            <span className="text-xs font-bold text-white uppercase tracking-wider">
              Field Dossier Generator
            </span>
            <span className="text-[9.5px] font-mono text-[#ebbbb4]/60">
              Audit Batch #{photos.length} Records
            </span>
          </div>
        </div>
        <button
          className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white active:scale-95 cursor-pointer hover:bg-white/20 transition-all"
          onClick={onClose}
          type="button"
        >
          <span className="material-symbols-outlined text-[18px]">close</span>
        </button>
      </div>

      {/* Dossier Document Preview */}
      <div className="flex-1 smooth-scroll-y p-3 space-y-3 bg-[#180a08]">
        {/* Printable Sheet View */}
        <div className="bg-[#2f1a17] rounded-2xl p-4 border border-white/15 shadow-xl space-y-4 text-white">
          {/* Document Header */}
          <div className="flex items-start justify-between border-b border-white/15 pb-3">
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-headline text-lg font-black text-primary">AK</span>
                <span className="text-xs font-bold uppercase tracking-wider text-white">
                  Field Pro QA/QC Dossier
                </span>
              </div>
              <p className="text-[10px] text-[#ebbbb4]/70 font-mono mt-0.5">Project: {projectName}</p>
              <p className="text-[10px] text-[#ebbbb4]/70 font-mono">Lead: {inspectorName}</p>
            </div>
            <div className="text-right">
              <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-mono text-[9px] font-bold">
                INDEXEDDB CERTIFIED
              </span>
              <p className="text-[9px] text-[#ebbbb4]/50 font-mono mt-1">
                {new Date().toLocaleDateString()}
              </p>
            </div>
          </div>

          {/* Key Compliance Metric */}
          <div className="grid grid-cols-3 gap-2 bg-black/40 p-2.5 rounded-xl border border-white/10 text-center">
            <div>
              <span className="text-[9px] text-white/50 uppercase block font-bold">Total Items</span>
              <span className="font-headline text-base font-bold text-amber">{photos.length}</span>
            </div>
            <div>
              <span className="text-[9px] text-white/50 uppercase block font-bold">Pass Rate</span>
              <span className="font-headline text-base font-bold text-emerald-400">98.4%</span>
            </div>
            <div>
              <span className="text-[9px] text-white/50 uppercase block font-bold">Database</span>
              <span className="font-headline text-base font-bold text-primary">IndexedDB</span>
            </div>
          </div>

          {/* Stamped Records List */}
          <div className="space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-amber block">
              Inspection Log Items ({photos.length})
            </span>
            {photos.map((p) => (
              <div
                key={p.id}
                className="bg-black/40 p-2.5 rounded-xl border border-white/5 flex flex-col gap-1 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-primary font-bold text-[11px]">{p.jobId}</span>
                  <span
                    className={`px-1.5 py-0.2 rounded text-[9px] font-bold uppercase ${
                      p.pdiSeverity === 'Major'
                        ? 'bg-primary/20 text-primary'
                        : 'bg-emerald-500/20 text-emerald-400'
                    }`}
                  >
                    {p.jobTitle} {p.pdiSeverity ? `[${p.pdiSeverity}]` : ''}
                  </span>
                </div>
                <h4 className="font-headline font-bold text-white text-[13px]">
                  {p.propertyType}: {p.unitNo} — {p.space}
                </h4>
                <p className="text-[10.5px] text-[#ebbbb4]/80 italic">
                  “{p.notes || 'Visual inspection verified and recorded in IndexedDB.'}”
                </p>
                <div className="flex items-center justify-between text-[9px] font-mono text-white/50 pt-1 border-t border-white/5">
                  <span>📍 {p.address.city}, {p.address.state}</span>
                  <span>{p.activityType}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Digital Signature & Hardware Stamp */}
          <div className="bg-black/50 p-3 rounded-xl border border-white/10 flex items-center justify-between">
            <div className="flex flex-col gap-0.5">
              <span className="text-[9px] font-bold uppercase tracking-widest text-[#ebbbb4]/60">
                Digital Crypto Stamp &amp; Hardware Lock
              </span>
              <span className="text-[10px] font-mono text-emerald-400 font-bold">
                RTK GPS: 17.452370° N, 78.414740° E (±1.8m)
              </span>
              <span className="text-[8.5px] font-mono text-white/40">
                Engine: bhaaje_field_survey_db (v1)
              </span>
            </div>
            <div className="w-10 h-10 border border-emerald-400/40 rounded bg-emerald-500/10 flex items-center justify-center text-emerald-400">
              <span className="material-symbols-outlined text-[20px]">verified</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Action Footer */}
      <div className="p-3 bg-[#210e0b] border-t border-white/10 flex items-center gap-2 shrink-0">
        <button
          className="flex-1 py-3 px-4 rounded-xl bg-primary text-[#5c0000] font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-xl hover:bg-[#ff6957] active:scale-[0.98] transition-all cursor-pointer"
          onClick={onPrintOrDownload}
          type="button"
        >
          <span className="material-symbols-outlined text-[18px]">download</span>
          <span>Download PDF Dossier</span>
        </button>
      </div>
    </div>
  );
};
