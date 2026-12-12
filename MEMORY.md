# Project Memory & Developer Handover — AK Field Pro

> **Purpose**: Single source of truth for onboarding engineers and AI assistants so anyone can understand the architecture, product decisions, data contracts, gotchas, and immediately resume development.

---

## 1. Project Overview

- **App Name**: `AK Field Pro — Integrated Camera, Gallery & Map` (`metadata.json`)
- **Domain**: Offline-first mobile web application (PWA) for civil engineering field inspections — **PDI** (Pre-Delivery Inspection / Snags), **TPQA** (Third-Party Quality Audit), and **PMC** (Project Management Consultancy).
- **Primary Workflow**: Capture site photos/videos with burned-in QA/QC telemetry watermarks (GPS, floor, unit, space, trade, sub-activity, 4-level stage hierarchy) → persist locally in IndexedDB → inspect/compare in Gallery → visualize on Leaflet Site Map → generate formatted PDF/print Executive Audit Dossiers.

### Tech Stack
- **Framework**: React 19 + TypeScript + Vite 8 (`vite --port=3000 --host=0.0.0.0`)
- **Styling**: Tailwind CSS v4 (`@tailwindcss/vite`, `@import "tailwindcss";` in `src/index.css`) + Google Material Symbols (`material-symbols-outlined`)
- **Animations**: `motion` (`motion/react` v12) for the `MorphingPopover` stage hierarchy selector
- **Mapping**: `leaflet` (OpenStreetMap tiles styled via CSS filters — zero external API keys)
- **Exports & Media**: `jspdf` (PDF dossier generation), `jszip` (bulk exports), `exifr` (EXIF parsing), HTML5 2D Canvas (`watermarkEngine.ts`)
- **Persistence**: Client-side **IndexedDB** (`src/db/indexedDB.ts`) — offline-first, no backend database currently wired.

### Commands
- `npm run dev` — Start Vite dev server on port `3000`
- `npm run build` — Production Vite bundle
- `npm run lint` — TypeScript typecheck (`tsc --noEmit`)

---

## 2. Repository Map

```text
/
├── index.html                        # Entry HTML, fonts, Material Symbols, PWA manifest link
├── metadata.json                     # App name, description, camera/geolocation permissions
├── package.json                      # Dependencies & scripts
├── vite.config.ts                    # Vite config (@ alias -> root)
├── public/
│   ├── manifest.json                 # PWA Web App Manifest
│   ├── sw.js                         # Service worker for offline caching / installability
│   └── icon-*.png / apple-touch-icon.png / icon.svg
├── hooks/use-click-outside.ts        # Root re-export of src/hooks/use-click-outside.ts
├── lib/utils.ts                      # Root re-export of src/lib/utils.ts
└── src/
    ├── main.tsx                      # React root mount + SW registration
    ├── index.css                     # Tailwind v4 theme tokens, HUD glass classes, print CSS, Leaflet tile filters
    ├── types.ts                      # Core TypeScript interfaces (BhaajeCapturedRecord, AuditReport, MapPin, StorageStats)
    ├── App.tsx                       # Central state container, HUD layout, capture pipeline, modal/drawer orchestrator
    ├── db/
    │   └── indexedDB.ts              # IndexedDB database (`bhaaje_field_survey_db`) CRUD & storage stats
    ├── data/
    │   ├── initialData.ts            # Floors, spaces, trades, sub-activities, site fallback camera feeds, seed audit reports
    │   └── stagesData.ts             # 4-tier Multi-Stage Hierarchy data (5 Super Stages -> Stages -> Sub-Stages -> Sub-Sub Stages)
    ├── hooks/
    │   ├── use-click-outside.ts      # Click-outside hook (with 60ms attach delay to avoid closing on open click)
    │   └── usePWAInstall.ts          # Captures `beforeinstallprompt` + OS detection (Android/iOS)
    ├── lib/
    │   └── utils.ts                  # `cn(...)` className merge helper
    ├── utils/
    │   ├── watermarkEngine.ts        # HTML5 Canvas burn-in stamp engine (includes stageHierarchy tag)
    │   ├── geoService.ts             # Geolocation & reverse geocoding helpers
    │   ├── foregroundGeoService.ts   # Foreground-locked GPS watcher (persists across backgrounding)
    │   ├── pdfGenerator.ts           # jsPDF executive dossier renderer
    │   └── exportUtils.ts            # ZIP/image export helpers
    └── components/
        ├── CameraViewport.tsx        # Hardware MediaStream / fallback feed, tap-to-focus, left & right quick-action rails
        ├── MorphingStageSelector.tsx # 4-level cascading stage picker + global search + breadcrumbs + custom stage entry
        ├── ui/morphing-popover.tsx   # Spring-animated `MorphingPopover` (Portal-rendered to `document.body`)
        ├── FloorDialModal.tsx        # Quick drawer for Floor selection
        ├── SpaceDialModal.tsx        # Quick drawer for Space / Staircase selection
        ├── KineticTradeWheel.tsx     # Rotational kinetic wheel for Trade Activity selection
        ├── KineticSubActivityWheel.tsx # Rotational wheel for Sub-Activity selection
        ├── UnitEditModal.tsx         # Edit Property Type (Villa/Flat/Commercial) & Unit number
        ├── ConfigModal.tsx           # Project metadata, inspector name, default notes, GPS format, sound settings
        ├── GalleryModal.tsx          # Evidence vault grid with filters & bulk actions
        ├── PhotoViewerModal.tsx      # Full-screen media viewer with stamped metadata & stageHierarchy display
        ├── DualCompareModal.tsx      # Interactive before/after split comparison slider
        ├── MapModal.tsx              # Interactive Leaflet geofence map with layer toggles (satellite/cad/snags)
        ├── ReportsModal.tsx          # Reports Hub with live interrelated KPIs & audit cards
        ├── DossierModal.tsx          # Individual audit report detail view
        ├── ReportGenerator.tsx       # Executive Audit Report & PDF/Print Dossier Builder
        ├── GpsStatusModal.tsx        # GPS diagnostics, accuracy, calibration, foreground lock toggle
        └── InstallAppModal.tsx       # Mobile install guide (Android PWA/APK manifest, iOS Safari, QR code)
```

---

## 3. Core Architecture & Data Flow

### State Management (`src/App.tsx`)
All core inspection state lives in `src/App.tsx` and flows down via props:
- **Location & Telemetry**: `liveGeo`, `liveAddress`, `gpsStatus` (`'locating' | 'locked' | 'denied' | 'unavailable'`), `foregroundLockEnabled`.
- **Inspection Context**:
  - `discipline`: `'PDI' | 'TPQA' | 'PMC'`
  - `snagSeverity`: `'Major' | 'Minor'` (active when `discipline !== 'TPQA'`)
  - `tpqaStage`: `'Pre' | 'Post'` (active when `discipline === 'TPQA'`)
  - `propertyType`: `'Villa' | 'Flat' | 'Commercial'`, `currentUnit`
  - `currentFloorIndex`, `currentSpaceIndex`, `currentTradeIndex`, `currentSubActivity`
  - `stageHierarchy`: `StageHierarchySelection | null` (`{ superStage, stage, subStage, subSubStage, fullPath }`)
- **Overlay Coordination**: `openDrawer` union type controls mutually exclusive overlays:
  `'floor' | 'space' | 'trade' | 'subActivity' | 'unit' | 'config' | 'dossier' | 'stage' | null`
  `closeAllOverlays()` resets tabs, drawers, photo viewer, and comparison modal before opening a new drawer.

### Media Capture Pipeline
1. User taps shutter (`PHOTO`) or stops recording (`VIDEO`).
2. `CameraViewport` (via `useImperativeHandle`) captures current video frame (or fallback site feed).
3. `watermarkEngine.ts` composites the metadata overlay onto an HTML5 Canvas — including `floor`, `propertyType`, `unitNo`, `space`, `activityType`, `subActivity`, `stageHierarchy` (`Stage: <subSubStage || stage>`), GPS coordinates, timestamp, and notes — producing `originalUrl`, `stampedUrl`, and `thumbnailUrl`.
4. Record (`BhaajeCapturedRecord`) is saved to IndexedDB via `savePhotoToDB()` in `src/db/indexedDB.ts`, updating `photos`, `reports`, and `storageStats`.

### IndexedDB Schema (`src/db/indexedDB.ts`)
- **Database**: `bhaaje_field_survey_db` (v1)
- **Object Stores**:
  1. `bhaaje_captured_photos_v1` (keyPath: `id`; indexes: `timestamp`, `jobTitle`, `unitNo`, `pdiSeverity`)
  2. `bhaaje_inspection_metadata_v1` (keyPath: `jobId`; index: `projectName`)
  3. `bhaaje_stamp_config_v1` (keyPath: `key`)
  4. `bhaaje_last_geo_v1` (keyPath: `id`)

---

## 4. Key Features & Design Decisions (User History)

Keep these explicit user decisions in mind before changing UI or branding:

1. **Quick Action Rail Placement (No Duplicate Top Buttons)**:
   - Side icon-only quick-action rails are docked vertically on the middle-left and middle-right edges of `CameraViewport.tsx`:
     - **Left Rail**: Floor (`stairs`, amber) → Trade Activity (`construction`, primary) → **Multi-Stage Hierarchy** (`account_tree`, emerald, directly below Trade Activity).
     - **Right Rail**: Space/Staircase (`meeting_room`, accent) → Sub-Activity (`checklist`, amber).
   - **Important**: Duplicate quick-action buttons on the top HUD were explicitly added and then **removed** per user request. Keep quick-action triggers on the side rails only.
   - Row 4 of the Top HUD displays a compact active **Stage Hierarchy pill** only when `stageHierarchy?.fullPath` is set (tapping it re-opens the `'stage'` drawer; `✕` clears it).

2. **Multi-Stage Hierarchy Feature (`MorphingStageSelector.tsx`)**:
   - Placed directly below Trade Activity on the left rail.
   - Uses the custom `MorphingPopover` (`src/components/ui/morphing-popover.tsx`) built with `motion/react` (`type: 'spring', bounce: 0.1, duration: 0.4`, `layoutId` shared element morphing).
   - 4 cascading levels defined in `src/data/stagesData.ts`:
     - **Level 1 — Super Stage** (`SS-01` Substructure & Foundation, `SS-02` Superstructure RCC, `SS-03` Masonry & Wet Finishes, `SS-04` MEP Services & Utilities, `SS-05` Architectural Finishes & Handover).
     - **Level 2 — Stage** (e.g., Excavation & Earthwork, PCC, Footing, Shuttering, Rebar, etc.).
     - **Level 3 — Sub-Stage** (e.g., Deep Trench Excavation, Anti-Termite Treatment, etc.).
     - **Level 4 — Sub-Sub Stage** (leaf checkpoints with codes like `SSS-101`, plus `+ Add Custom Sub-Sub Stage`).
   - Also supports live global search across all 4 tiers and clickable breadcrumb navigation.
   - Selection syncs to: Top HUD Row 4 pill, `watermarkEngine.ts`, `BhaajeCapturedRecord.stageHierarchy`, `AuditReport.stageHierarchy`, `PhotoViewerModal.tsx`, and `ReportsModal.tsx`.

3. **Reports Hub KPI Interrelation (`src/components/ReportsModal.tsx`)**:
   - The 3 top summary cards are computed live from real `reports`, `photos`, and `storageStats`:
     - **Active Audits**: `reports.length` (click filters to `'ALL'`).
     - **TPQA Pass %**: `(tpqaVerified / tpqaAudits.length) * 100` (falls back to overall `verifiedCount / totalAudits` if no TPQA records exist).
     - **Pending Sync**: Unverified audits (`status !== 'VERIFIED'`) or local un-synced capture count (`photos.length`), accompanied by live IndexedDB storage byte usage (`storageStats.usageBytes`) and a Sync action.

4. **Audit Report Engine Branding Removal (`ReportGenerator.tsx` / `pdfGenerator.ts`)**:
   - The user initially tested adding `"AK, Bhaaje PVT LTD, Engineering QA/QC Consultancy... / Ref, Verified audit"` and then explicitly instructed to **remove** that text from the Audit Report Engine. Do not re-add it unless requested.

5. **Mobile APK / PWA Install Icon (`InstallAppModal.tsx`)**:
   - Top-right HUD includes a compact emerald `install_mobile` icon button that opens `InstallAppModal` with Android native PWA install (`beforeinstallprompt`), downloadable APK manifest JSON (for PWABuilder), iOS Safari Add-to-Home-Screen guide, and scannable QR code.

---

## 5. Critical Gotchas & Architectural Rules

1. **MorphingPopover Portal & Event Handling (Do NOT regress)**:
   - `CameraViewport` has `overflow-hidden` and its left action rail uses `top-1/2 -translate-y-1/2`. Rendering a popover inline inside that rail clips and traps it in a 44px box.
   - **Solution in place**: `MorphingPopoverContent` renders via `createPortal(..., document.body)` with its own backdrop (`fixed inset-0 z-50`).
   - **Never** call `motion.create(...)` dynamically inside a component render function (causes unmount/remount on every render). `MorphingPopoverTrigger` renders `<motion.button>` directly with `e.stopPropagation()` so taps don't trigger camera tap-to-focus.
   - `useClickOutside` (`src/hooks/use-click-outside.ts`) intentionally delays listener registration by `60ms` so the opening click doesn't immediately close the popover.
   - `App.tsx` explicitly excludes `'stage'` from the generic quick-drawer backdrop (`openDrawer !== 'stage'`) because `MorphingPopoverContent` owns its own animated backdrop.

2. **Mobile-First Viewport Shell**:
   - App shell is constrained to a mobile camera frame (`max-w-[428px] mx-auto`), `overflow: hidden` on `html, body` (overridden in `@media print` for A4 report printing).
   - Use `.smooth-scroll-y` / `.smooth-scroll-x` utilities from `src/index.css` for scrollable modal interiors so touch gestures behave properly on mobile.

3. **Design System Tokens (`src/index.css`)**:
   - Surface: `#210e0b`, Container: `#2f1a17`, High: `#3b2421`
   - Primary Coral/Red: `#ff5540` | Secondary Rose: `#ffb4a8` | Amber: `#f59e0b` | Accent Blue: `#488fff` | Stage Emerald: `emerald-400/500`
   - Fonts: `Playfair Display` (`.font-headline`), `Atkinson Hyperlegible Next` (`.font-sans`), monospace for telemetry/codes.

4. **Path Aliases**:
   - `vite.config.ts` / `tsconfig.json` map `@` to the project root, which is why root re-exports exist in `/hooks/use-click-outside.ts` and `/lib/utils.ts` alongside `/src/hooks/` and `/src/lib/`. Prefer relative imports inside `src/`.

---

## 6. Current Status & Suggested Next Steps

### Working & Verified
- TypeScript lint (`npm run lint`) and Vite build (`npm run build`) pass cleanly with zero errors.
- Camera viewport (real hardware + fallback), GPS foreground telemetry, watermarking, IndexedDB vault, Gallery, Dual Compare, Leaflet Map, Reports Hub KPIs, PDF/Print Report Generator, PWA Install Modal, and the 4-tier Multi-Stage Hierarchy selector are all wired and operational.

### Open Opportunities / Future Work
- **Custom Stage Format Import**: In turn 7, the user mentioned *"ill give this format"* for the Multi-Stage Hierarchy — when the user supplies their custom Super Stage / Stage / Sub-Stage / Sub-Sub Stage taxonomy, replace or extend `STAGES_HIERARCHY` in `src/data/stagesData.ts` (and optionally add JSON/CSV import in `MorphingStageSelector.tsx`).
- **Cloud Sync Backend**: Currently `ReportsModal` simulates cloud sync and all data is stored locally in IndexedDB. If multi-device sync, user accounts, or shared audit dashboards are requested, introduce Firebase Firestore/Auth or a backend API while keeping IndexedDB as the offline cache.
- **Stage Hierarchy in PDF Dossier**: Verify/extend `src/utils/pdfGenerator.ts` if the user wants the full 4-level `stageHierarchy.fullPath` printed in a dedicated column of the exported PDF table in addition to the burned-in image watermark.
