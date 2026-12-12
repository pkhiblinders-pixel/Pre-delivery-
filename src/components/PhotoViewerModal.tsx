import React, { useState } from 'react';
import { BhaajeCapturedRecord } from '../types';

interface PhotoViewerModalProps {
  photo: BhaajeCapturedRecord | null;
  onClose: () => void;
  onDelete?: (id: string) => void;
  onSaveNotes?: (id: string, notes: string) => void;
}

export const PhotoViewerModal: React.FC<PhotoViewerModalProps> = ({
  photo,
  onClose,
  onDelete,
  onSaveNotes,
}) => {
  const [isEditingNotes, setIsEditingNotes] = useState(false);
  const [noteText, setNoteText] = useState(photo?.notes || '');
  const [viewMode, setViewMode] = useState<'stamped' | 'original'>('stamped');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  if (!photo) return null;

  const handleSaveNote = () => {
    if (onSaveNotes) {
      onSaveNotes(photo.id, noteText);
    }
    setIsEditingNotes(false);
  };

  const currentDisplayUrl =
    viewMode === 'original' && photo.originalUrl ? photo.originalUrl : photo.stampedUrl || photo.originalUrl;

  const downloadImage = () => {
    const link = document.createElement('a');
    link.href = currentDisplayUrl;
    link.download = `${photo.jobId}_${viewMode}_${photo.id}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/95 backdrop-blur-xl flex flex-col justify-between max-w-[428px] mx-auto select-none overflow-hidden"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Header */}
      <div className="w-full pt-safe px-4 py-3 flex items-center justify-between border-b border-white/10 bg-[#070d18] shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <button
            className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white active:scale-95 cursor-pointer hover:bg-white/20 transition-all shrink-0"
            onClick={onClose}
            type="button"
          >
            <span className="material-symbols-outlined text-[20px]">arrow_back</span>
          </button>
          <div className="flex flex-col min-w-0">
            <span className="text-xs font-bold text-white truncate max-w-[200px]">
              {photo.space} — {photo.activityType}
            </span>
            <span className="text-[9.5px] font-mono text-emerald-400 flex items-center gap-1">
              <span className="material-symbols-outlined text-[11px]">verified</span>
              {photo.jobId} • IndexedDB
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-amber hover:bg-white/20 active:scale-95 cursor-pointer transition-all"
            onClick={downloadImage}
            title="Download Image"
            type="button"
          >
            <span className="material-symbols-outlined text-[16px]">download</span>
          </button>
          {onDelete && (
            <button
              className="w-8 h-8 rounded-full bg-red-500/20 text-red-400 flex items-center justify-center hover:bg-red-500/30 active:scale-95 cursor-pointer transition-all"
              onClick={() => setShowDeleteConfirm(true)}
              title="Delete Photo"
              type="button"
            >
              <span className="material-symbols-outlined text-[16px]">delete</span>
            </button>
          )}
          <button
            className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white active:scale-95 cursor-pointer hover:bg-white/20 transition-all"
            onClick={onClose}
            type="button"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>
      </div>

      {/* Main Image Area */}
      <div className="flex-1 smooth-scroll-y p-3 flex flex-col items-center gap-3">
        {/* Toggle Stamped / Pristine */}
        <div className="inline-flex items-center gap-1 p-0.5 rounded-full hud-glass border border-white/15">
          <button
            className={`px-3 py-1 rounded-full text-[11px] font-bold uppercase transition-all cursor-pointer ${
              viewMode === 'stamped'
                ? 'bg-primary text-[#5c0000] font-black shadow-sm'
                : 'text-white/70 hover:text-white'
            }`}
            onClick={() => setViewMode('stamped')}
            type="button"
          >
            Burned-In Watermark
          </button>
          <button
            className={`px-3 py-1 rounded-full text-[11px] font-bold uppercase transition-all cursor-pointer ${
              viewMode === 'original'
                ? 'bg-amber text-black font-black shadow-sm'
                : 'text-white/70 hover:text-white'
            }`}
            onClick={() => setViewMode('original')}
            type="button"
          >
            Clean Pristine Raw
          </button>
        </div>

        {/* Photo Container - Tap to edit note */}
        <div
          className="relative w-full rounded-2xl overflow-hidden border border-white/15 shadow-2xl bg-black/60 flex items-center justify-center cursor-pointer group"
          onClick={() => {
            setNoteText(photo.notes || '');
            setIsEditingNotes(true);
          }}
          title="Tap image to edit auditor findings"
        >
          <img
            src={currentDisplayUrl}
            alt={photo.activityType}
            className="w-full max-h-[48vh] object-contain transition-transform group-hover:scale-[1.01]"
          />

          {/* Stamped badge (unit & space) */}
          <div className="absolute top-2 left-2 px-2.5 py-1 rounded-lg bg-black/80 backdrop-blur-md border border-white/20 flex flex-col gap-0.5 pointer-events-none">
            <div className="flex items-center gap-1">
              <span className="font-headline font-black text-amber text-[10px]">AK FIELD PRO</span>
              <span className="text-[9.5px] font-mono font-bold text-white/90">
                {photo.propertyType}: {photo.unitNo}
              </span>
            </div>
            <span className="text-[8.5px] font-mono text-emerald-400">
              {photo.space} • {photo.activityType}
            </span>
          </div>

          {/* Tap to edit note indicator */}
          <div className="absolute top-2 right-2 px-2.5 py-1 rounded-full bg-black/80 backdrop-blur-md border border-amber/50 text-amber text-[9.5px] font-bold flex items-center gap-1 shadow-md">
            <span className="material-symbols-outlined text-[13px]">edit_note</span>
            <span>Tap Image to Edit Note</span>
          </div>

          <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/80 backdrop-blur-md border border-white/20 text-[8px] font-mono text-[#ffdad4]">
            {new Date(photo.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </div>
        </div>

        {/* Technical Inspection Audit Matrix Card: Just Unit, Space, Activity, and Auditor Findings */}
        <div className="w-full p-3.5 rounded-2xl bg-[#09111e] border border-[#1e314b] flex flex-col gap-2.5 shadow-xl">
          {/* Unit, Space & Activity Matrix */}
          <div className="grid grid-cols-3 gap-2 text-[10.5px] font-mono bg-black/40 p-2.5 rounded-xl border border-white/5">
            <div>
              <span className="text-[#94a3b8] block text-[8.5px] uppercase font-bold">Unit</span>
              <span className="text-white font-bold">{photo.unitNo}</span>
              <span className="text-[9px] text-[#94a3b8] block truncate">{photo.propertyType}</span>
            </div>
            <div>
              <span className="text-[#94a3b8] block text-[8.5px] uppercase font-bold">Space</span>
              <span className="text-amber font-bold truncate block">{photo.space}</span>
              <span className="text-[9px] text-[#94a3b8] block truncate">{photo.floor}</span>
            </div>
            <div>
              <span className="text-[#94a3b8] block text-[8.5px] uppercase font-bold">Activity</span>
              <span className="text-white font-bold truncate block">{photo.activityType}</span>
              <span className="text-[9px] text-amber block truncate">
                {photo.subActivity ? `Sub: ${photo.subActivity}` : photo.jobTitle}
              </span>
            </div>
          </div>

          {/* Multi-Stage Breakdown if present */}
          {photo.stageHierarchy?.fullPath && (
            <div className="flex items-center gap-1.5 p-2 rounded-lg bg-emerald-950/40 border border-emerald-500/30 text-[10px] font-mono text-emerald-300">
              <span className="material-symbols-outlined text-[14px] text-emerald-400 shrink-0">
                account_tree
              </span>
              <span className="truncate">
                {photo.stageHierarchy.fullPath}
              </span>
            </div>
          )}

          {/* Inline Auditor Findings & Observations Editor */}
          <div className="flex flex-col gap-1.5 pt-0.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-amber flex items-center gap-1 uppercase tracking-wider">
                <span className="material-symbols-outlined text-[14px]">rate_review</span>
                Auditor Findings &amp; Observations
              </span>
              {!isEditingNotes ? (
                <button
                  className="px-2 py-0.5 rounded-md bg-amber/20 text-amber hover:bg-amber/30 text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-all active:scale-95"
                  onClick={() => {
                    setNoteText(photo.notes || '');
                    setIsEditingNotes(true);
                  }}
                  type="button"
                >
                  <span className="material-symbols-outlined text-[12px]">edit</span>
                  <span>Tap to Edit</span>
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    className="px-2.5 py-0.5 rounded-md bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 text-[10px] font-bold cursor-pointer transition-all active:scale-95"
                    onClick={handleSaveNote}
                    type="button"
                  >
                    Save to DB
                  </button>
                  <button
                    className="text-[10px] text-white/50 hover:text-white cursor-pointer"
                    onClick={() => setIsEditingNotes(false)}
                    type="button"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>

            {isEditingNotes ? (
              <textarea
                autoFocus
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                rows={3}
                className="w-full bg-black/70 border border-amber/60 rounded-xl p-2.5 text-xs text-white font-sans outline-none focus:ring-1 focus:ring-amber shadow-inner"
                placeholder="Type auditor observation and site defect findings..."
              />
            ) : (
              <div
                onClick={() => {
                  setNoteText(photo.notes || '');
                  setIsEditingNotes(true);
                }}
                className="group/note cursor-pointer p-3 rounded-xl bg-black/40 hover:bg-black/60 border border-white/10 hover:border-amber/40 transition-all flex flex-col gap-1"
                title="Tap anywhere to edit findings"
              >
                <p className="text-[12px] text-[#ffdad4] leading-relaxed italic">
                  “{photo.notes || 'Visual survey confirmed within standard construction tolerances.'}”
                </p>
                <span className="text-[9px] text-[#94a3b8] group-hover/note:text-amber flex items-center gap-1 font-mono transition-colors">
                  <span className="material-symbols-outlined text-[11px]">touch_app</span>
                  Tap to edit this finding
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* In-App Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowDeleteConfirm(false)}
        >
          <div
            className="w-full max-w-sm bg-[#2a1310] border border-red-500/40 rounded-2xl p-5 shadow-2xl flex flex-col gap-4 text-white animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-500/20 text-red-400 flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[24px]">delete_forever</span>
              </div>
              <div className="flex flex-col">
                <h3 className="text-sm font-bold text-white">Delete Evidence Capture?</h3>
                <span className="text-[11px] text-[#ebbbb4]/70 font-mono">Job: {photo.jobId}</span>
              </div>
            </div>

            <p className="text-xs text-[#ebbbb4]/80 leading-relaxed">
              Are you sure you want to permanently delete this photo from local IndexedDB storage? This action cannot be undone.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/10">
              <button
                type="button"
                className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-[#ffdad4] transition-all cursor-pointer"
                onClick={() => setShowDeleteConfirm(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-xs font-black text-white flex items-center gap-1.5 shadow-lg active:scale-95 transition-all cursor-pointer"
                onClick={() => {
                  if (onDelete) {
                    onDelete(photo.id);
                  }
                  setShowDeleteConfirm(false);
                  onClose();
                }}
              >
                <span className="material-symbols-outlined text-[16px]">delete</span>
                <span>Yes, Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
