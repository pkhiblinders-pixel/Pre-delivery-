import JSZip from 'jszip';
import { BhaajeCapturedRecord } from '../types';

export function exportToCSV(records: BhaajeCapturedRecord[]): void {
  const headers = [
    'ID',
    'Job ID',
    'Timestamp (ISO)',
    'Project Name',
    'Discipline (Job Title)',
    'PDI Severity',
    'TPQA Stage',
    'Property Type',
    'Unit No',
    'Floor',
    'Space / Room',
    'Activity / Trade',
    'Notes / Observations',
    'Inspector / Auditor',
    'Latitude',
    'Longitude',
    'Altitude (m EL)',
    'Accuracy (m)',
    'Heading (deg)',
    'Cardinal Direction',
    'Formatted Address',
    'City',
    'State',
    'SHA-256 Hash',
  ];

  const escapeCSV = (val: unknown) => {
    if (val === undefined || val === null) return '""';
    const str = String(val).replace(/"/g, '""');
    return `"${str}"`;
  };

  const rows = records.map((r) => [
    escapeCSV(r.id),
    escapeCSV(r.jobId),
    escapeCSV(r.timestamp),
    escapeCSV(r.projectName),
    escapeCSV(r.jobTitle),
    escapeCSV(r.pdiSeverity || ''),
    escapeCSV(r.tpqaStage || ''),
    escapeCSV(r.propertyType),
    escapeCSV(r.unitNo),
    escapeCSV(r.floor),
    escapeCSV(r.space),
    escapeCSV(r.activityType),
    escapeCSV(r.notes || ''),
    escapeCSV(r.inspector),
    escapeCSV(r.geo.latitude),
    escapeCSV(r.geo.longitude),
    escapeCSV(r.geo.altitude),
    escapeCSV(r.geo.accuracy),
    escapeCSV(r.geo.heading),
    escapeCSV(r.geo.cardinal),
    escapeCSV(r.address.formattedAddress),
    escapeCSV(r.address.city),
    escapeCSV(r.address.state),
    escapeCSV(r.id.split('_')[2] || 'verified'),
  ]);

  const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `bhaaje_field_survey_metadata_${Date.now()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportToJSONFile(jsonString: string, filename = 'bhaaje_survey_backup.json'): void {
  const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export async function exportToZIP(
  records: BhaajeCapturedRecord[],
  onProgress?: (msg: string) => void
): Promise<void> {
  const zip = new JSZip();

  if (onProgress) onProgress('Compiling metadata CSV spreadsheet...');

  // 1. Add CSV Metadata
  const headers = [
    'Filename',
    'Job ID',
    'Timestamp',
    'Project Name',
    'Discipline',
    'Severity',
    'Unit',
    'Floor',
    'Space',
    'Activity',
    'Notes',
    'Inspector',
    'Latitude',
    'Longitude',
    'Address',
  ];

  const escapeCSV = (val: unknown) => `"${String(val || '').replace(/"/g, '""')}"`;
  const csvRows = records.map((r, i) => [
    escapeCSV(`stamped_${r.id}.jpg`),
    escapeCSV(r.jobId),
    escapeCSV(r.timestamp),
    escapeCSV(r.projectName),
    escapeCSV(r.jobTitle),
    escapeCSV(r.pdiSeverity || ''),
    escapeCSV(r.unitNo),
    escapeCSV(r.floor),
    escapeCSV(r.space),
    escapeCSV(r.activityType),
    escapeCSV(r.notes || ''),
    escapeCSV(r.inspector),
    escapeCSV(r.geo.latitude),
    escapeCSV(r.geo.longitude),
    escapeCSV(r.address.formattedAddress),
  ]);

  const csvContent = [headers.join(','), ...csvRows.map((r) => r.join(','))].join('\r\n');
  zip.file('SURVEY_METADATA.csv', csvContent);

  // 2. Add Folders for Images
  const stampedFolder = zip.folder('stamped_watermarked_photos');
  const originalFolder = zip.folder('original_pristine_photos');

  const base64ToBlob = (base64Data: string) => {
    const parts = base64Data.split(';base64,');
    if (parts.length < 2) return null;
    const byteCharacters = atob(parts[1]);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    return new Blob([byteArray], { type: 'image/jpeg' });
  };

  for (let i = 0; i < records.length; i++) {
    const rec = records[i];
    if (onProgress) {
      onProgress(`Bundling photo ${i + 1} of ${records.length} (${rec.jobId})...`);
    }

    // Stamped
    if (rec.stampedUrl && rec.stampedUrl.startsWith('data:image')) {
      const blob = base64ToBlob(rec.stampedUrl);
      if (blob && stampedFolder) {
        stampedFolder.file(`${rec.jobId}_${rec.id}_stamped.jpg`, blob);
      }
    }

    // Original
    if (rec.originalUrl && rec.originalUrl.startsWith('data:image')) {
      const blob = base64ToBlob(rec.originalUrl);
      if (blob && originalFolder) {
        originalFolder.file(`${rec.jobId}_${rec.id}_raw.jpg`, blob);
      }
    }
  }

  if (onProgress) onProgress('Compressing ZIP archive...');
  const zipBlob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(zipBlob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `bhaaje_field_survey_bundle_${Date.now()}.zip`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
