export type Discipline = 'PDI' | 'TPQA' | 'PMC';
export type SnagSeverity = 'Major' | 'Minor';
export type TPQAStage = 'Pre' | 'Post';
export type PropertyType = 'Villa' | 'Flat' | 'Commercial';
export type MapLayer = 'satellite' | 'cad' | 'snags';

export interface BhaajeCapturedRecord {
  id: string; // e.g. "photo_1728219400_x9a2b"
  timestamp: string; // ISO string e.g. "2026-10-06T11:45:00.000Z"
  mediaType: 'photo' | 'video';

  // Imagery
  originalUrl: string; // Clean pristine photo
  stampedUrl: string; // Burned-in watermark photo
  thumbnailUrl: string; // 240x240 optimized thumbnail

  // Geolocation & Hardware Telemetry
  geo: {
    latitude: number;
    longitude: number;
    altitude: number; // Height above sea level (meters)
    accuracy: number; // GPS lock precision (± meters)
    heading: number; // Compass direction (0-360°)
    cardinal: string; // "ENE", "N", "SSW", etc.
    speed: number; // km/h
  };

  address: {
    formattedAddress: string;
    city: string;
    state: string;
  };

  // Technical Inspection Audit Matrix
  projectName: string; // "Siva Sai Infra Myra villa's"
  jobId: string; // "AK-PDI-30092026-145215"
  jobTitle: string; // "PDI" | "TPQA" | "PMC"
  pdiSeverity?: 'Major' | 'Minor';
  tpqaStage?: 'Pre' | 'Post';
  propertyType: PropertyType; // "Villa" | "Flat" | "Commercial"
  unitNo: string; // "Villa #103"
  floor: string; // "Ground Floor", "FL 14"
  space: string; // "Staircase", "Living Room / Hall"
  activityType: string; // "Visual Survey & Documentation", "Tiling & Flooring"
  subActivity?: string; // "Joint Grouting", "Ponding Water Test", etc.
  stageHierarchy?: {
    superStage: string;
    stage: string;
    subStage: string;
    subSubStage: string;
    fullPath: string;
  };
  notes: string; // "Gap observed between skirting and wall surface"
  inspector: string; // "M.srikanth"
}

export interface AuditReport {
  id: string;
  code: string;
  discipline: Discipline;
  title: string;
  description: string;
  status: 'VERIFIED' | 'ACTION REQ' | 'UNDER REVIEW';
  floor: string;
  unit: string;
  space: string;
  trade: string;
  subActivity?: string;
  stageHierarchy?: {
    superStage: string;
    stage: string;
    subStage: string;
    subSubStage: string;
    fullPath: string;
  };
  gpsStamped: boolean;
  timestamp: string;
  author: string;
}

export interface MapPin {
  id: string;
  type: 'inspector' | 'defect' | 'compliance' | 'mep';
  title: string;
  subtitle: string;
  badge: string;
  badgeColor: 'accent' | 'primary' | 'emerald' | 'amber';
  x: number; // percentage
  y: number; // percentage
  distance: string;
  floor: string;
  unit: string;
  space: string;
  recordId?: string;
}

export interface StorageStats {
  photoCount: number;
  usageBytes: number;
  quotaBytes: number;
}
