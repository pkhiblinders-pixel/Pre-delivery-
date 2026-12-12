import React, { useRef, useState } from 'react';
import { Discipline, PropertyType, StorageStats } from '../types';

interface ConfigModalProps {
  discipline: Discipline;
  propertyType: PropertyType;
  projectName: string;
  jobId: string;
  unitNo: string;
  floor: string;
  space: string;
  activityType: string;
  subActivity?: string;
  inspectorName: string;
  companyName: string;
  defaultNotes: string;
  soundEnabled: boolean;
  gpsFormat: string;
  storageStats: StorageStats;
  onDisciplineChange: (d: Discipline) => void;
  onPropertyTypeChange: (pt: PropertyType) => void;
  onProjectNameChange: (name: string) => void;
  onJobIdChange: (id: string) => void;
  onRegenJobId: () => void;
  onUnitNoChange: (unit: string) => void;
  onFloorChange: (floor: string) => void;
  onSpaceChange: (space: string) => void;
  onActivityTypeChange: (act: string) => void;
  onSubActivityChange?: (sub: string) => void;
  onInspectorNameChange: (name: string) => void;
  onDefaultNotesChange: (notes: string) => void;
  onSoundToggle: (enabled: boolean) => void;
  onGpsFormatChange: (fmt: string) => void;
  onExportJSON: () => void;
  onImportJSON: (file: File) => void;
  onExportCSV: () => void;
  onExportZIP: () => void;
  onClearDB: () => void;
  onOpenInstallModal?: () => void;
  onClose: () => void;
}

export const ConfigModal: React.FC<ConfigModalProps> = ({
  discipline,
  propertyType,
  projectName,
  jobId,
  unitNo,
  floor,
  space,
  activityType,
  subActivity,
  inspectorName,
  companyName,
  defaultNotes,
  soundEnabled,
  gpsFormat,
  storageStats,
  onDisciplineChange,
  onPropertyTypeChange,
  onProjectNameChange,
  onJobIdChange,
  onRegenJobId,
  onUnitNoChange,
  onFloorChange,
  onSpaceChange,
  onActivityTypeChange,
  onSubActivityChange,
  onInspectorNameChange,
  onDefaultNotesChange,
  onSoundToggle,
  onGpsFormatChange,
  onExportJSON,
  onImportJSON,
  onExportCSV,
  onExportZIP,
  onClearDB,
  onOpenInstallModal,
  onClose,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isExportingZip, setIsExportingZip] = useState(false);
  const [showAdvancedDB, setShowAdvancedDB] = useState(false);

  const VILLA_PRESETS = ['Villa 1', 'Villa 2', 'Villa 5', 'Villa 8', 'Villa 12', 'Villa 15', 'Villa 24'];
  const FLOOR_PRESETS = ['Basement', 'Ground Floor', '1st Floor', '2nd Floor', '3rd Floor', '4th Floor', '5th Floor', 'Terrace'];
  const SPACE_PRESETS = ['Living Room', 'Master Bedroom', 'Bedroom 2', 'Kitchen', 'Balcony', 'Toilet / Bath', 'Dining Area'];
  const ACTIVITY_PRESETS = [
    'Brickwork / Blockwork',
    'Plastering',
    'Waterproofing',
    'Tiling / Flooring',
    'Painting',
    'Electrical Conduit',
    'Plumbing & Drainage',
    'Rebar & Shuttering',
    'Door & Window Fitting',
    'Snagging / Finishing',
  ];

  const formatBytes = (bytes: number) => {
    if (!bytes || bytes === 0) return '0 KB';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportJSON(file);
    }
  };

  const handleZipClick = async () => {
    setIsExportingZip(true);
    try {
      await onExportZIP();
    } finally {
      setIsExportingZip(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-end justify-center select-none"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[428px] max-h-[94vh] flex flex-col bg-[#210e0b] rounded-t-3xl shadow-[0_-8px_36px_rgba(0,0,0,0.98)] border-t border-white/15 overflow-hidden text-[#ffdad4]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Pull Handle */}
        <div className="w-full pt-3 pb-1 flex justify-center cursor-pointer shrink-0" onClick={onClose}>
          <div className="w-12 h-1.5 bg-white/20 rounded-full hover:bg-white/40 transition-colors"></div>
        </div>

        {/* Master Header: PROJECT & INSPECTION HEADER METADATA */}
        <div className="px-4 py-3 flex items-center justify-between border-b border-white/10 shrink-0 bg-[#210e0b]/95">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-[20px]">apartment</span>
            <span className="font-headline text-[13px] font-bold tracking-wider uppercase text-white">
              PROJECT &amp; INSPECTION CONFIG
            </span>
          </div>
          <button
            className="w-7 h-7 rounded-full bg-primary flex items-center justify-center text-[#5c0000] font-bold hover:bg-[#ff6957] cursor-pointer active:scale-95 transition-all"
            onClick={onClose}
            type="button"
          >
            <span className="material-symbols-outlined text-[16px]">close</span>
          </button>
        </div>

        {/* Scrollable Form Body */}
        <div className="smooth-scroll-y flex-1 p-4 space-y-4 text-[#ffdad4]">
          {/* Mobile APK & App Installation Quick Banner */}
          {onOpenInstallModal && (
            <div className="p-3 rounded-2xl bg-gradient-to-r from-emerald-950/40 via-black/60 to-black/80 border border-emerald-500/30 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[19px]">install_mobile</span>
                </div>
                <div>
                  <span className="text-[11.5px] font-bold text-white block">Download APK &amp; Mobile App</span>
                  <span className="text-[9.5px] text-[#ebbbb4]/70">Install natively on Android / iOS</span>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenInstallModal}
                className="py-1.5 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-black font-extrabold text-[10.5px] tracking-wide flex items-center gap-1 shadow-md transition cursor-pointer"
              >
                <span>Install</span>
                <span className="material-symbols-outlined text-[13px]">arrow_forward</span>
              </button>
            </div>
          )}

          {/* Row 1: Project Name & Job ID */}
          <div className="space-y-3">
            {/* Project Name */}
            <div className="space-y-1.5">
              <label className="text-[12px] font-semibold text-white flex items-center gap-1.5">
                <span className="material-symbols-outlined text-primary text-[16px]">apartment</span>
                <span>Project Name</span>
              </label>
              <input
                className="w-full bg-[#2f1a17] border border-white/10 focus:border-primary focus:ring-1 focus:ring-primary rounded-xl px-3.5 py-2.5 text-xs text-white outline-none font-medium transition-all shadow-inner placeholder-white/30"
                type="text"
                value={projectName}
                onChange={(e) => onProjectNameChange(e.target.value)}
                placeholder="e.g. Siva Sai Infra Myra villa's"
              />
            </div>

            {/* Job / Reference ID (Auto-Gen) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[12px] font-semibold text-white flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-amber text-[16px]">verified_user</span>
                  <span>Job / Reference ID <span className="text-[10px] text-[#ebbbb4]/60 font-normal">(Auto-Gen)</span></span>
                </label>
                <button
                  type="button"
                  onClick={onRegenJobId}
                  className="flex items-center gap-1 text-[11px] font-bold text-primary hover:underline cursor-pointer active:scale-95"
                >
                  <span className="material-symbols-outlined text-[14px]">refresh</span>
                  <span>Regen ID</span>
                </button>
              </div>

              <div className="relative flex items-center">
                <input
                  className="w-full bg-[#2f1a17] border border-white/10 focus:border-primary rounded-xl pl-3.5 pr-10 py-2.5 text-xs font-mono font-bold text-amber outline-none shadow-inner"
                  type="text"
                  value={jobId}
                  onChange={(e) => onJobIdChange(e.target.value)}
                />
                <button
                  type="button"
                  onClick={onRegenJobId}
                  className="absolute right-2.5 text-[#ebbbb4]/70 hover:text-white cursor-pointer active:scale-90"
                  title="Generate new Unique ID"
                >
                  <span className="material-symbols-outlined text-[16px]">cached</span>
                </button>
              </div>
            </div>
          </div>

          {/* Row 2: Job Title / Discipline */}
          <div className="space-y-1.5">
            <label className="text-[12px] font-semibold text-white flex items-center gap-1.5">
              <span className="material-symbols-outlined text-primary text-[16px]">badge</span>
              <span>Job Title / Discipline</span>
            </label>
            <div className="grid grid-cols-3 gap-2 p-1 rounded-2xl bg-[#1c0c0a] border border-white/10">
              {(['TPQA', 'PMC', 'PDI'] as const).map((d) => (
                <button
                  key={d}
                  className={`py-2.5 rounded-xl text-xs font-black uppercase tracking-wider cursor-pointer transition-all ${
                    discipline === d
                      ? d === 'PDI'
                        ? 'bg-primary text-[#5c0000] shadow-[0_0_15px_rgba(255,85,64,0.4)]'
                        : d === 'PMC'
                        ? 'bg-[#488fff] text-white shadow-[0_0_15px_rgba(72,143,255,0.4)]'
                        : 'bg-amber text-[#331c00] shadow-[0_0_15px_rgba(245,158,11,0.4)]'
                      : 'text-[#ebbbb4]/70 hover:text-white bg-[#2f1a17]'
                  }`}
                  onClick={() => onDisciplineChange(d)}
                  type="button"
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          {/* Row 3: Type (Flat / Villa) & Villa Number / ID */}
          <div className="grid grid-cols-2 gap-3">
            {/* Type */}
            <div className="space-y-1.5">
              <label className="text-[12px] font-semibold text-white flex items-center gap-1.5">
                <span className="material-symbols-outlined text-primary text-[16px]">home</span>
                <span>Type</span>
              </label>
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#1c0c0a] border border-white/10">
                {(['Flat', 'Villa'] as const).map((pt) => (
                  <button
                    key={pt}
                    className={`py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      propertyType === pt
                        ? 'bg-primary text-[#5c0000] shadow-[0_0_12px_rgba(255,85,64,0.4)] font-black'
                        : 'text-[#ebbbb4]/70 hover:text-white bg-[#2f1a17]'
                    }`}
                    onClick={() => onPropertyTypeChange(pt)}
                    type="button"
                  >
                    {pt}
                  </button>
                ))}
              </div>
            </div>

            {/* Villa / Flat Number */}
            <div className="space-y-1.5">
              <label className="text-[12px] font-semibold text-white flex items-center gap-1.5">
                <span className="material-symbols-outlined text-primary text-[16px]">tag</span>
                <span>{propertyType} Number / ID</span>
              </label>
              <input
                className="w-full bg-[#2f1a17] border border-white/10 focus:border-primary rounded-xl px-3.5 py-2 text-xs font-mono font-bold text-white outline-none"
                type="text"
                value={unitNo}
                onChange={(e) => onUnitNoChange(e.target.value)}
                placeholder="103"
              />
            </div>
          </div>

          {/* Quick Villa Presets */}
          <div className="flex flex-wrap gap-1.5">
            {VILLA_PRESETS.map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => onUnitNoChange(v)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-all cursor-pointer ${
                  unitNo === v || unitNo.includes(v.replace('Villa ', ''))
                    ? 'bg-[#3b2421] text-primary border-primary/60 font-bold'
                    : 'bg-[#2f1a17] text-[#ebbbb4]/70 border-white/10 hover:text-white hover:border-white/20'
                }`}
              >
                {v}
              </button>
            ))}
          </div>

          {/* Row 4: Floor & Space / Room Details */}
          <div className="space-y-3">
            {/* Floor input */}
            <div className="space-y-1.5">
              <label className="text-[12px] font-semibold text-white flex items-center gap-1.5">
                <span className="material-symbols-outlined text-primary text-[16px]">layers</span>
                <span>Floor</span>
              </label>
              <input
                className="w-full bg-[#2f1a17] border border-white/10 focus:border-primary rounded-xl px-3.5 py-2 text-xs font-bold text-white outline-none font-sans"
                type="text"
                value={floor}
                onChange={(e) => onFloorChange(e.target.value)}
                placeholder="e.g. Ground Floor, Staircase"
              />
              {/* Floor Presets */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {FLOOR_PRESETS.map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => onFloorChange(f)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-all cursor-pointer ${
                      floor === f
                        ? 'bg-[#3b2421] text-primary border-primary/60 font-bold'
                        : 'bg-[#2f1a17] text-[#ebbbb4]/70 border-white/10 hover:text-white'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {/* Space / Room Details */}
            <div className="space-y-1.5">
              <label className="text-[12px] font-semibold text-white flex items-center gap-1.5">
                <span className="material-symbols-outlined text-primary text-[16px]">explore</span>
                <span>Space / Room Details</span>
              </label>
              <input
                className="w-full bg-[#2f1a17] border border-white/10 focus:border-primary rounded-xl px-3.5 py-2 text-xs font-bold text-white outline-none font-sans"
                type="text"
                value={space}
                onChange={(e) => onSpaceChange(e.target.value)}
                placeholder="e.g. Master Bedroom, Kitchen, Living Room"
              />
              {/* Space Presets */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {SPACE_PRESETS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => onSpaceChange(s)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-all cursor-pointer ${
                      space === s
                        ? 'bg-[#3b2421] text-primary border-primary/60 font-bold'
                        : 'bg-[#2f1a17] text-[#ebbbb4]/70 border-white/10 hover:text-white'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Row 5: Type of Activity */}
          <div className="space-y-1.5">
            <label className="text-[12px] font-semibold text-white flex items-center gap-1.5">
              <span className="material-symbols-outlined text-amber text-[16px]">tune</span>
              <span>Type of Activity</span>
            </label>
            <input
              className="w-full bg-[#2f1a17] border border-white/10 focus:border-primary rounded-xl px-3.5 py-2 text-xs font-bold text-white outline-none font-sans"
              type="text"
              value={activityType}
              onChange={(e) => onActivityTypeChange(e.target.value)}
              placeholder="e.g. Waterproofing, Plastering, Brickwork, Tiling"
            />
            {/* Activity Presets */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {ACTIVITY_PRESETS.map((act) => (
                <button
                  key={act}
                  type="button"
                  onClick={() => onActivityTypeChange(act)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-all cursor-pointer ${
                    activityType === act
                      ? 'bg-[#3b2421] text-amber border-amber/60 font-bold'
                      : 'bg-[#2f1a17] text-[#ebbbb4]/70 border-white/10 hover:text-white'
                  }`}
                >
                  {act}
                </button>
              ))}
            </div>
          </div>

          {/* Row 5b: Sub-Activity */}
          {subActivity !== undefined && onSubActivityChange && (
            <div className="space-y-1.5">
              <label className="text-[12px] font-semibold text-white flex items-center gap-1.5">
                <span className="material-symbols-outlined text-amber text-[16px]">playlist_add_check</span>
                <span>Sub-Activity</span>
              </label>
              <input
                className="w-full bg-[#2f1a17] border border-white/10 focus:border-amber rounded-xl px-3.5 py-2 text-xs font-bold text-amber outline-none font-sans"
                type="text"
                value={subActivity}
                onChange={(e) => onSubActivityChange(e.target.value)}
                placeholder="e.g. Joint Grouting, Snag Identification, Ponding Test"
              />
            </div>
          )}

          {/* Row 6: Lead Inspector & Company / Organization */}
          <div className="grid grid-cols-2 gap-3">
            {/* Lead Inspector */}
            <div className="space-y-1.5">
              <label className="text-[12px] font-semibold text-white flex items-center gap-1.5">
                <span className="material-symbols-outlined text-primary text-[16px]">person</span>
                <span>Lead Inspector</span>
              </label>
              <input
                className="w-full bg-[#2f1a17] border border-white/10 focus:border-primary rounded-xl px-3.5 py-2 text-xs font-bold text-white outline-none font-sans"
                type="text"
                value={inspectorName}
                onChange={(e) => onInspectorNameChange(e.target.value)}
                placeholder="M.srikanth"
              />
            </div>

            {/* Company / Organization */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[12px] font-semibold text-white flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-emerald-400 text-[16px]">business</span>
                  <span>Company / Org</span>
                </label>
                <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-400 font-mono font-bold">
                  Fixed
                </span>
              </div>
              <input
                className="w-full bg-[#2f1a17] border border-white/10 focus:border-primary rounded-xl px-3.5 py-2 text-xs font-black text-white outline-none font-sans"
                type="text"
                value={companyName}
                readOnly
              />
            </div>
          </div>

          {/* Row 7: Default Observation Notes */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-[12px] font-semibold text-white flex items-center gap-1.5">
                <span className="material-symbols-outlined text-primary text-[16px]">description</span>
                <span>Default Observation Notes <span className="text-[10px] text-[#ebbbb4]/60 font-normal">(Optional watermark text)</span></span>
              </label>
              {defaultNotes && (
                <button
                  type="button"
                  onClick={() => onDefaultNotesChange('')}
                  className="text-[11px] font-bold text-amber hover:underline cursor-pointer"
                >
                  Clear Notes
                </button>
              )}
            </div>
            <textarea
              className="w-full bg-[#2f1a17] border border-white/10 focus:border-primary rounded-xl p-3 text-xs text-white outline-none font-sans leading-relaxed"
              rows={2}
              value={defaultNotes}
              onChange={(e) => onDefaultNotesChange(e.target.value)}
              placeholder="e.g. Grouting not done properly between granite joints"
            />
          </div>

          {/* Collapsible Storage Engine, Export & Telemetry Settings */}
          <div className="pt-2 border-t border-white/10">
            <button
              type="button"
              onClick={() => setShowAdvancedDB((prev) => !prev)}
              className="w-full py-2 px-3 rounded-xl bg-[#2f1a17] border border-white/10 flex items-center justify-between text-xs font-bold text-amber hover:bg-[#3b2421] transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[17px]">backup</span>
                <span>Backup and Restore</span>
              </span>
              <span className="material-symbols-outlined text-[16px]">
                {showAdvancedDB ? 'expand_less' : 'expand_more'}
              </span>
            </button>

            {showAdvancedDB && (
              <div className="mt-3 p-3.5 rounded-2xl bg-[#1c0c0a] border border-white/10 space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    className="py-2 px-2.5 rounded-xl bg-[#2f1a17] hover:bg-[#3b2421] border border-white/10 text-[11px] font-bold text-amber flex items-center justify-center gap-1.5 active:scale-95 cursor-pointer"
                    onClick={onExportJSON}
                    type="button"
                  >
                    <span className="material-symbols-outlined text-[15px]">file_download</span>
                    <span>JSON Backup</span>
                  </button>

                  <button
                    className="py-2 px-2.5 rounded-xl bg-[#2f1a17] hover:bg-[#3b2421] border border-white/10 text-[11px] font-bold text-primary flex items-center justify-center gap-1.5 active:scale-95 cursor-pointer"
                    onClick={() => fileInputRef.current?.click()}
                    type="button"
                  >
                    <span className="material-symbols-outlined text-[15px]">file_upload</span>
                    <span>Restore JSON</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json,application/json"
                    className="hidden"
                    onChange={handleFileChange}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    className="py-2 px-2.5 rounded-xl bg-[#2f1a17] hover:bg-[#3b2421] border border-white/10 text-[11px] font-bold text-emerald-400 flex items-center justify-center gap-1.5 active:scale-95 cursor-pointer"
                    onClick={onExportCSV}
                    type="button"
                  >
                    <span className="material-symbols-outlined text-[15px]">table_view</span>
                    <span>CSV Metadata</span>
                  </button>

                  <button
                    className="py-2 px-2.5 rounded-xl bg-primary/20 hover:bg-primary/30 border border-primary/40 text-[11px] font-bold text-primary flex items-center justify-center gap-1.5 active:scale-95 cursor-pointer"
                    onClick={handleZipClick}
                    disabled={isExportingZip}
                    type="button"
                  >
                    <span className="material-symbols-outlined text-[15px]">folder_zip</span>
                    <span>{isExportingZip ? 'Bundling...' : 'ZIP Images + CSV'}</span>
                  </button>
                </div>

                <div className="flex items-center justify-between text-[10px] text-[#ebbbb4]/80 pt-1">
                  <span>Shutter Audio:</span>
                  <button
                    type="button"
                    onClick={() => onSoundToggle(!soundEnabled)}
                    className="text-primary font-bold hover:underline cursor-pointer"
                  >
                    {soundEnabled ? 'Enabled' : 'Muted'}
                  </button>
                </div>

                <div className="flex items-center justify-between text-[10px] text-[#ebbbb4]/80 pt-1 border-t border-white/10">
                  <span>Database: bhaaje_field_survey_db</span>
                  <button
                    type="button"
                    onClick={onClearDB}
                    className="text-red-400 font-bold hover:underline cursor-pointer"
                  >
                    Reset DB
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Master Apply Button */}
          <button
            className="w-full h-12 rounded-2xl bg-primary hover:bg-[#ff6957] text-[#5c0000] text-xs uppercase font-extrabold flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(255,85,64,0.45)] cursor-pointer active:scale-[0.98] transition-all"
            onClick={onClose}
            type="button"
          >
            <span className="material-symbols-outlined text-[18px]">verified</span>
            <span>Apply &amp; Synchronize with Viewfinder</span>
          </button>
        </div>
      </div>
    </div>
  );
};
