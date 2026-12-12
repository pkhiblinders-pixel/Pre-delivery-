import React, { useState, useRef } from 'react';
import exifr from 'exifr';
import { BhaajeCapturedRecord } from '../types';
import { processCanvasWatermark } from '../utils/watermarkEngine';

interface GalleryModalProps {
  photos: BhaajeCapturedRecord[];
  onClose: () => void;
  onOpenPhoto: (photo: BhaajeCapturedRecord) => void;
  onOpenCompare: (photoA: BhaajeCapturedRecord, photoB: BhaajeCapturedRecord) => void;
  onGenerateReportForSelection: (selectedPhotos: BhaajeCapturedRecord[]) => void;
  onBatchDelete: (ids: string[]) => void;
  onImportExifPhoto: (record: BhaajeCapturedRecord) => void;
  onExportCSV: () => void;
  onExportZIP: () => void;
  onShowToast: (msg: string, icon?: string) => void;
}

export const GalleryModal: React.FC<GalleryModalProps> = ({
  photos,
  onClose,
  onOpenPhoto,
  onOpenCompare,
  onGenerateReportForSelection,
  onBatchDelete,
  onImportExifPhoto,
  onExportCSV,
  onExportZIP,
  onShowToast,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<'ALL' | 'TPQA' | 'PMC' | 'PDI' | 'MAJOR'>('ALL');
  const [mediaFilter, setMediaFilter] = useState<'ALL' | 'PHOTO' | 'VIDEO'>('ALL');
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [deleteConfirmTarget, setDeleteConfirmTarget] = useState<{ ids: string[]; label: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Multi-field search
  const filteredPhotos = photos.filter((p) => {
    // 1. Search Query
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      const match =
        p.projectName.toLowerCase().includes(q) ||
        p.jobId.toLowerCase().includes(q) ||
        p.unitNo.toLowerCase().includes(q) ||
        p.floor.toLowerCase().includes(q) ||
        p.space.toLowerCase().includes(q) ||
        p.activityType.toLowerCase().includes(q) ||
        p.inspector.toLowerCase().includes(q) ||
        p.address.formattedAddress.toLowerCase().includes(q) ||
        p.address.city.toLowerCase().includes(q) ||
        (p.notes && p.notes.toLowerCase().includes(q));

      if (!match) return false;
    }

    // 2. Discipline / Severity Filter
    if (activeFilter === 'MAJOR') {
      if (p.pdiSeverity !== 'Major') return false;
    } else if (activeFilter !== 'ALL') {
      if (p.jobTitle !== activeFilter) return false;
    }

    // 3. Media Filter
    if (mediaFilter === 'PHOTO' && p.mediaType !== 'photo') return false;
    if (mediaFilter === 'VIDEO' && p.mediaType !== 'video') return false;

    return true;
  });

  const countPDI = photos.filter((p) => p.jobTitle === 'PDI').length;
  const countTPQA = photos.filter((p) => p.jobTitle === 'TPQA').length;
  const countPMC = photos.filter((p) => p.jobTitle === 'PMC').length;
  const countMajor = photos.filter((p) => p.pdiSeverity === 'Major').length;

  const toggleSelectPhoto = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    if (selectedIds.length === filteredPhotos.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredPhotos.map((p) => p.id));
    }
  };

  const handleCompareClick = () => {
    if (selectedIds.length !== 2) return;
    const itemA = photos.find((p) => p.id === selectedIds[0]);
    const itemB = photos.find((p) => p.id === selectedIds[1]);
    if (itemA && itemB) {
      onOpenCompare(itemA, itemB);
    }
  };

  const handleBatchDeleteClick = () => {
    if (selectedIds.length === 0) return;
    setDeleteConfirmTarget({
      ids: selectedIds,
      label: `${selectedIds.length} selected evidence captures`,
    });
  };

  const handleConfirmDelete = () => {
    if (deleteConfirmTarget && deleteConfirmTarget.ids.length > 0) {
      const count = deleteConfirmTarget.ids.length;
      onBatchDelete(deleteConfirmTarget.ids);
      setSelectedIds((prev) => prev.filter((item) => !deleteConfirmTarget.ids.includes(item)));
      if (selectedIds.length <= count) {
        setIsSelectionMode(false);
      }
      onShowToast(`Permanently deleted ${count} capture(s)`, 'delete');
      setDeleteConfirmTarget(null);
    }
  };

  const handleGenerateReportSelected = () => {
    const selectedRecords = photos.filter((p) => selectedIds.includes(p.id));
    onGenerateReportForSelection(selectedRecords.length > 0 ? selectedRecords : photos);
  };

  // EXIF Extraction & Phone Gallery Import
  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    onShowToast('Extracting EXIF Hardware Metadata...', 'satellite_alt');

    try {
      // 1. Extract GPS & DateTime metadata using exifr
      let lat = 17.45237;
      let lng = 78.41474;
      let alt = 121.0;
      let captureDate = new Date();

      try {
        const exif = await exifr.parse(file, { gps: true, tiff: true, xmp: true });
        if (exif) {
          if (typeof exif.latitude === 'number') lat = exif.latitude;
          if (typeof exif.longitude === 'number') lng = exif.longitude;
          if (typeof exif.altitude === 'number') alt = exif.altitude;
          if (exif.DateTimeOriginal instanceof Date) captureDate = exif.DateTimeOriginal;
          else if (exif.CreateDate instanceof Date) captureDate = exif.CreateDate;
        }
      } catch (exifErr) {
        console.warn('EXIF parsing fallback:', exifErr);
      }

      // 2. Read base64
      const reader = new FileReader();
      reader.onload = async (event) => {
        const base64Data = event.target?.result as string;
        if (!base64Data) return;

        const dateStr = `${String(captureDate.getDate()).padStart(2, '0')}${String(captureDate.getMonth() + 1).padStart(2, '0')}${captureDate.getFullYear()}`;
        const timeStr = `${String(captureDate.getHours()).padStart(2, '0')}${String(captureDate.getMinutes()).padStart(2, '0')}${String(captureDate.getSeconds()).padStart(2, '0')}`;
        const randSuffix = Math.random().toString(36).substring(2, 7);

        const newId = `exif_${Math.floor(captureDate.getTime() / 1000)}_${randSuffix}`;
        const newJobId = `AK-EXIF-${dateStr}-${timeStr}`;

        const geoData = {
          latitude: lat,
          longitude: lng,
          altitude: alt,
          accuracy: 1.5,
          heading: 84,
          cardinal: 'ENE',
          speed: 0,
        };

        const addressData = {
          formattedAddress: 'Borabanda Survey Grid, Hyderabad',
          city: 'Hyderabad',
          state: 'Telangana',
        };

        const watermarkResult = await processCanvasWatermark({
          rawImageSrc: base64Data,
          projectName: "Siva Sai Infra Myra villa's",
          jobId: newJobId,
          jobTitle: 'PDI',
          pdiSeverity: 'Minor',
          propertyType: 'Villa',
          unitNo: 'Villa #103',
          floor: 'Ground Floor',
          space: 'Imported Field Photo',
          activityType: 'Hardware EXIF Import',
          notes: `Hardware EXIF extracted: Lat ${lat.toFixed(5)}, Lng ${lng.toFixed(5)}, Alt ${alt.toFixed(1)}m.`,
          inspector: 'M.srikanth',
          geo: geoData,
          address: addressData,
        });

        const newRecord: BhaajeCapturedRecord = {
          id: newId,
          timestamp: captureDate.toISOString(),
          mediaType: 'photo',
          originalUrl: watermarkResult.originalUrl,
          stampedUrl: watermarkResult.stampedUrl,
          thumbnailUrl: watermarkResult.thumbnailUrl,
          geo: geoData,
          address: addressData,
          projectName: "Siva Sai Infra Myra villa's",
          jobId: newJobId,
          jobTitle: 'PDI',
          pdiSeverity: 'Minor',
          propertyType: 'Villa',
          unitNo: 'Villa #103',
          floor: 'Ground Floor',
          space: 'Imported Field Photo',
          activityType: 'Hardware EXIF Import',
          notes: `Hardware EXIF extracted: Lat ${lat.toFixed(5)}, Lng ${lng.toFixed(5)}.`,
          inspector: 'M.srikanth',
        };

        onImportExifPhoto(newRecord);
        onShowToast(`EXIF Photo Stamped & Indexed (${newJobId})`, 'check_circle');
      };

      reader.readAsDataURL(file);
    } catch (err) {
      console.error(err);
      onShowToast('Failed to import EXIF image', 'error');
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 max-w-[428px] mx-auto bg-[#210e0b] text-[#ffdad4] font-sans flex flex-col transition-all duration-300 ease-out select-none overflow-hidden"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Top Header - Exact Match with Reports and Map tabs */}
      <header className="w-full pt-safe bg-[#210e0b]/95 backdrop-blur-xl border-b border-white/10 z-20 shrink-0 shadow-[0_1px_8px_rgba(0,0,0,0.4)]">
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
                <span className="font-headline text-[18px] leading-[20px] font-bold text-amber">AK</span>
                <span className="text-[11px] font-bold tracking-wide uppercase text-white">
                  Evidence Vault &amp; Audit Log
                </span>
              </div>
              <span className="text-[9.5px] font-mono text-[#ebbbb4]/70">
                IndexedDB Vault • {photos.length} Total Captures
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setIsSelectionMode((prev) => !prev);
                setSelectedIds([]);
              }}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer border ${
                isSelectionMode
                  ? 'bg-amber text-black border-amber font-black shadow-md'
                  : 'bg-[#3b2421] text-[#ffdad4] border-white/10 hover:bg-[#472f2b]'
              }`}
            >
              {isSelectionMode ? 'Done' : 'Select'}
            </button>

            <button
              className="w-8 h-8 rounded-full bg-amber flex items-center justify-center text-black font-bold active:scale-95 transition-transform cursor-pointer"
              onClick={onClose}
              type="button"
            >
              <span className="material-symbols-outlined text-[18px]">close</span>
            </button>
          </div>
        </div>

        {/* Action Toolbar Strip */}
        <div className="px-3 py-1.5 bg-[#2b1613]/90 border-t border-white/5 flex items-center justify-between gap-1.5 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-2.5 py-1 rounded-lg bg-[#3b2421] hover:bg-[#472f2b] border border-white/10 text-[10.5px] font-bold text-[#acc7ff] flex items-center gap-1 shrink-0 cursor-pointer active:scale-95 transition-all shadow-sm"
          >
            <span className="material-symbols-outlined text-[14px]">add_photo_alternate</span>
            <span>Import EXIF</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleFileImport}
          />

          <button
            type="button"
            onClick={onExportCSV}
            className="px-2.5 py-1 rounded-lg bg-[#3b2421] hover:bg-[#472f2b] border border-white/10 text-[10.5px] font-bold text-emerald-400 flex items-center gap-1 shrink-0 cursor-pointer active:scale-95 transition-all shadow-sm"
          >
            <span className="material-symbols-outlined text-[14px]">table_view</span>
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={onExportZIP}
            className="px-2.5 py-1 rounded-lg bg-[#3b2421] hover:bg-[#472f2b] border border-white/10 text-[10.5px] font-bold text-amber flex items-center gap-1 shrink-0 cursor-pointer active:scale-95 transition-all shadow-sm"
          >
            <span className="material-symbols-outlined text-[14px]">folder_zip</span>
            <span>Export ZIP</span>
          </button>

          <button
            type="button"
            onClick={handleGenerateReportSelected}
            className="px-2.5 py-1 rounded-lg bg-primary text-[#5c0000] font-black text-[10.5px] flex items-center gap-1 shrink-0 cursor-pointer active:scale-95 transition-all shadow-md"
          >
            <span className="material-symbols-outlined text-[14px]">picture_as_pdf</span>
            <span>PDF Report</span>
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 smooth-scroll-y px-3 pt-3 pb-28 flex flex-col gap-3">
        {/* Global Search Bar */}
        <div className="relative w-full flex items-center">
          <span className="material-symbols-outlined absolute left-3 text-[#b18780] text-[18px]">
            search
          </span>
          <input
            className="w-full bg-[#3b2421] text-[#ffdad4] placeholder:text-[#b18780] text-xs pl-9 pr-8 py-2.5 rounded-xl outline-none focus:bg-[#472f2b] border border-white/10 transition-colors"
            placeholder="Search Project, Job ID, Floor, Space, Trade, Note..."
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 text-white/50 hover:text-white"
              type="button"
            >
              <span className="material-symbols-outlined text-[16px]">close</span>
            </button>
          )}
        </div>

        {/* Discipline & Severity Filter Pills */}
        <div className="w-full overflow-x-auto no-scrollbar flex items-center gap-1.5 py-0.5">
          <button
            className={`px-3 py-1 rounded-full text-xs font-black shadow-sm shrink-0 flex items-center gap-1 cursor-pointer transition-all ${
              activeFilter === 'ALL'
                ? 'bg-amber text-black'
                : 'bg-[#3b2421] text-[#ebbbb4] hover:text-white'
            }`}
            onClick={() => setActiveFilter('ALL')}
            type="button"
          >
            <span>All</span>
            <span className="px-1.5 py-0.2 rounded-full bg-black/30 text-current text-[10px] font-mono">
              {photos.length}
            </span>
          </button>
          <button
            className={`px-3 py-1 rounded-full text-xs shrink-0 cursor-pointer transition-all ${
              activeFilter === 'PDI'
                ? 'bg-primary text-[#5c0000] font-black'
                : 'bg-[#3b2421] text-[#ebbbb4] hover:text-white'
            }`}
            onClick={() => setActiveFilter('PDI')}
            type="button"
          >
            PDI ({countPDI})
          </button>
          <button
            className={`px-3 py-1 rounded-full text-xs shrink-0 cursor-pointer transition-all ${
              activeFilter === 'TPQA'
                ? 'bg-accent text-[#00285b] font-black'
                : 'bg-[#3b2421] text-[#ebbbb4] hover:text-white'
            }`}
            onClick={() => setActiveFilter('TPQA')}
            type="button"
          >
            TPQA ({countTPQA})
          </button>
          <button
            className={`px-3 py-1 rounded-full text-xs shrink-0 cursor-pointer transition-all ${
              activeFilter === 'PMC'
                ? 'bg-secondary text-[#5c0000] font-black'
                : 'bg-[#3b2421] text-[#ebbbb4] hover:text-white'
            }`}
            onClick={() => setActiveFilter('PMC')}
            type="button"
          >
            PMC ({countPMC})
          </button>
          <button
            className={`px-3 py-1 rounded-full text-xs shrink-0 flex items-center gap-1 cursor-pointer transition-all ${
              activeFilter === 'MAJOR'
                ? 'bg-primary text-[#5c0000] font-black'
                : 'bg-[#3b2421] text-primary hover:text-white'
            }`}
            onClick={() => setActiveFilter('MAJOR')}
            type="button"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse"></span>
            Major ⚠️ ({countMajor})
          </button>
        </div>

        {/* Media Type Toggles */}
        <div className="flex items-center justify-between text-xs px-1">
          <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-[#2b1613] border border-white/10">
            <button
              type="button"
              onClick={() => setMediaFilter('ALL')}
              className={`px-2.5 py-1 rounded-md text-[10.5px] font-bold transition-all cursor-pointer ${
                mediaFilter === 'ALL'
                  ? 'bg-amber text-black font-black shadow-sm'
                  : 'text-[#ebbbb4]/70 hover:text-white'
              }`}
            >
              All Media
            </button>
            <button
              type="button"
              onClick={() => setMediaFilter('PHOTO')}
              className={`px-2.5 py-1 rounded-md text-[10.5px] font-bold transition-all cursor-pointer ${
                mediaFilter === 'PHOTO'
                  ? 'bg-amber text-black font-black shadow-sm'
                  : 'text-[#ebbbb4]/70 hover:text-white'
              }`}
            >
              📷 Photos
            </button>
            <button
              type="button"
              onClick={() => setMediaFilter('VIDEO')}
              className={`px-2.5 py-1 rounded-md text-[10.5px] font-bold transition-all cursor-pointer ${
                mediaFilter === 'VIDEO'
                  ? 'bg-amber text-black font-black shadow-sm'
                  : 'text-[#ebbbb4]/70 hover:text-white'
              }`}
            >
              🎥 Videos
            </button>
          </div>

          {isSelectionMode && (
            <button
              type="button"
              onClick={handleSelectAll}
              className="text-[11px] font-bold text-amber hover:underline cursor-pointer"
            >
              {selectedIds.length === filteredPhotos.length ? 'Deselect All' : 'Select All'}
            </button>
          )}
        </div>

        {/* Evidence Grid */}
        {filteredPhotos.length === 0 ? (
          <div className="p-8 text-center text-[#ebbbb4]/60 text-xs">
            No inspection captures found matching your filter criteria.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5">
            {filteredPhotos.map((photo) => {
              const isSelected = selectedIds.includes(photo.id);
              const isMajor = photo.pdiSeverity === 'Major';
              const isTPQA = photo.jobTitle === 'TPQA';
              const isPMC = photo.jobTitle === 'PMC';
              const isVideo = photo.mediaType === 'video';
              const displayImg = photo.thumbnailUrl || photo.stampedUrl || photo.originalUrl;

              return (
                <div
                  key={photo.id}
                  className={`group relative rounded-xl bg-[#2f1a17] border overflow-hidden cursor-pointer active:scale-95 transition-all shadow-md flex flex-col ${
                    isSelected
                      ? 'border-amber ring-2 ring-amber'
                      : 'border-white/10 hover:border-amber/40'
                  }`}
                  onClick={() => {
                    if (isSelectionMode) {
                      toggleSelectPhoto(photo.id);
                    } else {
                      onOpenPhoto(photo);
                    }
                  }}
                >
                  <div className="relative w-full h-32 bg-black/60 overflow-hidden">
                    <img
                      alt={photo.activityType}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      src={displayImg}
                    />

                    {/* Selection Checkbox or Quick Delete */}
                    {isSelectionMode ? (
                      <div
                        className="absolute top-2 right-2 z-20 w-6 h-6 rounded-md bg-black/80 border flex items-center justify-center shadow-lg"
                        style={{ borderColor: isSelected ? '#f59e0b' : '#ffffff' }}
                        onClick={(e) => toggleSelectPhoto(photo.id, e)}
                      >
                        {isSelected && (
                          <span className="material-symbols-outlined text-[16px] text-amber font-bold">
                            check
                          </span>
                        )}
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="absolute top-1.5 right-1.5 z-20 w-7 h-7 rounded-lg bg-black/80 hover:bg-red-600/90 text-white/70 hover:text-white flex items-center justify-center transition-all cursor-pointer shadow-md border border-white/10"
                        title="Delete photo"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleteConfirmTarget({
                            ids: [photo.id],
                            label: photo.jobId || photo.space,
                          });
                        }}
                      >
                        <span className="material-symbols-outlined text-[14px]">delete</span>
                      </button>
                    )}

                    {/* Badge top left */}
                    <div
                      className={`absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/80 backdrop-blur-sm font-mono text-[9px] font-black tracking-wider border ${
                        isMajor
                          ? 'text-primary border-primary/40'
                          : isTPQA
                          ? 'text-accent border-accent/40'
                          : isPMC
                          ? 'text-secondary border-secondary/40'
                          : 'text-white border-white/20'
                      }`}
                    >
                      {photo.pdiSeverity ? `MAJOR` : photo.jobTitle}
                    </div>

                    {/* Video Tag */}
                    {isVideo && (
                      <div className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-red-600/90 text-white font-mono text-[9px] font-black flex items-center gap-0.5">
                        <span className="material-symbols-outlined text-[11px]">videocam</span>
                        VIDEO
                      </div>
                    )}

                    {/* Bottom overlay inside thumbnail */}
                    <div className="absolute bottom-1 inset-x-1 px-1.5 py-0.5 rounded bg-black/75 backdrop-blur-sm text-[9px] text-[#ffdad4] truncate font-mono">
                      {photo.floor} • #{photo.unitNo.replace(/^(Villa|Flat)\s*#?/i, '')}
                    </div>
                  </div>

                  <div className="p-2 flex flex-col gap-0.5">
                    <span className="text-[11px] font-bold text-white truncate">{photo.space}</span>
                    <div className="flex items-center justify-between text-[9.5px] text-[#ebbbb4]/70">
                      <span
                        className={`truncate ${
                          isTPQA ? 'text-accent' : isMajor ? 'text-primary' : 'text-amber'
                        }`}
                      >
                        {photo.activityType}
                      </span>
                      <span className="shrink-0 font-mono">
                        {new Date(photo.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Floating Bottom Selection Bar (when in selection mode) */}
      {isSelectionMode && selectedIds.length > 0 && (
        <div className="fixed bottom-0 inset-x-0 z-50 max-w-[428px] mx-auto p-3 bg-[#1a0c0a]/95 backdrop-blur-xl border-t border-white/15 shadow-[0_-8px_30px_rgba(0,0,0,0.9)] flex items-center justify-between gap-2 animate-in slide-in-from-bottom duration-200">
          <div className="flex flex-col">
            <span className="text-xs font-black text-amber">
              {selectedIds.length} Selected
            </span>
            <span className="text-[9.5px] text-[#ebbbb4]/60 font-mono">Batch Tools Ready</span>
          </div>

          <div className="flex items-center gap-1.5">
            {/* Compare Button (enabled when exactly 2 selected) */}
            {selectedIds.length === 2 && (
              <button
                type="button"
                onClick={handleCompareClick}
                className="px-3 py-2 rounded-xl bg-accent text-[#00285b] font-black text-xs flex items-center gap-1 cursor-pointer active:scale-95 shadow-md"
              >
                <span className="material-symbols-outlined text-[16px]">compare</span>
                <span>Compare (2)</span>
              </button>
            )}

            {/* Targeted PDF Report */}
            <button
              type="button"
              onClick={handleGenerateReportSelected}
              className="px-3 py-2 rounded-xl bg-primary text-[#5c0000] font-black text-xs flex items-center gap-1 cursor-pointer active:scale-95 shadow-md"
            >
              <span className="material-symbols-outlined text-[16px]">picture_as_pdf</span>
              <span>Report ({selectedIds.length})</span>
            </button>

            {/* Batch Delete */}
            <button
              type="button"
              onClick={handleBatchDeleteClick}
              className="p-2 rounded-xl bg-red-500/20 text-red-400 hover:bg-red-500/30 font-bold active:scale-95 cursor-pointer"
              title="Delete Selected"
            >
              <span className="material-symbols-outlined text-[18px]">delete</span>
            </button>
          </div>
        </div>
      )}

      {/* In-App Delete Confirmation Modal */}
      {deleteConfirmTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setDeleteConfirmTarget(null)}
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
                <h3 className="text-sm font-bold text-white">Permanently Delete Evidence?</h3>
                <span className="text-[11px] text-[#ebbbb4]/70 font-mono truncate">
                  {deleteConfirmTarget.label}
                </span>
              </div>
            </div>

            <p className="text-xs text-[#ebbbb4]/80 leading-relaxed">
              Are you sure you want to permanently remove {deleteConfirmTarget.ids.length === 1 ? 'this capture' : `${deleteConfirmTarget.ids.length} selected captures`} from your device IndexedDB? This action is irreversible.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/10">
              <button
                type="button"
                className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-[#ffdad4] transition-all cursor-pointer"
                onClick={() => setDeleteConfirmTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-xs font-black text-white flex items-center gap-1.5 shadow-lg active:scale-95 transition-all cursor-pointer"
                onClick={handleConfirmDelete}
              >
                <span className="material-symbols-outlined text-[16px]">delete</span>
                <span>Confirm Delete ({deleteConfirmTarget.ids.length})</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
