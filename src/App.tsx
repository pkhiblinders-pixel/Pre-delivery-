/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Discipline,
  SnagSeverity,
  TPQAStage,
  PropertyType,
  BhaajeCapturedRecord,
  AuditReport,
  StorageStats,
} from './types';
import {
  FLOOR_LIST,
  ALL_SPACES,
  ALL_TRADES,
  INITIAL_BHAAJE_RECORDS,
  INITIAL_AUDIT_REPORTS,
  CAMERA_SITE_FEEDS,
  getSubActivitiesForTrade,
} from './data/initialData';
import {
  getAllPhotosFromDB,
  savePhotoToDB,
  updatePhotoNotesInDB,
  deletePhotoFromDB,
  saveConfigToDB,
  getConfigFromDB,
  exportEntireDatabaseJSON,
  importDatabaseJSON,
  clearEntireDatabase,
  getStorageStats,
  saveLastGeoToDB,
  getLastGeoFromDB,
} from './db/indexedDB';
import {
  LiveGeoTelemetry,
  LiveAddress,
  reverseGeocode,
  degreesToCardinal,
  fetchIpLocation,
} from './utils/geoService';
import { processCanvasWatermark } from './utils/watermarkEngine';
import { exportToCSV, exportToJSONFile, exportToZIP } from './utils/exportUtils';
import { CameraViewport, CameraViewportHandle } from './components/CameraViewport';
import { KineticTradeWheel } from './components/KineticTradeWheel';
import { KineticSubActivityWheel } from './components/KineticSubActivityWheel';
import { FloorDialModal } from './components/FloorDialModal';
import { SpaceDialModal } from './components/SpaceDialModal';
import { StageHierarchySelection } from './data/stagesData';
import { UnitEditModal } from './components/UnitEditModal';
import { ConfigModal } from './components/ConfigModal';
import { PhotoViewerModal } from './components/PhotoViewerModal';
import { DualCompareModal } from './components/DualCompareModal';
import { ReportsModal } from './components/ReportsModal';
import { ReportGenerator } from './components/ReportGenerator';
import { GalleryModal } from './components/GalleryModal';
import { MapModal } from './components/MapModal';
import { GpsStatusModal } from './components/GpsStatusModal';
import { InstallAppModal } from './components/InstallAppModal';
import { foregroundGeoService } from './utils/foregroundGeoService';

export default function App() {
  // Navigation tab state
  const [activeTab, setActiveTab] = useState<'camera' | 'reports' | 'gallery' | 'map'>('camera');

  // Mobile GPS Diagnostics & Settings Modal
  const [showGpsModal, setShowGpsModal] = useState<boolean>(false);

  // App Install & APK Download Modal
  const [showInstallModal, setShowInstallModal] = useState<boolean>(false);

  // Foreground-Locked Hardware GPS watch state (persists across backgrounding & dimming)
  const [foregroundLockEnabled, setForegroundLockEnabled] = useState<boolean>(true);

  // Real Hardware GPS Telemetry & Geocoded Address State (Non-null baseline so mobile UI is never stuck)
  const [liveGeo, setLiveGeo] = useState<LiveGeoTelemetry>({
    latitude: 17.4504,
    longitude: 78.3808,
    altitude: 142.0,
    accuracy: 3.5,
    heading: 78,
    cardinal: 'ENE',
    speed: 0,
    timestamp: Date.now(),
    source: 'cellular',
  });
  const [liveAddress, setLiveAddress] = useState<LiveAddress>({
    formattedAddress: 'HITEC City Main Rd, Madhapur, Hyderabad, Telangana 500081',
    city: 'Hyderabad',
    state: 'Telangana',
  });
  const [gpsStatus, setGpsStatus] = useState<'locating' | 'locked' | 'denied' | 'unavailable'>('locked');

  // Telemetry & Stamping State
  const [currentFloorIndex, setCurrentFloorIndex] = useState<number>(0); // Ground Floor
  const [currentSpaceIndex, setCurrentSpaceIndex] = useState<number>(0); // Staircase
  const [currentTradeIndex, setCurrentTradeIndex] = useState<number>(0); // Visual Survey & Documentation
  const [currentSubActivity, setCurrentSubActivity] = useState<string>('Snag Identification');
  const [stageHierarchy, setStageHierarchy] = useState<StageHierarchySelection | null>(null);
  const [currentUnit, setCurrentUnit] = useState<string>('103');
  const [propertyType, setPropertyType] = useState<PropertyType>('Villa');
  const [discipline, setDiscipline] = useState<Discipline>('PDI');
  const [snagSeverity, setSnagSeverity] = useState<SnagSeverity>('Major');
  const [tpqaStage, setTpqaStage] = useState<TPQAStage>('Pre');
  const [zoom, setZoom] = useState<number>(1.0);
  const [mode, setMode] = useState<'PHOTO' | 'VIDEO'>('PHOTO');
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordingSeconds, setRecordingSeconds] = useState<number>(0);
  const [feedIndex, setFeedIndex] = useState<number>(0);
  const [flashMode, setFlashMode] = useState<'off' | 'on' | 'auto'>('off');
  const [gridEnabled, setGridEnabled] = useState<boolean>(true);

  // Settings & Preferences matching the exact UI image
  const [projectName, setProjectName] = useState<string>("Siva Sai Infra Myra villa's");
  const [jobId, setJobId] = useState<string>('AK-30092026-115215');
  const [companyName] = useState<string>('BHAAJE PVT LTD');
  const [defaultNotes, setDefaultNotes] = useState<string>('Grouting not done properly between granite joints');
  const [inspectorName, setInspectorName] = useState<string>('M.srikanth');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [gpsFormat, setGpsFormat] = useState<string>('DD');

  // Modals & Drawers
  const [openDrawer, setOpenDrawer] = useState<
    'floor' | 'space' | 'trade' | 'subActivity' | 'unit' | 'config' | 'dossier' | 'stage' | null
  >(null);
  const [activeViewerPhoto, setActiveViewerPhoto] = useState<BhaajeCapturedRecord | null>(null);
  const [comparePair, setComparePair] = useState<[BhaajeCapturedRecord, BhaajeCapturedRecord] | null>(null);
  const [reportPhotosSubset, setReportPhotosSubset] = useState<BhaajeCapturedRecord[] | null>(null);

  // IndexedDB Collections & Storage Stats
  const [photos, setPhotos] = useState<BhaajeCapturedRecord[]>([]);
  const [reports, setReports] = useState<AuditReport[]>(INITIAL_AUDIT_REPORTS);
  const [storageStats, setStorageStats] = useState<StorageStats>({
    photoCount: 0,
    usageBytes: 0,
    quotaBytes: 0,
  });

  // UI Effects & Toasts
  const [flash, setFlash] = useState<boolean>(false);
  const [toast, setToast] = useState<{ message: string; icon: string; visible: boolean }>({
    message: '',
    icon: 'verified',
    visible: false,
  });

  const toastTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const cameraViewportRef = useRef<CameraViewportHandle>(null);

  const showToast = (message: string, icon = 'verified') => {
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    setToast({ message, icon, visible: true });
    toastTimeoutRef.current = setTimeout(() => {
      setToast((prev) => ({ ...prev, visible: false }));
    }, 2000);
  };

  const regenJobId = () => {
    const now = new Date();
    const dateStr = `${String(now.getDate()).padStart(2, '0')}${String(now.getMonth() + 1).padStart(2, '0')}${now.getFullYear()}`;
    const timeStr = `${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}${String(now.getSeconds()).padStart(2, '0')}`;
    const newGenId = `AK-${dateStr}-${timeStr}`;
    setJobId(newGenId);
    showToast(`New Job ID: ${newGenId}`, 'refresh');
  };

  // Refresh Storage Stats
  const refreshStorageStats = useCallback(async () => {
    try {
      const stats = await getStorageStats();
      setStorageStats(stats);
    } catch {
      // ignore
    }
  }, []);

  // -------------------------------------------------------------
  // Hydration on Startup: Load IndexedDB ('bhaaje_field_survey_db')
  // -------------------------------------------------------------
  useEffect(() => {
    async function hydrateFromIndexedDB() {
      try {
        const storedPhotos = await getAllPhotosFromDB();
        if (storedPhotos.length > 0) {
          setPhotos(storedPhotos);
        } else {
          // Seed initial default records into IndexedDB on fresh install
          for (const rec of INITIAL_BHAAJE_RECORDS) {
            await savePhotoToDB(rec);
          }
          setPhotos(INITIAL_BHAAJE_RECORDS);
        }

        // Hydrate config if available
        const savedProj = await getConfigFromDB<string>('projectName');
        if (savedProj) setProjectName(savedProj);

        const savedInsp = await getConfigFromDB<string>('inspectorName');
        if (savedInsp) setInspectorName(savedInsp);

        const savedProp = await getConfigFromDB<PropertyType>('propertyType');
        if (savedProp) setPropertyType(savedProp);

        const savedNotes = await getConfigFromDB<string>('defaultNotes');
        if (savedNotes) setDefaultNotes(savedNotes);

        await refreshStorageStats();
      } catch (err) {
        console.error('Failed to hydrate IndexedDB:', err);
      }
    }

    hydrateFromIndexedDB();
  }, [refreshStorageStats]);

  // -------------------------------------------------------------
  // Foreground-Locked Hardware GPS Telemetry & Geocoding Engine
  // Keeps hardware GPS watch active when phone is backgrounded or screen dimmed
  // -------------------------------------------------------------
  const requestLocation = useCallback(() => {
    // Parallel Tier 1: Fast IP/Network Location (<400ms) for immediate baseline
    fetchIpLocation()
      .then((ipResult) => {
        if (ipResult) {
          setLiveGeo((prev) => {
            if (!prev || prev.source === 'cache' || prev.source === 'network') {
              setLiveAddress(ipResult.address);
              return ipResult.telemetry;
            }
            return prev;
          });
          setGpsStatus('locked');
        }
      })
      .catch(() => {});

    // Start persistent Foreground-Locked Hardware Geolocation Service
    foregroundGeoService.start({
      enableHighAccuracy: true,
      enableWakeLock: foregroundLockEnabled,
      enableKeepAliveAudio: true,
      onPositionUpdate: (telemetry, address) => {
        setLiveGeo(telemetry);
        setGpsStatus('locked');
        saveLastGeoToDB({
          latitude: telemetry.latitude,
          longitude: telemetry.longitude,
          altitude: telemetry.altitude,
          accuracy: telemetry.accuracy,
          timestamp: telemetry.timestamp,
        }).catch(() => {});

        if (address) {
          setLiveAddress(address);
        }
      },
      onStatusChange: (status) => {
        setGpsStatus(status);
      },
    });

    return () => {
      foregroundGeoService.stop();
    };
  }, [foregroundLockEnabled]);

  // Force Refresh Hardware Satellite GPS from direct user tap
  const handleForceRefreshGps = useCallback(async () => {
    setGpsStatus('locating');
    showToast('Searching for GPS Satellites...', 'satellite_alt');

    const success = await foregroundGeoService.forceImmediateFix();
    if (success) {
      showToast('Hardware GPS Fix Locked', 'my_location');
    } else {
      showToast('Cellular/Network Position Active', 'cell_tower');
    }
  }, [showToast]);

  // Toggle Foreground GPS Lock (Screen Wake Lock & Keep-Alive Audio)
  const handleToggleForegroundLock = useCallback(() => {
    setForegroundLockEnabled((prev) => {
      const next = !prev;
      if (next) {
        foregroundGeoService.requestWakeLock();
        showToast('Foreground GPS Lock: ACTIVE', 'screen_lock_rotation');
      } else {
        foregroundGeoService.releaseWakeLock();
        showToast('Foreground GPS Lock: OFF', 'screen_lock_portrait');
      }
      return next;
    });
  }, [showToast]);

  // Quick Network Fix
  const handleQuickNetworkFix = useCallback(async () => {
    showToast('Resolving Network Coordinates...', 'cell_tower');
    const res = await fetchIpLocation();
    if (res) {
      setLiveGeo(res.telemetry);
      setLiveAddress(res.address);
      setGpsStatus('locked');
      showToast('Network Location Synced', 'check');
    } else {
      showToast('Network geo service unavailable', 'error');
    }
  }, [showToast]);

  // Manual Coordinates Set (Underground/Basement calibration)
  const handleManualCoordinatesSet = useCallback(async (lat: number, lng: number) => {
    const telemetry: LiveGeoTelemetry = {
      latitude: lat,
      longitude: lng,
      altitude: 120.0,
      accuracy: 1.0,
      heading: 78,
      cardinal: 'ENE',
      speed: 0,
      timestamp: Date.now(),
      source: 'network',
    };
    setLiveGeo(telemetry);
    setGpsStatus('locked');
    showToast(`Coordinates set: ${lat.toFixed(4)}°N, ${lng.toFixed(4)}°E`, 'pin_drop');
    try {
      const addr = await reverseGeocode(lat, lng);
      setLiveAddress(addr);
    } catch {
      // ignore
    }
  }, [showToast]);

  // Hydrate last known geo cache & start continuous GPS tracking on mount
  useEffect(() => {
    async function loadLastGeoCache() {
      try {
        const cached = await getLastGeoFromDB();
        if (cached) {
          setLiveGeo({
            latitude: cached.latitude,
            longitude: cached.longitude,
            altitude: cached.altitude,
            accuracy: cached.accuracy,
            heading: 78,
            cardinal: 'ENE',
            speed: 0,
            timestamp: cached.timestamp,
            source: 'cache',
          });
          const addr = await reverseGeocode(cached.latitude, cached.longitude);
          setLiveAddress(addr);
          setGpsStatus('locked');
        } else {
          // Default baseline coordinates so UI is never blank
          setLiveGeo({
            latitude: 17.4504,
            longitude: 78.3808,
            altitude: 142.0,
            accuracy: 3.5,
            heading: 78,
            cardinal: 'ENE',
            speed: 0,
            timestamp: Date.now(),
            source: 'cache',
          });
          setLiveAddress({
            formattedAddress: 'HITEC City Main Rd, Madhapur, Hyderabad, Telangana 500081',
            city: 'Hyderabad',
            state: 'Telangana',
          });
          setGpsStatus('locked');
        }
      } catch {
        // ignore
      }
    }
    loadLastGeoCache();
    const cleanup = requestLocation();
    return () => {
      if (cleanup) cleanup();
    };
  }, [requestLocation]);

  // Video recording timer
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isRecording) {
      interval = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      setRecordingSeconds(0);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isRecording]);

  // Audio synthesize click
  const playCaptureFeedback = (isStop = false) => {
    if (!soundEnabled) return;
    try {
      const audioCtx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = isStop ? 'square' : 'sine';
      osc.frequency.setValueAtTime(isStop ? 440 : 880, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(isStop ? 220 : 440, audioCtx.currentTime + 0.1);
      gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.11);
    } catch {
      // Audio context restriction before user gesture
    }
  };

  // Discipline quick switch
  const quickCycleDiscipline = () => {
    const list: Discipline[] = ['PDI', 'TPQA', 'PMC'];
    const nextIdx = (list.indexOf(discipline) + 1) % list.length;
    const nextDisc = list[nextIdx];
    setDiscipline(nextDisc);
    showToast(`Discipline: ${nextDisc} Inspection`, 'sync_alt');
  };

  // -------------------------------------------------------------
  // Immediate Write on Capture: Shutter -> Canvas Engine -> IndexedDB
  // -------------------------------------------------------------
  const triggerShutter = async () => {
    const now = new Date();
    const dateStr = `${String(now.getDate()).padStart(2, '0')}${String(now.getMonth() + 1).padStart(2, '0')}${now.getFullYear()}`;
    const timeStr = `${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}${String(now.getSeconds()).padStart(2, '0')}`;
    const activeShotJobId = jobId || `AK-${dateStr}-${timeStr}`;

    const floorVal = FLOOR_LIST[currentFloorIndex] || 'Ground Floor';
    const spaceVal = ALL_SPACES[currentSpaceIndex] || 'Staircase';
    const tradeVal = ALL_TRADES[currentTradeIndex] || 'Visual Survey & Documentation';

    const geoData = {
      latitude: liveGeo?.latitude ?? 17.45237,
      longitude: liveGeo?.longitude ?? 78.41474,
      altitude: liveGeo?.altitude ?? 121.0,
      accuracy: liveGeo?.accuracy ?? 3.5,
      heading: liveGeo?.heading ?? 78,
      cardinal: liveGeo?.cardinal ?? 'ENE',
      speed: liveGeo?.speed ?? 0,
    };

    const addressData = {
      formattedAddress:
        liveAddress?.formattedAddress ||
        (liveGeo
          ? `${liveGeo.latitude.toFixed(5)}°N, ${liveGeo.longitude.toFixed(5)}°E`
          : 'Ramarao Nagar, Borabanda, Hyderabad'),
      city: liveAddress?.city || 'Hyderabad',
      state: liveAddress?.state || 'Telangana',
    };

    if (mode === 'VIDEO') {
      if (isRecording) {
        // Stop Video Recording & Save to IndexedDB
        setIsRecording(false);
        playCaptureFeedback(true);

        const duration = recordingSeconds;
        const randSuffix = Math.random().toString(36).substring(2, 7);
        const newId = `video_${Math.floor(now.getTime() / 1000)}_${randSuffix}`;
        const snapshotRaw = cameraViewportRef.current?.captureSnapshot() || CAMERA_SITE_FEEDS[0].url;

        try {
          const watermarkResult = await processCanvasWatermark({
            rawImageSrc: snapshotRaw,
            projectName,
            jobId: activeShotJobId,
            jobTitle: discipline,
            pdiSeverity: discipline === 'PDI' ? snagSeverity : undefined,
            tpqaStage: discipline === 'TPQA' ? tpqaStage : undefined,
            propertyType,
            unitNo: `${propertyType} #${currentUnit.replace(/^(Villa|Flat)\s*#?/i, '')}`,
            floor: floorVal,
            space: spaceVal,
            activityType: `${tradeVal} (Video ${duration}s)`,
            subActivity: currentSubActivity,
            stageHierarchy: stageHierarchy ? { ...stageHierarchy } : undefined,
            notes: defaultNotes || `Video survey evidence (${duration}s duration) recorded.`,
            inspector: inspectorName,
            geo: geoData,
            address: addressData,
          });

          const newRecord: BhaajeCapturedRecord = {
            id: newId,
            timestamp: now.toISOString(),
            mediaType: 'video',
            originalUrl: watermarkResult.originalUrl,
            stampedUrl: watermarkResult.stampedUrl,
            thumbnailUrl: watermarkResult.thumbnailUrl,
            geo: geoData,
            address: addressData,
            projectName,
            jobId: activeShotJobId,
            jobTitle: discipline,
            pdiSeverity: discipline === 'PDI' ? snagSeverity : undefined,
            tpqaStage: discipline === 'TPQA' ? tpqaStage : undefined,
            propertyType,
            unitNo: `${propertyType} #${currentUnit.replace(/^(Villa|Flat)\s*#?/i, '')}`,
            floor: floorVal,
            space: spaceVal,
            activityType: `${tradeVal} (Video ${duration}s)`,
            subActivity: currentSubActivity,
            stageHierarchy: stageHierarchy ? { ...stageHierarchy } : undefined,
            notes: defaultNotes || `Video evidence recorded (${duration}s duration).`,
            inspector: inspectorName,
          };

          await savePhotoToDB(newRecord);
          setPhotos((prev) => [newRecord, ...prev]);

          const newReport: AuditReport = {
            id: `rep-${Date.now()}`,
            code: activeShotJobId,
            discipline,
            title: `Video: ${spaceVal} (${duration}s)`,
            description: `Video recording saved to IndexedDB for ${propertyType} #${currentUnit} (${floorVal}).`,
            status: 'VERIFIED',
            floor: floorVal,
            unit: `${propertyType} #${currentUnit}`,
            space: spaceVal,
            trade: tradeVal,
            subActivity: currentSubActivity,
            stageHierarchy: stageHierarchy ? { ...stageHierarchy } : undefined,
            gpsStamped: true,
            timestamp: 'Just now',
            author: inspectorName,
          };
          setReports((prev) => [newReport, ...prev]);

          await refreshStorageStats();
          showToast(`Video Saved & Stamped (${duration}s)`, 'videocam');
        } catch (err) {
          console.error(err);
          showToast('Failed to save video evidence', 'error');
        }
      } else {
        // Start Video Recording
        setIsRecording(true);
        playCaptureFeedback(false);
        showToast('Recording Video Evidence...', 'fiber_manual_record');
      }
      return;
    }

    // Photo capture effect
    setFlash(true);
    setTimeout(() => setFlash(false), 120);
    playCaptureFeedback(false);

    const snapshotRaw =
      cameraViewportRef.current?.captureSnapshot() || CAMERA_SITE_FEEDS[0].url;

    const randSuffix = Math.random().toString(36).substring(2, 7);
    const newId = `photo_${Math.floor(now.getTime() / 1000)}_${randSuffix}`;

    try {
      // 1. Run through Canvas Watermarking Engine
      const watermarkResult = await processCanvasWatermark({
        rawImageSrc: snapshotRaw,
        projectName,
        jobId: activeShotJobId,
        jobTitle: discipline,
        pdiSeverity: discipline === 'PDI' ? snagSeverity : undefined,
        tpqaStage: discipline === 'TPQA' ? tpqaStage : undefined,
        propertyType,
        unitNo: `${propertyType} #${currentUnit.replace(/^(Villa|Flat)\s*#?/i, '')}`,
        floor: floorVal,
        space: spaceVal,
        activityType: tradeVal,
        subActivity: currentSubActivity,
        stageHierarchy: stageHierarchy ? { ...stageHierarchy } : undefined,
        notes: defaultNotes || `${discipline} inspection logged at ${spaceVal}.`,
        inspector: inspectorName,
        geo: geoData,
        address: addressData,
      });

      // 2. Form exact BhaajeCapturedRecord schema
      const newRecord: BhaajeCapturedRecord = {
        id: newId,
        timestamp: now.toISOString(),
        mediaType: 'photo',
        originalUrl: watermarkResult.originalUrl,
        stampedUrl: watermarkResult.stampedUrl,
        thumbnailUrl: watermarkResult.thumbnailUrl,
        geo: geoData,
        address: addressData,
        projectName,
        jobId: activeShotJobId,
        jobTitle: discipline,
        pdiSeverity: discipline === 'PDI' ? snagSeverity : undefined,
        tpqaStage: discipline === 'TPQA' ? tpqaStage : undefined,
        propertyType,
        unitNo: `${propertyType} #${currentUnit.replace(/^(Villa|Flat)\s*#?/i, '')}`,
        floor: floorVal,
        space: spaceVal,
        activityType: tradeVal,
        subActivity: currentSubActivity,
        stageHierarchy: stageHierarchy ? { ...stageHierarchy } : undefined,
        notes: defaultNotes || `${discipline} survey recorded for ${propertyType} #${currentUnit}.`,
        inspector: inspectorName,
      };

      // 3. Immediate write to IndexedDB
      await savePhotoToDB(newRecord);

      // 4. Update React RAM state
      setPhotos((prev) => [newRecord, ...prev]);

      // 5. Update Reports state
      const newReport: AuditReport = {
        id: `rep-${Date.now()}`,
        code: activeShotJobId,
        discipline,
        title: `${spaceVal} — ${tradeVal}${currentSubActivity ? ` (${currentSubActivity})` : ''}`,
        description: `Verified inspection logged for ${propertyType} #${currentUnit} (${floorVal}). IndexedDB write completed.`,
        status: snagSeverity === 'Major' && discipline === 'PDI' ? 'ACTION REQ' : 'VERIFIED',
        floor: floorVal,
        unit: `${propertyType} #${currentUnit}`,
        space: spaceVal,
        trade: tradeVal,
        subActivity: currentSubActivity,
        stageHierarchy: stageHierarchy ? { ...stageHierarchy } : undefined,
        gpsStamped: true,
        timestamp: 'Just now',
        author: inspectorName,
      };
      setReports((prev) => [newReport, ...prev]);

      await refreshStorageStats();
      showToast(`Saved to IndexedDB (${activeShotJobId})`, 'database');
    } catch (err) {
      console.error('Watermark & DB write error:', err);
      showToast('Capture error during IndexedDB write', 'error');
    }
  };

  // Flip feed or hardware lens (Rear / Front)
  const handleFlipLens = () => {
    cameraViewportRef.current?.flipCameraFacing();
    setFeedIndex((prev) => (prev + 1) % CAMERA_SITE_FEEDS.length);
    showToast('Lens Switched', 'flip_camera_ios');
  };

  // Toggle flash
  const handleToggleFlash = () => {
    const modes: ('off' | 'on' | 'auto')[] = ['off', 'on', 'auto'];
    const next = modes[(modes.indexOf(flashMode) + 1) % modes.length];
    setFlashMode(next);
    showToast(`Flash: ${next.toUpperCase()}`, next === 'on' ? 'flash_on' : next === 'auto' ? 'flash_auto' : 'flash_off');
  };

  // Close all overlays
  const closeAllOverlays = () => {
    setActiveTab('camera');
    setOpenDrawer(null);
    setActiveViewerPhoto(null);
    setComparePair(null);
  };

  // Batch delete handler
  const handleBatchDelete = async (ids: string[]) => {
    for (const id of ids) {
      await deletePhotoFromDB(id);
    }
    setPhotos((prev) => prev.filter((p) => !ids.includes(p.id)));
    await refreshStorageStats();
  };

  // Import EXIF photo handler
  const handleImportExifPhoto = async (record: BhaajeCapturedRecord) => {
    await savePhotoToDB(record);
    setPhotos((prev) => [record, ...prev]);
    await refreshStorageStats();
  };

  // Backup & Export Handlers
  const handleExportJSON = async () => {
    try {
      const jsonStr = await exportEntireDatabaseJSON();
      exportToJSONFile(jsonStr, `bhaaje_field_survey_backup_${Date.now()}.json`);
      showToast('Exported JSON Backup File', 'file_download');
    } catch {
      showToast('Failed to export JSON backup', 'error');
    }
  };

  const handleImportJSON = async (file: File) => {
    try {
      const text = await file.text();
      const count = await importDatabaseJSON(text);
      const reloaded = await getAllPhotosFromDB();
      setPhotos(reloaded);
      await refreshStorageStats();
      showToast(`Restored ${count} photos from backup`, 'check_circle');
    } catch (err) {
      console.error(err);
      showToast('Failed to parse backup JSON', 'error');
    }
  };

  const handleExportCSV = () => {
    try {
      exportToCSV(photos);
      showToast('Exported Metadata CSV Spreadsheet', 'table_view');
    } catch {
      showToast('Failed to export CSV', 'error');
    }
  };

  const handleExportZIP = async () => {
    try {
      showToast('Building ZIP Archive Bundle...', 'folder_zip');
      await exportToZIP(photos, (msg) => showToast(msg, 'folder_zip'));
      showToast('ZIP Bundle Download Complete', 'check_circle');
    } catch (err) {
      console.error(err);
      showToast('Failed to build ZIP bundle', 'error');
    }
  };

  const handleClearDB = async () => {
    if (confirm('Are you sure you want to PURGE the entire IndexedDB database? This will delete all stored photos.')) {
      await clearEntireDatabase();
      setPhotos([]);
      setReports([]);
      await refreshStorageStats();
      showToast('Database reset successfully', 'delete_sweep');
    }
  };

  const recentThumbnail =
    photos[0]?.thumbnailUrl || photos[0]?.stampedUrl || CAMERA_SITE_FEEDS[0].url;

  return (
    <div className="relative w-full h-[100dvh] max-w-[428px] mx-auto flex flex-col justify-between overflow-hidden bg-black shadow-2xl">
      {/* 1. FULL-BLEED CAMERA VIEWPORT LAYER */}
      <CameraViewport
        ref={cameraViewportRef}
        zoom={zoom}
        mode={mode}
        isRecording={isRecording}
        recordingSeconds={recordingSeconds}
        feedIndex={feedIndex}
        flashMode={flashMode}
        gridEnabled={gridEnabled}
        currentTrade={ALL_TRADES[currentTradeIndex]}
        currentSubActivity={currentSubActivity}
        currentStageSelection={stageHierarchy}
        isStageSelectorOpen={openDrawer === 'stage'}
        onOpenStageSelector={() => {
          closeAllOverlays();
          setOpenDrawer('stage');
        }}
        onCloseStageSelector={() => {
          setOpenDrawer(null);
        }}
        onSelectStageHierarchy={(sel) => {
          setStageHierarchy(sel.fullPath ? sel : null);
          if (sel.fullPath) {
            showToast(`Stage: ${sel.subSubStage || sel.stage}`, 'account_tree');
          } else {
            showToast('Stage Cleared', 'account_tree');
          }
        }}
        onFlipFeed={handleFlipLens}
        onToggleFlash={handleToggleFlash}
        onToggleGrid={() => {
          setGridEnabled((prev) => !prev);
          showToast(gridEnabled ? 'Grid Disabled' : 'Rule-of-Thirds Grid Enabled', 'grid_4x4');
        }}
        onOpenFloorDial={() => {
          closeAllOverlays();
          setOpenDrawer('floor');
        }}
        onOpenSpaceDial={() => {
          closeAllOverlays();
          setOpenDrawer('space');
        }}
        onOpenTradeWheel={() => {
          closeAllOverlays();
          setOpenDrawer('trade');
        }}
        onOpenSubActivity={() => {
          closeAllOverlays();
          setOpenDrawer('subActivity');
        }}
      />

      {/* Real-time HUD Toast Notification */}
      <div
        className={`absolute top-20 inset-x-4 z-50 pointer-events-none flex justify-center transition-all duration-300 ${
          toast.visible ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-3'
        }`}
      >
        <div className="px-4 py-2 rounded-full bg-black/95 hud-glass border border-amber/40 shadow-2xl flex items-center gap-2 max-w-sm text-center">
          <span className="material-symbols-outlined text-[17px] text-amber shrink-0">
            {toast.icon}
          </span>
          <span className="text-xs font-bold text-white tracking-wide">{toast.message}</span>
        </div>
      </div>

      {/* 2. TOP HUD / STATUS BAR */}
      <header className="relative z-20 w-full pt-safe pt-2 px-3 flex flex-col gap-2 pointer-events-auto bg-gradient-to-b from-black/95 via-black/75 to-transparent shrink-0">
        {/* Row 1: Brand AK + Action Icons */}
        <div className="w-full flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="font-headline text-[24px] font-bold tracking-tight text-[#ffdad4] drop-shadow-md">
              AK
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              className="w-8 h-8 rounded-full bg-emerald-500/20 hud-glass border border-emerald-500/50 flex items-center justify-center text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/30 active:scale-95 transition-all cursor-pointer shadow-md"
              onClick={() => setShowInstallModal(true)}
              title="Download APK / Install on Android & iOS"
              type="button"
            >
              <span className="material-symbols-outlined text-[18px]">install_mobile</span>
            </button>
            <button
              className="w-8 h-8 rounded-full bg-black/60 hud-glass flex items-center justify-center text-[#ffdad4] hover:text-white active:scale-95 transition-transform cursor-pointer"
              onClick={handleFlipLens}
              title="Flip Camera Lens"
              type="button"
            >
              <span className="material-symbols-outlined text-[18px]">cameraswitch</span>
            </button>
            <button
              className="w-8 h-8 rounded-full bg-black/60 hud-glass flex items-center justify-center text-[#ffdad4] hover:text-white active:scale-95 transition-transform cursor-pointer"
              onClick={() => setOpenDrawer('config')}
              title="Inspection Metadata & Config"
              type="button"
            >
              <span className="material-symbols-outlined text-[19px]">tune</span>
            </button>
          </div>
        </div>

        {/* Row 2: Sub-toggles (Severity or TPQA Stage) & Mode Pill */}
        <div className="w-full flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1 p-0.5 rounded-full hud-glass shadow-lg">
            {discipline === 'TPQA' ? (
              <>
                <button
                  className={`flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-black tracking-wider uppercase transition-all cursor-pointer ${
                    tpqaStage === 'Pre'
                      ? 'bg-amber text-black shadow-sm'
                      : 'text-white/70 font-medium'
                  }`}
                  onClick={() => {
                    setTpqaStage('Pre');
                    showToast('TPQA Stage: PRE-POUR', 'verified');
                  }}
                  type="button"
                >
                  PRE
                </button>
                <button
                  className={`flex items-center px-3 py-1 rounded-full text-[11px] uppercase transition-all cursor-pointer ${
                    tpqaStage === 'Post'
                      ? 'bg-amber text-black font-black shadow-sm'
                      : 'text-white/70 font-medium'
                  }`}
                  onClick={() => {
                    setTpqaStage('Post');
                    showToast('TPQA Stage: POST-POUR', 'verified');
                  }}
                  type="button"
                >
                  POST
                </button>
              </>
            ) : (
              <>
                <button
                  className={`flex items-center gap-1 px-3 py-1 rounded-full text-[11px] tracking-wider uppercase transition-all cursor-pointer ${
                    snagSeverity === 'Major'
                      ? 'bg-primary text-[#5c0000] font-black shadow-sm'
                      : 'text-white/70 font-medium'
                  }`}
                  onClick={() => {
                    setSnagSeverity('Major');
                    showToast('Severity: MAJOR', 'priority_high');
                  }}
                  type="button"
                >
                  <span className="material-symbols-outlined text-[13px]">priority_high</span> MAJOR
                </button>
                <button
                  className={`flex items-center px-3 py-1 rounded-full text-[11px] uppercase transition-all cursor-pointer ${
                    snagSeverity === 'Minor'
                      ? 'bg-white text-black font-black shadow-sm'
                      : 'text-white/70 font-medium'
                  }`}
                  onClick={() => {
                    setSnagSeverity('Minor');
                    showToast('Severity: MINOR', 'info');
                  }}
                  type="button"
                >
                  MINOR
                </button>
              </>
            )}
          </div>

          <button
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full hud-glass text-white shadow-lg active:scale-95 transition-transform cursor-pointer"
            onClick={quickCycleDiscipline}
            title="Tap to Toggle Discipline"
            type="button"
          >
            <span className="material-symbols-outlined text-[15px] text-primary">
              {discipline === 'TPQA'
                ? 'fact_check'
                : discipline === 'PMC'
                ? 'verified_user'
                : 'report_problem'}
            </span>
            <span className="text-[11px] font-bold tracking-tight text-white/95">
              {discipline} Inspection
            </span>
            <span className="material-symbols-outlined text-[13px] text-white/40">sync_alt</span>
          </button>
        </div>

        {/* Row 3: GPS & Unit Pill */}
        <div className="w-full flex items-center justify-between gap-2">
          <button
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/80 hud-glass shadow-md active:scale-95 transition-transform cursor-pointer border border-white/10 shrink-0 min-w-0"
            onClick={() => {
              setShowGpsModal(true);
            }}
            title="Tap for GPS Diagnostics, Hardware Refresh &amp; Calibration"
            type="button"
          >
            <span
              className={`material-symbols-outlined text-[13px] ${
                gpsStatus === 'locked'
                  ? 'text-emerald-400 animate-pulse'
                  : gpsStatus === 'denied'
                  ? 'text-red-400'
                  : 'text-amber animate-spin'
              }`}
            >
              {gpsStatus === 'locked' ? 'lock' : gpsStatus === 'denied' ? 'location_off' : 'location_searching'}
            </span>
            <span className="text-[9px] tracking-widest uppercase font-extrabold text-[#ffdad4] truncate max-w-[190px]">
              {gpsStatus === 'locked'
                ? 'GPS ACTIVE'
                : gpsStatus === 'denied'
                ? 'ALLOW LOCATION ACCESS'
                : 'ACQUIRING PHONE GPS...'}
            </span>
            {foregroundLockEnabled && gpsStatus === 'locked' && (
              <span className="px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-400 font-mono text-[8px] font-bold border border-emerald-500/40 shrink-0">
                FG-LOCK
              </span>
            )}
          </button>
          <button
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/85 hud-glass border border-amber/70 shadow-lg hover:border-amber active:scale-95 transition-all cursor-pointer shrink-0"
            onClick={() => setOpenDrawer('unit')}
            title="Tap to Edit Unit"
            type="button"
          >
            <span className="material-symbols-outlined text-[14px] text-amber">edit_note</span>
            <span className="text-[11px] font-black text-amber tracking-wide">
              {propertyType} #{currentUnit.replace(/^(Villa|Flat)\s*#?/i, '')}
            </span>
            <span className="material-symbols-outlined text-[13px] text-amber/70">expand_more</span>
          </button>
        </div>

        {/* Row 4: Active Multi-Stage Hierarchy Pill */}
        {stageHierarchy?.fullPath && (
          <div className="w-full flex items-center justify-between gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-950/80 border border-emerald-500/40 text-emerald-300 font-mono text-[9px] shadow-md backdrop-blur-md">
            <button
              type="button"
              onClick={() => {
                closeAllOverlays();
                setOpenDrawer('stage');
              }}
              className="flex items-center gap-1.5 min-w-0 text-left hover:text-white transition-colors cursor-pointer"
              title="Tap to change Stage Hierarchy"
            >
              <span className="material-symbols-outlined text-[13px] text-emerald-400 shrink-0">
                account_tree
              </span>
              <span className="font-bold truncate">
                {stageHierarchy.subSubStage || stageHierarchy.stage}
              </span>
              <span className="text-white/40 hidden sm:inline truncate">
                ({stageHierarchy.superStage})
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setStageHierarchy(null);
                showToast('Stage cleared', 'account_tree');
              }}
              className="text-white/50 hover:text-white px-1 py-0.5 rounded text-[10px] shrink-0 cursor-pointer"
              title="Clear Active Stage"
            >
              ✕
            </button>
          </div>
        )}
      </header>

      {/* 3. CENTRAL SPACER (Ensures Capture Deck is firmly docked at bottom) */}
      <div className="relative flex-1 w-full pointer-events-none" />

      {/* 4. BOTTOM CAPTURE DECK (FIRM BOTTOM DOCK) */}
      <div className="relative z-20 w-full pointer-events-auto flex flex-col items-center gap-2 px-4 pb-2 bg-gradient-to-t from-black/95 via-black/75 to-transparent shrink-0">
        {/* Zoom Controls (.5x, 1x, 2x, 3x) */}
        <div className="flex items-center gap-1.5 p-1 rounded-full hud-glass shadow-lg">
          {[0.5, 1.0, 2.0, 3.0].map((z) => (
            <button
              key={z}
              className={`w-9 h-9 rounded-full flex items-center justify-center text-[11px] transition-all cursor-pointer ${
                zoom === z
                  ? 'font-black bg-primary text-white shadow-sm scale-105'
                  : 'font-bold text-white/70 hover:text-white'
              }`}
              onClick={() => {
                setZoom(z);
                showToast(`Zoom: ${z}x`, 'zoom_in');
              }}
              type="button"
            >
              {z === 0.5 ? '.5x' : `${z}x`}
            </button>
          ))}
        </div>

        {/* Tactile Photo / Video Sliding Mode Switcher */}
        <div className="relative flex items-center justify-center gap-8 py-1">
          <button
            className={`relative text-[13px] tracking-widest uppercase cursor-pointer transition-all px-2 py-0.5 ${
              mode === 'PHOTO'
                ? 'font-black text-amber drop-shadow-[0_0_8px_rgba(245,158,11,0.6)] scale-105'
                : 'font-semibold text-white/60 hover:text-white'
            }`}
            onClick={() => {
              if (isRecording) setIsRecording(false);
              setMode('PHOTO');
              showToast('Mode: PHOTO (High-Res Watermark Stamped)', 'photo_camera');
            }}
            type="button"
          >
            PHOTO
            {mode === 'PHOTO' && (
              <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-4 h-[2px] bg-amber rounded-full shadow-[0_0_6px_#f59e0b]"></span>
            )}
          </button>

          <button
            className={`relative text-[13px] tracking-widest uppercase cursor-pointer transition-all px-2 py-0.5 ${
              mode === 'VIDEO'
                ? 'font-black text-primary drop-shadow-[0_0_8px_rgba(255,85,64,0.6)] scale-105'
                : 'font-semibold text-white/60 hover:text-white'
            }`}
            onClick={() => {
              setMode('VIDEO');
              showToast('Mode: VIDEO (Real-time IndexedDB Recording)', 'videocam');
            }}
            type="button"
          >
            VIDEO
            {mode === 'VIDEO' && (
              <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-4 h-[2px] bg-primary rounded-full shadow-[0_0_6px_#ff5540]"></span>
            )}
          </button>
        </div>

        {/* Shutter Row: Thumbnail + Shutter + Config Button */}
        <div className="w-full max-w-sm flex items-center justify-between px-2">
          {/* Evidence Thumbnail Button */}
          <button
            className="relative w-12 h-12 rounded-xl overflow-hidden bg-black/60 border border-white/20 shadow-xl active:scale-95 transition-transform cursor-pointer"
            onClick={() => setActiveTab('gallery')}
            title="Open IndexedDB Evidence Gallery"
            type="button"
          >
            <img alt="Recent evidence" className="w-full h-full object-cover" src={recentThumbnail} />
            <span className="absolute bottom-0 inset-x-0 bg-black/85 text-[9px] font-bold text-[#ffdad4] text-center leading-3 py-0.5 font-mono">
              +{photos.length}
            </span>
          </button>

          {/* Center Dynamic Shutter Button (Photo capture or Video Record/Stop) */}
          <button
            aria-label={
              mode === 'PHOTO'
                ? 'Capture Photo'
                : isRecording
                ? 'Stop Video Recording'
                : 'Start Video Recording'
            }
            className={`relative w-20 h-20 rounded-full border-[4px] flex items-center justify-center p-1 shadow-2xl active:scale-90 transition-all focus:outline-none cursor-pointer ${
              mode === 'VIDEO'
                ? isRecording
                  ? 'border-red-500 shadow-[0_0_20px_rgba(239,68,68,0.7)]'
                  : 'border-white hover:border-red-400'
                : 'border-white hover:scale-105'
            }`}
            onClick={triggerShutter}
            type="button"
          >
            <div
              className={`transition-all ${
                mode === 'VIDEO'
                  ? isRecording
                    ? 'w-7 h-7 rounded-md bg-red-600 animate-pulse shadow-[0_0_12px_#ef4444]'
                    : 'w-14 h-14 rounded-full bg-red-600 shadow-md'
                  : 'w-full h-full rounded-full bg-white shadow-inner'
              }`}
            />
          </button>

          {/* Storage Engine / Config Button */}
          <button
            aria-label="Open Configuration & Settings"
            className="flex flex-col items-center justify-center w-12 h-12 rounded-full hud-glass text-[#ffdad4] hover:text-white active:scale-95 transition-all shadow-xl cursor-pointer"
            onClick={() => setOpenDrawer('config')}
            type="button"
          >
            <span className="material-symbols-outlined text-[20px] text-primary">tune</span>
            <span className="text-[8px] font-black tracking-wider uppercase text-white/90">
              CONFIG
            </span>
          </button>
        </div>
      </div>

      {/* 5. FIXED 4-TAB NAVIGATION DOCK */}
      <nav className="relative w-full z-30 pb-safe bg-[#1a0c0a]/95 backdrop-blur-xl border-t border-white/10 shadow-[0_-2px_15px_rgba(0,0,0,0.7)] shrink-0">
        <div className="flex justify-around items-center h-16 px-1">
          <button
            className={`flex flex-col items-center justify-center min-w-[64px] min-h-[44px] active:scale-95 transition-all cursor-pointer ${
              activeTab === 'camera' ? 'text-amber' : 'text-[#ebbbb4]/60 hover:text-white'
            }`}
            onClick={() => closeAllOverlays()}
            type="button"
          >
            <span className="material-symbols-outlined text-[23px]">photo_camera</span>
            <span className="text-[10px] font-black tracking-tight">Camera</span>
          </button>

          <button
            className={`flex flex-col items-center justify-center min-w-[64px] min-h-[44px] active:scale-95 transition-all cursor-pointer ${
              activeTab === 'reports' ? 'text-primary font-bold' : 'text-[#ebbbb4]/60 hover:text-white'
            }`}
            onClick={() => {
              setOpenDrawer(null);
              setActiveTab('reports');
            }}
            type="button"
          >
            <span className="material-symbols-outlined text-[23px]">assignment</span>
            <span className="text-[10px] font-semibold tracking-tight">Reports</span>
          </button>

          <button
            className={`flex flex-col items-center justify-center min-w-[64px] min-h-[44px] active:scale-95 transition-all cursor-pointer ${
              activeTab === 'gallery' ? 'text-amber font-bold' : 'text-[#ebbbb4]/60 hover:text-white'
            }`}
            onClick={() => {
              setOpenDrawer(null);
              setActiveTab('gallery');
            }}
            type="button"
          >
            <span className="material-symbols-outlined text-[23px]">photo_library</span>
            <span className="text-[10px] font-semibold tracking-tight">Gallery</span>
          </button>

          <button
            className={`flex flex-col items-center justify-center min-w-[64px] min-h-[44px] active:scale-95 transition-all cursor-pointer ${
              activeTab === 'map' ? 'text-accent font-bold' : 'text-[#ebbbb4]/60 hover:text-white'
            }`}
            onClick={() => {
              setOpenDrawer(null);
              setActiveTab('map');
            }}
            type="button"
          >
            <span className="material-symbols-outlined text-[23px]">satellite_alt</span>
            <span className="text-[10px] font-semibold tracking-tight">Map</span>
          </button>
        </div>
      </nav>

      {/* Shutter Flash Screen Effect */}
      <div
        className={`absolute inset-0 bg-white pointer-events-none transition-opacity duration-100 z-50 ${
          flash ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Backdrop for Quick Drawers */}
      {openDrawer && openDrawer !== 'config' && openDrawer !== 'dossier' && openDrawer !== 'stage' && (
        <div
          className="fixed inset-0 z-40 bg-black/80 backdrop-blur-md transition-opacity duration-200"
          onClick={() => setOpenDrawer(null)}
        />
      )}

      {/* Floor Selector Drawer */}
      {openDrawer === 'floor' && (
        <FloorDialModal
          currentFloorIndex={currentFloorIndex}
          onSelectFloor={(idx) => {
            setCurrentFloorIndex(idx);
            showToast(`Floor: ${FLOOR_LIST[idx]}`, 'stairs');
          }}
          onClose={() => setOpenDrawer(null)}
        />
      )}

      {/* Space Selector Drawer */}
      {openDrawer === 'space' && (
        <SpaceDialModal
          currentSpaceIndex={currentSpaceIndex}
          onSelectSpace={(idx) => {
            setCurrentSpaceIndex(idx);
            showToast(`Space: ${ALL_SPACES[idx]}`, 'meeting_room');
          }}
          onClose={() => setOpenDrawer(null)}
        />
      )}

      {/* Trade Kinetic Wheel Drawer */}
      {openDrawer === 'trade' && (
        <KineticTradeWheel
          currentTradeIndex={currentTradeIndex}
          onSelectTrade={(idx) => {
            setCurrentTradeIndex(idx);
            const tradeName = ALL_TRADES[idx];
            const subs = getSubActivitiesForTrade(tradeName);
            if (!subs.includes(currentSubActivity)) {
              setCurrentSubActivity(subs[0] || 'Quality Inspection');
            }
            showToast(`Trade: ${tradeName}`, 'construction');
          }}
          onClose={() => setOpenDrawer(null)}
        />
      )}

      {/* Sub-Activity Kinetic Wheel Drawer */}
      {openDrawer === 'subActivity' && (
        <KineticSubActivityWheel
          activeTrade={ALL_TRADES[currentTradeIndex]}
          currentSubActivity={currentSubActivity}
          onSelectSubActivity={(sub) => {
            setCurrentSubActivity(sub);
            setOpenDrawer(null);
            showToast(`Sub-Activity: ${sub}`, 'playlist_add_check');
          }}
          onClose={() => setOpenDrawer(null)}
        />
      )}

      {/* Unit Edit Modal */}
      {openDrawer === 'unit' && (
        <UnitEditModal
          currentUnit={currentUnit}
          onSave={(u) => {
            setCurrentUnit(u);
            setOpenDrawer(null);
            showToast(`Unit Saved: ${u}`, 'check_circle');
          }}
          onClose={() => setOpenDrawer(null)}
        />
      )}

      {/* Watermark Studio / Config & Metadata Modal */}
      {openDrawer === 'config' && (
        <ConfigModal
          discipline={discipline}
          propertyType={propertyType}
          projectName={projectName}
          jobId={jobId}
          unitNo={currentUnit}
          floor={FLOOR_LIST[currentFloorIndex] || 'Ground Floor'}
          space={ALL_SPACES[currentSpaceIndex] || 'Staircase'}
          activityType={ALL_TRADES[currentTradeIndex] || 'Visual Survey & Documentation'}
          subActivity={currentSubActivity}
          inspectorName={inspectorName}
          companyName={companyName}
          defaultNotes={defaultNotes}
          soundEnabled={soundEnabled}
          gpsFormat={gpsFormat}
          storageStats={storageStats}
          onDisciplineChange={(d) => {
            setDiscipline(d);
            saveConfigToDB('discipline', d);
          }}
          onPropertyTypeChange={(pt) => {
            setPropertyType(pt);
            saveConfigToDB('propertyType', pt);
          }}
          onProjectNameChange={(name) => {
            setProjectName(name);
            saveConfigToDB('projectName', name);
          }}
          onJobIdChange={(id) => {
            setJobId(id);
            saveConfigToDB('jobId', id);
          }}
          onRegenJobId={regenJobId}
          onUnitNoChange={(u) => {
            setCurrentUnit(u);
            saveConfigToDB('unitNo', u);
          }}
          onFloorChange={(f) => {
            const idx = FLOOR_LIST.indexOf(f);
            if (idx !== -1) setCurrentFloorIndex(idx);
          }}
          onSpaceChange={(s) => {
            const idx = ALL_SPACES.indexOf(s);
            if (idx !== -1) setCurrentSpaceIndex(idx);
          }}
          onActivityTypeChange={(act) => {
            const idx = ALL_TRADES.indexOf(act);
            if (idx !== -1) {
              setCurrentTradeIndex(idx);
              const subs = getSubActivitiesForTrade(act);
              if (!subs.includes(currentSubActivity)) {
                setCurrentSubActivity(subs[0] || 'Quality Inspection');
              }
            }
          }}
          onSubActivityChange={(sub) => {
            setCurrentSubActivity(sub);
          }}
          onInspectorNameChange={(name) => {
            setInspectorName(name);
            saveConfigToDB('inspectorName', name);
          }}
          onDefaultNotesChange={(notes) => {
            setDefaultNotes(notes);
            saveConfigToDB('defaultNotes', notes);
          }}
          onSoundToggle={(val) => setSoundEnabled(val)}
          onGpsFormatChange={(fmt) => setGpsFormat(fmt)}
          onExportJSON={handleExportJSON}
          onImportJSON={handleImportJSON}
          onExportCSV={handleExportCSV}
          onExportZIP={handleExportZIP}
          onClearDB={handleClearDB}
          onOpenInstallModal={() => setShowInstallModal(true)}
          onClose={() => setOpenDrawer(null)}
        />
      )}

      {/* Reports Hub Screen Modal */}
      {activeTab === 'reports' && (
        <ReportsModal
          reports={reports}
          photos={photos}
          storageStats={storageStats}
          onClose={() => setActiveTab('camera')}
          onOpenReportDetails={(r) => {
            showToast(`Audit ${r.code} verified`, 'assignment');
          }}
          onDeleteReport={(id) => {
            setReports((prev) => prev.filter((r) => r.id !== id));
            showToast('Audit Report Deleted', 'delete');
          }}
          onGenerateDossier={() => {
            setReportPhotosSubset(null);
            setOpenDrawer('dossier');
          }}
          onShowToast={showToast}
        />
      )}

      {/* Evidence Gallery Hub Modal with Batch Operations, EXIF & Compare */}
      {activeTab === 'gallery' && (
        <GalleryModal
          photos={photos}
          onClose={() => setActiveTab('camera')}
          onOpenPhoto={(photo) => setActiveViewerPhoto(photo)}
          onOpenCompare={(photoA, photoB) => setComparePair([photoA, photoB])}
          onGenerateReportForSelection={(selectedSubset) => {
            setReportPhotosSubset(selectedSubset);
            setOpenDrawer('dossier');
          }}
          onBatchDelete={handleBatchDelete}
          onImportExifPhoto={handleImportExifPhoto}
          onExportCSV={handleExportCSV}
          onExportZIP={handleExportZIP}
          onShowToast={showToast}
        />
      )}

      {/* Dual Compare Modal (Side-by-Side & Split Slider) */}
      {comparePair && (
        <DualCompareModal
          photoA={comparePair[0]}
          photoB={comparePair[1]}
          onClose={() => setComparePair(null)}
        />
      )}

      {/* GIS Map Modal with Live Surveyor Positioning & Spatial Pins */}
      {activeTab === 'map' && (
        <MapModal
          photos={photos}
          liveGeo={liveGeo}
          liveAddress={liveAddress}
          onRefreshGeo={requestLocation}
          onClose={() => setActiveTab('camera')}
          onOpenPhotoDetails={(p) => setActiveViewerPhoto(p)}
          onShowToast={showToast}
        />
      )}

      {/* Fullscreen Photo Viewer Modal */}
      {activeViewerPhoto && (
        <PhotoViewerModal
          photo={activeViewerPhoto}
          onClose={() => setActiveViewerPhoto(null)}
          onDelete={async (id) => {
            await deletePhotoFromDB(id);
            setPhotos((prev) => prev.filter((p) => p.id !== id));
            await refreshStorageStats();
            showToast('Deleted from IndexedDB', 'delete');
          }}
          onSaveNotes={async (id, notes) => {
            await updatePhotoNotesInDB(id, notes);
            setPhotos((prev) =>
              prev.map((p) => (p.id === id ? { ...p, notes } : p))
            );
            showToast('Observation saved to DB', 'check');
          }}
        />
      )}

      {/* Executive Corporate Engineering Dossier Generator Modal */}
      {openDrawer === 'dossier' && (
        <ReportGenerator
          photos={reportPhotosSubset || photos}
          projectName={projectName}
          inspectorName={inspectorName}
          onSavePhotoNote={async (id, notes) => {
            await updatePhotoNotesInDB(id, notes);
            setPhotos((prev) =>
              prev.map((p) => (p.id === id ? { ...p, notes } : p))
            );
          }}
          onClose={() => {
            setOpenDrawer(null);
            setReportPhotosSubset(null);
          }}
          onShowToast={showToast}
        />
      )}

      {/* Mobile GPS Diagnostics, Hardware Refresh & Coordinate Calibration */}
      <GpsStatusModal
        isOpen={showGpsModal}
        onClose={() => setShowGpsModal(false)}
        liveGeo={liveGeo}
        liveAddress={liveAddress}
        gpsStatus={gpsStatus}
        foregroundLockActive={foregroundLockEnabled}
        onToggleForegroundLock={handleToggleForegroundLock}
        onForceRefreshGps={handleForceRefreshGps}
        onQuickNetworkFix={handleQuickNetworkFix}
        onManualCoordinatesSet={handleManualCoordinatesSet}
      />

      {/* App Install & APK Download Modal */}
      {showInstallModal && (
        <InstallAppModal
          onClose={() => setShowInstallModal(false)}
          onShowToast={showToast}
        />
      )}
    </div>
  );
}
