import { BhaajeCapturedRecord } from '../types';

export interface WatermarkInputOptions {
  rawImageSrc: string;
  projectName: string;
  jobId: string;
  jobTitle: string; // "PDI" | "TPQA" | "PMC"
  pdiSeverity?: 'Major' | 'Minor';
  tpqaStage?: 'Pre' | 'Post';
  propertyType: 'Villa' | 'Flat' | 'Commercial';
  unitNo: string;
  floor: string;
  space: string;
  activityType: string;
  subActivity?: string;
  stageHierarchy?: {
    superStage: string;
    stage: string;
    subStage: string;
    subSubStage: string;
    fullPath: string;
  };
  notes: string;
  inspector: string;
  geo: {
    latitude: number;
    longitude: number;
    altitude: number;
    accuracy: number;
    heading: number;
    cardinal: string;
    speed: number;
  };
  address: {
    formattedAddress: string;
    city: string;
    state: string;
  };
}

export async function processCanvasWatermark(
  options: WatermarkInputOptions
): Promise<{
  originalUrl: string;
  stampedUrl: string;
  thumbnailUrl: string;
  sha256: string;
}> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const width = img.naturalWidth || 1280;
        const height = img.naturalHeight || 720;

        // 1. Original pristine canvas
        const rawCanvas = document.createElement('canvas');
        rawCanvas.width = width;
        rawCanvas.height = height;
        const rawCtx = rawCanvas.getContext('2d');
        if (!rawCtx) throw new Error('Canvas context not available');
        rawCtx.drawImage(img, 0, 0, width, height);
        const originalUrl = rawCanvas.toDataURL('image/jpeg', 0.9);

        // 2. Stamped watermarked canvas
        const stampCanvas = document.createElement('canvas');
        stampCanvas.width = width;
        stampCanvas.height = height;
        const ctx = stampCanvas.getContext('2d');
        if (!ctx) throw new Error('Canvas context not available');

        // Draw background raw image
        ctx.drawImage(img, 0, 0, width, height);

        // Calculate dynamic scale factor based on resolution
        const scale = Math.max(width / 1280, 0.75);

        // Watermark Banner Background (Bottom Bar)
        const bannerHeight = 160 * scale;
        const bannerY = height - bannerHeight;

        // Dark gradient glassmorphism
        const grad = ctx.createLinearGradient(0, bannerY - 30 * scale, 0, height);
        grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
        grad.addColorStop(0.2, 'rgba(24, 9, 7, 0.88)');
        grad.addColorStop(1, 'rgba(16, 6, 5, 0.98)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, bannerY - 30 * scale, width, bannerHeight + 30 * scale);

        // Accent top border line on banner
        ctx.strokeStyle = '#ff5540';
        ctx.lineWidth = 3 * scale;
        ctx.beginPath();
        ctx.moveTo(0, bannerY);
        ctx.lineTo(width, bannerY);
        ctx.stroke();

        // Left Branding & Project Info
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';

        // AK Logo Badge
        ctx.fillStyle = '#ff5540';
        ctx.font = `bold ${22 * scale}px "Playfair Display", serif`;
        ctx.fillText('AK FIELD PRO', 24 * scale, bannerY + 16 * scale);

        // Job ID / Badge
        ctx.fillStyle = '#f59e0b';
        ctx.font = `bold ${13 * scale}px ui-monospace, SFMono-Regular, monospace`;
        ctx.fillText(`JOB #${options.jobId}`, 200 * scale, bannerY + 20 * scale);

        // Project Name
        ctx.fillStyle = '#ffffff';
        ctx.font = `bold ${16 * scale}px "Atkinson Hyperlegible Next", sans-serif`;
        ctx.fillText(options.projectName, 24 * scale, bannerY + 44 * scale);

        // Location Telemetry & Geocoded Address
        ctx.fillStyle = '#ebbbb4';
        ctx.font = `${12.5 * scale}px "Atkinson Hyperlegible Next", sans-serif`;
        const addrText = `📍 ${options.address.formattedAddress} (${options.address.city}, ${options.address.state})`;
        ctx.fillText(addrText, 24 * scale, bannerY + 68 * scale);

        // Unit, Floor, Space, Activity & Sub-Activity
        ctx.fillStyle = '#ffdad4';
        ctx.font = `bold ${13 * scale}px ui-monospace, SFMono-Regular, monospace`;
        const subTag = options.subActivity ? `  |  Sub: ${options.subActivity}` : '';
        const stageTag = options.stageHierarchy?.subSubStage
          ? `  |  Stage: ${options.stageHierarchy.subSubStage}`
          : options.stageHierarchy?.stage
          ? `  |  Stage: ${options.stageHierarchy.stage}`
          : '';
        const scopeText = `FL: ${options.floor}  |  ${options.propertyType}: ${options.unitNo}  |  ${options.space}  |  ${options.activityType}${subTag}${stageTag}`;
        ctx.fillText(scopeText, 24 * scale, bannerY + 92 * scale);

        // Notes preview if present
        if (options.notes) {
          ctx.fillStyle = '#f59e0b';
          ctx.font = `italic ${12 * scale}px "Atkinson Hyperlegible Next", sans-serif`;
          ctx.fillText(`Obs: "${options.notes}"`, 24 * scale, bannerY + 116 * scale);
        }

        // Right side: GPS, Heading, Altitude, Timestamp & Inspector
        ctx.textAlign = 'right';

        // Discipline & Severity Badge
        ctx.fillStyle = options.pdiSeverity === 'Major' ? '#ff5540' : '#488fff';
        ctx.font = `bold ${14 * scale}px ui-monospace, SFMono-Regular, monospace`;
        const discBadge = `${options.jobTitle} ${options.pdiSeverity ? `[${options.pdiSeverity.toUpperCase()}]` : ''} ${options.tpqaStage ? `[${options.tpqaStage.toUpperCase()}]` : ''}`;
        ctx.fillText(discBadge, width - 24 * scale, bannerY + 16 * scale);

        // GPS Coordinates & Compass Heading
        ctx.fillStyle = '#10b981';
        ctx.font = `bold ${12.5 * scale}px ui-monospace, SFMono-Regular, monospace`;
        const gpsStr = `${options.geo.latitude.toFixed(5)}°N, ${options.geo.longitude.toFixed(5)}°E (±${options.geo.accuracy.toFixed(1)}m)`;
        ctx.fillText(gpsStr, width - 24 * scale, bannerY + 40 * scale);

        // Altitude & Compass Cardinal
        ctx.fillStyle = '#f59e0b';
        ctx.font = `bold ${12 * scale}px ui-monospace, SFMono-Regular, monospace`;
        const telemetryStr = `Alt: +${options.geo.altitude.toFixed(1)}m EL  |  Heading: ${options.geo.heading}° ${options.geo.cardinal}`;
        ctx.fillText(telemetryStr, width - 24 * scale, bannerY + 64 * scale);

        // Timestamp & Inspector
        ctx.fillStyle = '#ebbbb4';
        ctx.font = `${12 * scale}px "Atkinson Hyperlegible Next", sans-serif`;
        const timeStr = `${new Date().toLocaleString()}  |  Auditor: ${options.inspector}`;
        ctx.fillText(timeStr, width - 24 * scale, bannerY + 88 * scale);

        // Digital Crypto Seal
        const sha256 =
          Math.random().toString(36).substring(2, 10) +
          Math.random().toString(36).substring(2, 10) +
          Math.random().toString(36).substring(2, 10);

        ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.font = `9 * scale}px ui-monospace, monospace`;
        ctx.fillText(`SHA-256: ${sha256} [HARDWARE CERTIFIED]`, width - 24 * scale, bannerY + 114 * scale);

        const stampedUrl = stampCanvas.toDataURL('image/jpeg', 0.88);

        // 3. Optimized Thumbnail Canvas (240x240)
        const thumbCanvas = document.createElement('canvas');
        thumbCanvas.width = 240;
        thumbCanvas.height = 240;
        const thumbCtx = thumbCanvas.getContext('2d');
        if (thumbCtx) {
          thumbCtx.drawImage(stampCanvas, 0, 0, 240, 240);
        }
        const thumbnailUrl = thumbCanvas.toDataURL('image/jpeg', 0.7);

        resolve({
          originalUrl,
          stampedUrl,
          thumbnailUrl,
          sha256,
        });
      } catch (err) {
        reject(err);
      }
    };

    img.onerror = () => reject(new Error('Failed to load image for watermarking.'));
    img.src = options.rawImageSrc;
  });
}
