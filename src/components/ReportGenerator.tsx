import React, { useState } from 'react';
import { BhaajeCapturedRecord } from '../types';
import { generateExecutivePdfDossier } from '../utils/pdfGenerator';

interface ReportGeneratorProps {
  photos: BhaajeCapturedRecord[];
  projectName: string;
  inspectorName: string;
  onSavePhotoNote?: (id: string, notes: string) => void;
  onClose: () => void;
  onShowToast: (msg: string, icon?: string) => void;
}

export const ReportGenerator: React.FC<ReportGeneratorProps> = ({
  photos,
  projectName,
  inspectorName,
  onSavePhotoNote,
  onClose,
  onShowToast,
}) => {
  const [reportTitle, setReportTitle] = useState('QUALITY AUDIT & TECHNICAL INSPECTION REPORT');
  const [reportSubtitle, setReportSubtitle] = useState('Comprehensive Engineering Site Verification & Quality Control Dossier');
  const [projectTitle, setProjectTitle] = useState(projectName);
  const [auditPeriod, setAuditPeriod] = useState('OCTOBER 2026');
  const [reportDiscipline, setReportDiscipline] = useState('TPQA / PMC / PDI Architecture & Structure');
  const [reportLocation, setReportLocation] = useState('Ramarao Nagar, Borabanda, Hyderabad');
  const [inspector, setInspector] = useState(inspectorName);
  const [inspectorDesignation, setInspectorDesignation] = useState('Lead QA/QC Site Inspector & Field Surveyor');
  const [approverName, setApproverName] = useState('AKHIL, Vice President');
  const [photosPerPage, setPhotosPerPage] = useState<1 | 2 | 4>(1);
  const [filterDiscipline, setFilterDiscipline] = useState<'ALL' | 'PDI' | 'TPQA' | 'PMC'>('ALL');
  const [useStampedImage, setUseStampedImage] = useState(true);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isEditingHeaders, setIsEditingHeaders] = useState(false);

  // Filtered photos based on discipline selection
  const displayedPhotos = photos.filter((p) => {
    if (filterDiscipline === 'ALL') return true;
    return p.jobTitle === filterDiscipline;
  });

  // Editing notes state
  const [editingPhotoId, setEditingPhotoId] = useState<string | null>(null);
  const [editingNoteText, setEditingNoteText] = useState('');

  const handleStartEditNote = (photo: BhaajeCapturedRecord) => {
    setEditingPhotoId(photo.id);
    setEditingNoteText(photo.notes || '');
  };

  const handleSaveNote = (photoId: string) => {
    if (onSavePhotoNote) {
      onSavePhotoNote(photoId, editingNoteText);
    }
    setEditingPhotoId(null);
    onShowToast('Audit finding updated', 'check');
  };

  const handleDownloadPDF = async () => {
    setIsExportingPdf(true);
    onShowToast('Rendering Executive PDF Dossier...', 'picture_as_pdf');
    try {
      await generateExecutivePdfDossier(displayedPhotos, {
        projectName: projectTitle,
        reportTitle,
        reportSubtitle,
        auditPeriod,
        discipline: reportDiscipline,
        location: reportLocation,
        inspectorName: inspector,
        inspectorDesignation,
        approverName,
        photosPerPage,
        useStampedImage,
      });
      onShowToast('PDF Dossier Downloaded Successfully', 'download_done');
    } catch (err) {
      console.error(err);
      onShowToast('Failed to generate PDF', 'error');
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleBrowserPrint = () => {
    window.print();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#210e0b] text-[#ffdad4] font-sans flex flex-col justify-between max-w-[428px] mx-auto select-none overflow-hidden"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Top Header */}
      <header className="w-full pt-safe bg-[#210e0b]/95 backdrop-blur-xl border-b border-white/10 z-20 shrink-0 shadow-[0_1px_8px_rgba(0,0,0,0.4)]">
        <div className="h-14 px-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white hover:text-white/80 active:scale-95 transition-all cursor-pointer"
              onClick={onClose}
              title="Back"
              type="button"
            >
              <span className="material-symbols-outlined text-[20px]">arrow_back</span>
            </button>
            <div className="flex flex-col">
              <span className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                <span className="material-symbols-outlined text-primary text-[17px]">picture_as_pdf</span>
                Audit Report Engine
              </span>
              <span className="text-[9.5px] font-mono text-[#ebbbb4]/70">
                Executive Corporate Dossier • {photos.length} Records
              </span>
            </div>
          </div>

          <button
            className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-[#5c0000] font-bold active:scale-95 transition-transform cursor-pointer"
            onClick={onClose}
            type="button"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        {/* Customization Controls Strip */}
        <div className="px-3 py-2 bg-[#2b1613]/90 border-t border-white/5 flex flex-col gap-2">
          {/* Discipline Filter Row */}
          <div className="flex items-center justify-between gap-1.5 overflow-x-auto no-scrollbar">
            <span className="text-[10px] uppercase font-bold text-[#ebbbb4]/60 shrink-0">Filter:</span>
            <div className="flex items-center gap-1">
              {(['ALL', 'PDI', 'TPQA', 'PMC'] as const).map((disc) => (
                <button
                  key={disc}
                  type="button"
                  onClick={() => setFilterDiscipline(disc)}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all cursor-pointer ${
                    filterDiscipline === disc
                      ? 'bg-primary text-[#5c0000] font-black'
                      : 'bg-black/50 text-[#ebbbb4]/70 hover:text-white'
                  }`}
                >
                  {disc}
                </button>
              ))}
            </div>
            <span className="text-[10px] font-mono text-amber shrink-0">
              {displayedPhotos.length} / {photos.length}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 text-xs">
            {/* Photos per page toggle */}
            <div className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-black/60 border border-white/10">
              <button
                type="button"
                className={`px-2 py-1 rounded-md text-[10px] font-bold transition-all cursor-pointer ${
                  photosPerPage === 1 ? 'bg-primary text-[#5c0000] font-black' : 'text-[#ebbbb4]/70'
                }`}
                onClick={() => setPhotosPerPage(1)}
              >
                1 / Page
              </button>
              <button
                type="button"
                className={`px-2 py-1 rounded-md text-[10px] font-bold transition-all cursor-pointer ${
                  photosPerPage === 2 ? 'bg-primary text-[#5c0000] font-black' : 'text-[#ebbbb4]/70'
                }`}
                onClick={() => setPhotosPerPage(2)}
              >
                2 / Page
              </button>
              <button
                type="button"
                className={`px-2 py-1 rounded-md text-[10px] font-bold transition-all cursor-pointer ${
                  photosPerPage === 4 ? 'bg-primary text-[#5c0000] font-black' : 'text-[#ebbbb4]/70'
                }`}
                onClick={() => setPhotosPerPage(4)}
              >
                4-up Grid
              </button>
            </div>

            {/* Edit Headlines & Branding Button */}
            <button
              type="button"
              onClick={() => setIsEditingHeaders(!isEditingHeaders)}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer border ${
                isEditingHeaders
                  ? 'bg-amber text-black border-amber font-black shadow-md'
                  : 'bg-white/10 hover:bg-white/15 text-amber border-amber/30'
              }`}
              title="Edit Report Title & Cover Headlines"
            >
              <span className="material-symbols-outlined text-[14px]">
                {isEditingHeaders ? 'check' : 'edit_note'}
              </span>
              <span>{isEditingHeaders ? 'Hide Editor' : 'Edit Title & Head'}</span>
            </button>

            {/* Stamped vs Clean Image Toggle */}
            <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-black/60 border border-white/10">
              <button
                type="button"
                className={`px-2.5 py-1 rounded-md text-[10px] font-bold transition-all cursor-pointer ${
                  useStampedImage ? 'bg-amber text-black font-black' : 'text-[#ebbbb4]/70'
                }`}
                onClick={() => setUseStampedImage(true)}
              >
                Stamped
              </button>
              <button
                type="button"
                className={`px-2.5 py-1 rounded-md text-[10px] font-bold transition-all cursor-pointer ${
                  !useStampedImage ? 'bg-amber text-black font-black' : 'text-[#ebbbb4]/70'
                }`}
                onClick={() => setUseStampedImage(false)}
              >
                Clean Raw
              </button>
            </div>
          </div>
        </div>

        {/* Dedicated Report Headline & Branding Customization Drawer */}
        {isEditingHeaders && (
          <div className="p-3 bg-[#1b0805] border-t border-amber/40 shadow-inner flex flex-col gap-2.5 animate-in slide-in-from-top-2 duration-150">
            <div className="flex items-center justify-between border-b border-white/10 pb-1">
              <span className="text-[11px] font-bold text-amber flex items-center gap-1">
                <span className="material-symbols-outlined text-[15px]">edit_document</span>
                Change Report Headline, Title &amp; Document Controls
              </span>
              <button
                type="button"
                onClick={() => setIsEditingHeaders(false)}
                className="text-[10px] font-bold text-amber hover:underline cursor-pointer"
              >
                Apply &amp; Close
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <div>
                <label className="text-[10px] font-bold text-gray-300 block mb-0.5">
                  Report Title Headline:
                </label>
                <input
                  type="text"
                  value={reportTitle}
                  onChange={(e) => setReportTitle(e.target.value)}
                  className="w-full bg-black/60 border border-amber/40 focus:border-amber rounded-lg px-2.5 py-1 text-white font-headline text-xs font-bold outline-none"
                  placeholder="e.g. QUALITY AUDIT & TECHNICAL INSPECTION REPORT"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-gray-300 block mb-0.5">
                  Sub-Headline / Scope of Inspection:
                </label>
                <input
                  type="text"
                  value={reportSubtitle}
                  onChange={(e) => setReportSubtitle(e.target.value)}
                  className="w-full bg-black/60 border border-white/20 focus:border-amber rounded-lg px-2.5 py-1 text-white text-[11px] outline-none"
                  placeholder="e.g. Comprehensive Engineering Site Verification & Quality Control Dossier"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-bold text-gray-300 block mb-0.5">
                    Project / Site Title:
                  </label>
                  <input
                    type="text"
                    value={projectTitle}
                    onChange={(e) => setProjectTitle(e.target.value)}
                    className="w-full bg-black/60 border border-white/20 focus:border-amber rounded-lg px-2 py-1 text-white text-[11px] font-bold outline-none"
                  />
                </div>
                <div>
                  <label className="text-[9.5px] font-bold text-gray-300 block mb-0.5">
                    Audit Period:
                  </label>
                  <input
                    type="text"
                    value={auditPeriod}
                    onChange={(e) => setAuditPeriod(e.target.value)}
                    className="w-full bg-black/60 border border-white/20 focus:border-amber rounded-lg px-2 py-1 text-white text-[10px] outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[9.5px] font-bold text-gray-300 block mb-0.5">
                    Discipline:
                  </label>
                  <input
                    type="text"
                    value={reportDiscipline}
                    onChange={(e) => setReportDiscipline(e.target.value)}
                    className="w-full bg-black/60 border border-white/20 focus:border-amber rounded-lg px-2 py-1 text-white text-[10px] outline-none"
                    placeholder="e.g. TPQA / PMC / PDI Architecture & Structure"
                  />
                </div>
                <div>
                  <label className="text-[9.5px] font-bold text-gray-300 block mb-0.5">
                    Location:
                  </label>
                  <input
                    type="text"
                    value={reportLocation}
                    onChange={(e) => setReportLocation(e.target.value)}
                    className="w-full bg-black/60 border border-white/20 focus:border-amber rounded-lg px-2 py-1 text-white text-[10px] outline-none"
                    placeholder="e.g. Ramarao Nagar, Borabanda, Hyderabad"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[9.5px] font-bold text-gray-300 block mb-0.5">
                    Inspector Name:
                  </label>
                  <input
                    type="text"
                    value={inspector}
                    onChange={(e) => setInspector(e.target.value)}
                    className="w-full bg-black/60 border border-white/20 focus:border-amber rounded-lg px-2 py-1 text-white text-[10px] outline-none"
                  />
                </div>
                <div>
                  <label className="text-[9.5px] font-bold text-gray-300 block mb-0.5">
                    Inspector Designation:
                  </label>
                  <input
                    type="text"
                    value={inspectorDesignation}
                    onChange={(e) => setInspectorDesignation(e.target.value)}
                    className="w-full bg-black/60 border border-white/20 focus:border-amber rounded-lg px-2 py-1 text-white text-[10px] outline-none"
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Scrollable A4 Report Preview */}
      <main className="flex-1 smooth-scroll-y p-3 space-y-4 bg-[#140806]">
        {/* ========================================================= */}
        {/* PAGE 1 PREVIEW: CORPORATE COVER PAGE                      */}
        {/* ========================================================= */}
        <div className="bg-[#fbf9f8] text-[#210e0b] rounded-2xl p-4 shadow-2xl border border-white/20 space-y-4">
          {/* Document Header Bar */}
          <div className="flex items-center justify-between pb-2.5 border-b border-[#210e0b]/15 text-[10px] text-[#5c2820]">
            <span className="font-mono uppercase tracking-wider text-[9.5px] font-bold text-[#ff5540] flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[14px]">fact_check</span>
              QUALITY AUDIT INSPECTION DOSSIER
            </span>
            <span className="font-mono text-[9px] bg-black/5 px-2.5 py-0.5 rounded font-semibold text-gray-600">
              {new Date().toLocaleDateString()}
            </span>
          </div>

          {/* Title and Subtitle Editable inputs with high visibility labels */}
          <div className="p-3 bg-white rounded-xl border-2 border-amber/30 space-y-2 shadow-sm">
            <div>
              <div className="flex items-center justify-between text-[9px] font-bold text-[#ff5540] mb-0.5 uppercase tracking-wider">
                <span className="flex items-center gap-1">
                  <span className="material-symbols-outlined text-[13px]">title</span>
                  Main Report Headline (Editable)
                </span>
                <span className="material-symbols-outlined text-[13px] text-amber-600">edit</span>
              </div>
              <input
                type="text"
                value={reportTitle}
                onChange={(e) => setReportTitle(e.target.value)}
                className="w-full font-headline text-base font-extrabold text-[#210e0b] bg-amber-50/50 p-1.5 rounded-lg border border-amber/40 focus:border-[#ff5540] focus:ring-1 focus:ring-[#ff5540] outline-none"
                placeholder="Enter Report Main Title Headline..."
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-[9px] font-bold text-gray-500 mb-0.5 uppercase tracking-wider">
                <span className="flex items-center gap-1">
                  <span className="material-symbols-outlined text-[13px]">subtitles</span>
                  Sub-Headline / Scope Matrix (Editable)
                </span>
              </div>
              <input
                type="text"
                value={reportSubtitle}
                onChange={(e) => setReportSubtitle(e.target.value)}
                className="w-full text-[11px] text-gray-700 bg-gray-50 p-1.5 rounded-lg border border-gray-300 focus:border-[#ff5540] outline-none font-sans"
                placeholder="Enter Sub-Headline Description..."
              />
            </div>

            <div className="pt-1 flex items-center gap-2">
              <span className="text-[9px] font-bold uppercase text-gray-500">Period:</span>
              <input
                type="text"
                value={auditPeriod}
                onChange={(e) => setAuditPeriod(e.target.value)}
                className="px-2.5 py-0.5 rounded-full bg-[#ff5540] text-white font-bold text-[9px] outline-none w-28 text-center"
              />
            </div>
          </div>

          {/* Executive Project Summary Matrix */}
          <div className="bg-gray-100 rounded-xl overflow-hidden border border-gray-300 text-xs">
            <div className="bg-[#210e0b] text-white px-3 py-1.5 font-bold text-[10px] uppercase tracking-wider">
              Executive Project Summary &amp; Scope Matrix
            </div>
            <div className="p-3 space-y-2 text-[10.5px]">
              <div className="flex justify-between items-center border-b border-gray-200 pb-1">
                <span className="font-bold text-gray-600">PROJECT:</span>
                <input
                  type="text"
                  value={projectTitle}
                  onChange={(e) => setProjectTitle(e.target.value)}
                  className="font-bold text-[#210e0b] bg-transparent text-right border-b border-dashed border-gray-300 focus:border-[#ff5540] outline-none flex-1 ml-2"
                />
              </div>
              <div className="flex justify-between items-center border-b border-gray-200 pb-1">
                <span className="font-bold text-gray-600">DISCIPLINE:</span>
                <input
                  type="text"
                  value={reportDiscipline}
                  onChange={(e) => setReportDiscipline(e.target.value)}
                  className="font-medium text-[#210e0b] bg-transparent text-right border-b border-dashed border-gray-300 focus:border-[#ff5540] outline-none flex-1 ml-2 text-[10.5px]"
                  title="Click to edit Discipline"
                />
              </div>
              <div className="flex justify-between items-center border-b border-gray-200 pb-1">
                <span className="font-bold text-gray-600">LOCATION:</span>
                <input
                  type="text"
                  value={reportLocation}
                  onChange={(e) => setReportLocation(e.target.value)}
                  className="font-medium text-[#210e0b] bg-transparent text-right border-b border-dashed border-gray-300 focus:border-[#ff5540] outline-none flex-1 ml-2 text-[10.5px]"
                  title="Click to edit Location"
                />
              </div>
              <div className="flex justify-between">
                <span className="font-bold text-gray-600">TOTAL EVIDENCE:</span>
                <span className="font-bold text-[#ff5540]">{displayedPhotos.length} Verified High-Res Captures</span>
              </div>
            </div>
          </div>

          {/* Dual Approval Sign-Off */}
          <div className="grid grid-cols-2 gap-2 text-[10px]">
            {/* Box 1: Prepared by */}
            <div className="bg-gray-50 p-2.5 rounded-xl border border-gray-300 flex flex-col gap-1">
              <span className="font-bold text-[#ff5540] text-[9px] uppercase">Prepared &amp; Certified By:</span>
              <input
                type="text"
                value={inspector}
                onChange={(e) => setInspector(e.target.value)}
                className="font-bold text-[#210e0b] text-xs bg-transparent border-b border-dashed border-gray-300 focus:border-[#ff5540] outline-none"
                placeholder="Inspector Name"
                title="Click to edit Inspector Name"
              />
              <input
                type="text"
                value={inspectorDesignation}
                onChange={(e) => setInspectorDesignation(e.target.value)}
                className="text-gray-600 text-[8.5px] bg-transparent border-b border-dashed border-gray-200 focus:border-[#ff5540] outline-none"
                placeholder="Inspector Designation"
                title="Click to edit Inspector Designation"
              />
              <span className="text-emerald-600 font-mono text-[8px] font-bold">✓ Hardware GPS Certified</span>
            </div>

            {/* Box 2: Reviewed by */}
            <div className="bg-gray-50 p-2.5 rounded-xl border border-gray-300 flex flex-col gap-1">
              <span className="font-bold text-amber-600 text-[9px] uppercase">Reviewed &amp; Approved By:</span>
              <input
                type="text"
                value={approverName}
                onChange={(e) => setApproverName(e.target.value)}
                className="font-bold text-[#210e0b] text-xs bg-transparent border-b border-gray-300 outline-none"
              />
              <span className="text-gray-500 text-[8.5px]">Executive Authority &amp; VP</span>
              <span className="text-emerald-600 font-mono text-[8px] font-bold">✓ Corporate Seal Stamp</span>
            </div>
          </div>
        </div>

        {/* ========================================================= */}
        {/* EVIDENCE PAGES: BIG PHOTO ON TOP, STRUCTURED TABLE BELOW  */}
        {/* ========================================================= */}
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs font-bold text-white px-1">
            <span className="uppercase tracking-wider text-amber">
              Evidence Log Sheets ({displayedPhotos.length} Records)
            </span>
            <span className="text-[10.5px] text-[#ebbbb4]/70 font-mono">
              {photosPerPage === 1
                ? '1 Photo / Page (Large Hero)'
                : photosPerPage === 2
                ? '2 Photos / Page (Compact)'
                : '4 Photos / Page (2x2 Grid)'}
            </span>
          </div>

          <div className={photosPerPage === 4 ? 'grid grid-cols-2 gap-2.5' : 'flex flex-col gap-4'}>
            {displayedPhotos.map((photo, idx) => {
              const imgDisplay =
                useStampedImage && photo.stampedUrl ? photo.stampedUrl : photo.originalUrl || photo.thumbnailUrl;
              const isEditing = editingPhotoId === photo.id;
              const isMajor = photo.pdiSeverity === 'Major';

              return (
                <div
                  key={photo.id}
                  className="bg-[#fbf9f8] text-[#210e0b] rounded-2xl p-3 shadow-2xl border border-white/20 flex flex-col gap-2"
                >
                  {/* 1. HERO PHOTO ON TOP */}
                  <div
                    className={`relative w-full rounded-xl overflow-hidden bg-black shadow-md border border-gray-300 cursor-pointer group ${
                      photosPerPage === 4 ? 'h-32' : 'h-48'
                    }`}
                    onClick={() => handleStartEditNote(photo)}
                    title="Tap image to edit auditor findings & observations"
                  >
                    <img src={imgDisplay} alt={photo.space} className="w-full h-full object-cover group-hover:scale-[1.01] transition-transform" />

                    {/* Badge top left */}
                    <div className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-[#210e0b] text-white text-[8px] font-bold font-mono">
                      #{String(idx + 1).padStart(2, '0')}
                    </div>

                    {/* Edit Note hint badge */}
                    <div className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/80 text-amber font-mono text-[7px] flex items-center gap-0.5">
                      <span className="material-symbols-outlined text-[10px]">edit</span> Tap image to edit note
                    </div>

                    {/* Telemetry bottom left */}
                    <div className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/80 text-emerald-400 font-mono text-[7px] truncate max-w-[90%]">
                      GPS: {photo.geo.latitude.toFixed(4)}°, {photo.geo.longitude.toFixed(4)}°
                    </div>
                  </div>

                  {/* 2. STRUCTURED AUDIT TABLE DIRECTLY BELOW */}
                  <div className="bg-gray-100 rounded-xl p-2 border border-gray-300 flex flex-col gap-1.5">
                    {/* Header Row */}
                    <div className="flex items-center justify-between border-b border-gray-300 pb-1">
                      <span className="font-mono text-[#ff5540] font-bold text-[10.5px] truncate">{photo.jobId}</span>
                      <span
                        className={`px-1.5 py-0.2 rounded text-[8px] font-bold uppercase shrink-0 ${
                          isMajor ? 'bg-[#ff5540] text-white' : 'bg-[#488fff] text-white'
                        }`}
                      >
                        {photo.jobTitle}
                      </span>
                    </div>

                    {/* Location Matrix */}
                    <div className="grid grid-cols-2 gap-1 text-[8.5px] bg-white p-1.5 rounded border border-gray-200">
                      <div>
                        <span className="text-gray-500 block text-[7.5px] uppercase">Unit / Space</span>
                        <span className="font-bold text-[#210e0b] truncate block">
                          {photo.unitNo} • {photo.space}
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-500 block text-[7.5px] uppercase">Trade / Floor</span>
                        <span className="font-bold text-amber-700 truncate block">
                          {photo.floor} • {photo.activityType}
                          {photo.subActivity ? ` (Sub: ${photo.subActivity})` : ''}
                        </span>
                      </div>
                    </div>

                    {/* Technical Observation Box */}
                    <div className="bg-amber-50/70 p-2 rounded border-l-2 border-[#ff5540] flex flex-col gap-0.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[7.5px] font-bold uppercase text-[#ff5540]">
                          Observation
                        </span>
                        {!isEditing ? (
                          <button
                            type="button"
                            onClick={() => handleStartEditNote(photo)}
                            className="text-[8.5px] text-[#ff5540] hover:underline font-bold cursor-pointer"
                          >
                            Edit
                          </button>
                        ) : (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleSaveNote(photo.id)}
                              className="text-[8.5px] text-emerald-600 font-bold cursor-pointer"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingPhotoId(null)}
                              className="text-[8.5px] text-gray-500 cursor-pointer"
                            >
                              ✕
                            </button>
                          </div>
                        )}
                      </div>

                      {isEditing ? (
                        <textarea
                          value={editingNoteText}
                          onChange={(e) => setEditingNoteText(e.target.value)}
                          rows={2}
                          className="w-full bg-white border border-amber-300 rounded p-1 text-[10px] text-[#210e0b] outline-none"
                        />
                      ) : (
                        <p className="text-[9px] text-gray-800 italic line-clamp-2">
                          “{photo.notes || 'Visual survey recorded and verified.'}”
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </main>

      {/* Bottom Export Footer Bar */}
      <footer className="p-3 bg-[#210e0b] border-t border-white/10 flex items-center gap-2 shrink-0 shadow-2xl">
        <button
          className="py-3 px-3 rounded-xl bg-[#3b2421] hover:bg-[#472f2b] text-white font-bold text-xs flex items-center justify-center gap-1.5 border border-white/10 active:scale-95 transition-all cursor-pointer shrink-0"
          onClick={handleBrowserPrint}
          type="button"
          title="Print to A4 Paper / Save as PDF"
        >
          <span className="material-symbols-outlined text-[17px]">print</span>
          <span>Print A4</span>
        </button>

        <button
          className="flex-1 py-3 px-4 rounded-xl bg-primary text-[#5c0000] font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-xl hover:bg-[#ff6957] active:scale-[0.98] transition-all cursor-pointer"
          onClick={handleDownloadPDF}
          disabled={isExportingPdf}
          type="button"
        >
          <span className="material-symbols-outlined text-[18px]">
            {isExportingPdf ? 'hourglass_top' : 'download'}
          </span>
          <span>{isExportingPdf ? 'Generating PDF Dossier...' : 'Download Client PDF Dossier'}</span>
        </button>
      </footer>
    </div>
  );
};
