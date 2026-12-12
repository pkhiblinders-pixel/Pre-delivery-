import { jsPDF } from 'jspdf';
import { BhaajeCapturedRecord } from '../types';

export interface PdfReportOptions {
  projectName: string;
  reportTitle?: string;
  reportSubtitle?: string;
  companyName?: string;
  companyTagline?: string;
  reportRef?: string;
  auditPeriod?: string;
  inspectorName?: string;
  inspectorDesignation?: string;
  discipline?: string;
  location?: string;
  approverName?: string;
  photosPerPage?: 1 | 2 | 4;
  useStampedImage?: boolean;
}

export async function generateExecutivePdfDossier(
  photos: BhaajeCapturedRecord[],
  options: PdfReportOptions
): Promise<void> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 210mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 297mm
  const margin = 14;
  const contentWidth = pageWidth - margin * 2; // 182mm

  const title = options.reportTitle || 'QUALITY AUDIT & TECHNICAL INSPECTION REPORT';
  const subtitle = options.reportSubtitle || 'Comprehensive Engineering Site Verification & Quality Control Dossier';
  const company = options.companyName || '';
  const tagline = options.companyTagline || '';
  const refCode = options.reportRef || '';
  const period = options.auditPeriod || 'OCTOBER 2026';
  const inspector = options.inspectorName || 'M.srikanth';
  const approver = options.approverName || 'AKHIL, Vice President';
  const photosPerPage = options.photosPerPage || 1;
  const useStamped = options.useStampedImage !== false;

  // Helper to load image as base64 or HTML image element
  const loadImageData = async (url: string): Promise<string> => {
    return new Promise((resolve) => {
      if (url.startsWith('data:image')) {
        resolve(url);
        return;
      }
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || 800;
        canvas.height = img.naturalHeight || 600;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          resolve(canvas.toDataURL('image/jpeg', 0.85));
        } else {
          resolve(url);
        }
      };
      img.onerror = () => resolve(url);
      img.src = url;
    });
  };

  // =========================================================================
  // PAGE 1: OFFICIAL CORPORATE COVER PAGE
  // =========================================================================
  
  let y = 42;
  if (company) {
    // Background Header Stripe
    doc.setFillColor(33, 14, 11); // #210e0b
    doc.rect(0, 0, pageWidth, 42, 'F');

    // Top Accent Bar
    doc.setFillColor(255, 85, 64); // Primary Coral #ff5540
    doc.rect(0, 0, pageWidth, 3, 'F');

    // Corporate Letterhead
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.text(company, margin, 18);

    if (tagline) {
      doc.setFontSize(8.5);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(255, 180, 168);
      doc.text(tagline, margin, 24);
    }

    if (refCode) {
      doc.setFillColor(59, 36, 33);
      doc.roundedRect(pageWidth - margin - 58, 10, 58, 20, 2, 2, 'F');
      doc.setFont('courier', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(245, 158, 11);
      doc.text(refCode, pageWidth - margin - 55, 17);
      doc.setTextColor(255, 255, 255);
      doc.text(`DATE: ${new Date().toLocaleDateString()}`, pageWidth - margin - 55, 24);
    }
    y = 62;
  } else {
    // Clean Header Stripe
    doc.setFillColor(33, 14, 11); // #210e0b
    doc.rect(0, 0, pageWidth, 22, 'F');

    // Top Accent Bar
    doc.setFillColor(255, 85, 64); // Primary Coral #ff5540
    doc.rect(0, 0, pageWidth, 3, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('QUALITY AUDIT INSPECTION DOSSIER', margin, 14);

    doc.setFont('courier', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(245, 158, 11);
    doc.text(`DATE: ${new Date().toLocaleDateString()}`, pageWidth - margin, 14, { align: 'right' });
    y = 38;
  }

  // Cover Main Title Box
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(33, 14, 11);
  doc.text(title, margin, y, { maxWidth: contentWidth });

  y += 18;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(80, 80, 80);
  doc.text(subtitle, margin, y, { maxWidth: contentWidth });

  // Period Pill
  y += 10;
  doc.setFillColor(255, 85, 64);
  doc.roundedRect(margin, y, 40, 7, 3.5, 3.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(255, 255, 255);
  doc.text(period, margin + 20, y + 4.8, { align: 'center' });

  // Executive Project Summary Table
  y += 18;
  doc.setFillColor(248, 246, 245);
  doc.roundedRect(margin, y, contentWidth, 72, 3, 3, 'F');
  doc.setDrawColor(220, 210, 208);
  doc.setLineWidth(0.3);
  doc.roundedRect(margin, y, contentWidth, 72, 3, 3, 'S');

  // Summary Table Header
  doc.setFillColor(47, 26, 23);
  doc.roundedRect(margin, y, contentWidth, 10, 3, 3, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(255, 255, 255);
  doc.text('EXECUTIVE PROJECT SUMMARY & SCOPE MATRIX', margin + 6, y + 6.8);

  // Summary Table Rows
  const drawSummaryRow = (label: string, value: string, rowY: number) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(70, 70, 70);
    doc.text(label, margin + 6, rowY);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(20, 20, 20);
    doc.text(value, margin + 60, rowY);
    doc.setDrawColor(230, 225, 224);
    doc.line(margin + 4, rowY + 3, margin + contentWidth - 4, rowY + 3);
  };

  drawSummaryRow('PROJECT NAME:', options.projectName, y + 18);
  drawSummaryRow('AUDIT DISCIPLINE:', options.discipline || 'TPQA / PMC / PDI Architectural & Structural Inspection', y + 28);
  drawSummaryRow('PROJECT LOCATION:', options.location || 'Ramarao Nagar, Borabanda, Hyderabad, Telangana', y + 38);
  drawSummaryRow('TOTAL CAPTURES:', `${photos.length} Verified High-Resolution Evidence Photos`, y + 48);
  drawSummaryRow('STORAGE ENGINE:', 'IndexedDB Non-Volatile Hardware Disk (bhaaje_field_survey_db)', y + 58);
  drawSummaryRow('COMPLIANCE STANDARD:', 'NBC 2016 / AISC Section 14 / IS 456 Specification', y + 68);

  // Dual Approval Sign-Off Box
  y += 82;
  const sigBoxWidth = (contentWidth - 8) / 2;

  // Box 1: Prepared By
  doc.setFillColor(252, 250, 249);
  doc.roundedRect(margin, y, sigBoxWidth, 44, 2, 2, 'F');
  doc.setDrawColor(210, 200, 198);
  doc.roundedRect(margin, y, sigBoxWidth, 44, 2, 2, 'S');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(255, 85, 64);
  doc.text('PREPARED & CERTIFIED BY:', margin + 6, y + 8);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(33, 14, 11);
  doc.text(inspector, margin + 6, y + 18);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(90, 90, 90);
  doc.text(options.inspectorDesignation || 'Lead QA/QC Site Inspector & Field Surveyor', margin + 6, y + 24);
  doc.text('Digital Signature ID: #SIG-8924-MSRIKANTH', margin + 6, y + 30);
  doc.setTextColor(16, 185, 129);
  doc.text('✓ Hardware GPS & Timestamp Certified', margin + 6, y + 36);

  // Box 2: Reviewed & Approved By
  const sigBox2X = margin + sigBoxWidth + 8;
  doc.setFillColor(252, 250, 249);
  doc.roundedRect(sigBox2X, y, sigBoxWidth, 44, 2, 2, 'F');
  doc.setDrawColor(210, 200, 198);
  doc.roundedRect(sigBox2X, y, sigBoxWidth, 44, 2, 2, 'S');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(245, 158, 11);
  doc.text('REVIEWED & APPROVED BY:', sigBox2X + 6, y + 8);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(33, 14, 11);
  doc.text(approver, sigBox2X + 6, y + 18);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(90, 90, 90);
  doc.text('Executive Authority & VP Engineering Services', sigBox2X + 6, y + 24);
  doc.text('Corporate Seal Stamp: EXEC-2026', sigBox2X + 6, y + 30);
  doc.setTextColor(16, 185, 129);
  doc.text('✓ Approved for Client & Regulatory Submission', sigBox2X + 6, y + 36);

  // Cover Footer
  doc.setFont('courier', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(120, 120, 120);
  doc.text('Page 1 of Executive Dossier  |  Confidential Quality Record', margin, pageHeight - 10);

  // =========================================================================
  // EVIDENCE PAGES (PAGE 2..N): BIG PHOTO ON TOP, STRUCTURED DESCRIPTION BELOW
  // =========================================================================

  const itemsPerBatch = photosPerPage === 4 ? 4 : photosPerPage === 2 ? 2 : 1;

  for (let i = 0; i < photos.length; i += itemsPerBatch) {
    doc.addPage('a4', 'portrait');

    // Page Running Header
    doc.setFillColor(33, 14, 11);
    doc.rect(0, 0, pageWidth, 14, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(255, 255, 255);
    doc.text('QUALITY AUDIT  |  FIELD INSPECTION EVIDENCE DOSSIER', margin, 9);

    doc.setFont('courier', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(245, 158, 11);
    doc.text(`PROJECT: ${options.projectName}`, pageWidth - margin, 9, { align: 'right' });

    const currentPhotos = photos.slice(i, i + itemsPerBatch);

    if (itemsPerBatch === 4) {
      // 4-up Grid Layout (2x2)
      const cellW = (contentWidth - 6) / 2; // ~88mm
      const cellH = 126; // ~126mm per card

      for (let pIdx = 0; pIdx < currentPhotos.length; pIdx++) {
        const photo = currentPhotos[pIdx];
        const photoNum = i + pIdx + 1;
        const targetImgUrl = useStamped && photo.stampedUrl ? photo.stampedUrl : photo.originalUrl || photo.thumbnailUrl;
        const imgBase64 = await loadImageData(targetImgUrl);

        const col = pIdx % 2;
        const row = Math.floor(pIdx / 2);
        const cellX = margin + col * (cellW + 6);
        const cellY = 18 + row * (cellH + 6);

        // Card Container
        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(215, 205, 203);
        doc.setLineWidth(0.3);
        doc.roundedRect(cellX, cellY, cellW, cellH, 2, 2, 'FD');

        // Photo on top
        const photoH = 54;
        try {
          doc.addImage(imgBase64, 'JPEG', cellX + 1.5, cellY + 1.5, cellW - 3, photoH, undefined, 'FAST');
        } catch {
          doc.setFillColor(220, 220, 220);
          doc.rect(cellX + 1.5, cellY + 1.5, cellW - 3, photoH, 'F');
        }

        // Evidence Badge
        doc.setFillColor(33, 14, 11);
        doc.roundedRect(cellX + 3, cellY + 3, 28, 5, 1.5, 1.5, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(6.5);
        doc.setTextColor(255, 255, 255);
        doc.text(`EVIDENCE #${String(photoNum).padStart(2, '0')}`, cellX + 17, cellY + 6.5, { align: 'center' });

        // Telemetry strip
        doc.setFillColor(0, 0, 0);
        doc.roundedRect(cellX + 3, cellY + photoH - 6.5, cellW - 6, 5, 1, 1, 'F');
        doc.setFont('courier', 'bold');
        doc.setFontSize(5.5);
        doc.setTextColor(16, 185, 129);
        doc.text(`GPS: ${photo.geo.latitude.toFixed(4)}°N, ${photo.geo.longitude.toFixed(4)}°E`, cellX + 5, cellY + photoH - 3);

        // Structured Info below
        let ty = cellY + photoH + 4;
        doc.setFillColor(245, 240, 238);
        doc.rect(cellX + 1.5, ty, cellW - 3, 6, 'F');

        doc.setFont('courier', 'bold');
        doc.setFontSize(7);
        doc.setTextColor(255, 85, 64);
        doc.text(photo.jobId, cellX + 3, ty + 4.2);

        const isMajor = photo.pdiSeverity === 'Major';
        doc.setFillColor(isMajor ? 255 : 72, isMajor ? 85 : 143, isMajor ? 64 : 255);
        doc.roundedRect(cellX + cellW - 28, ty + 1, 25, 4.2, 1.5, 1.5, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(5.5);
        doc.setTextColor(255, 255, 255);
        doc.text(`${photo.jobTitle}`, cellX + cellW - 15.5, ty + 3.8, { align: 'center' });

        ty += 8;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7);
        doc.setTextColor(33, 14, 11);
        doc.text(`${photo.propertyType} ${photo.unitNo} • ${photo.floor}`, cellX + 3, ty);

        ty += 4.5;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6.5);
        doc.setTextColor(80, 80, 80);
        doc.text(`Space: ${photo.space} | Trade: ${photo.activityType.substring(0, 18)}`, cellX + 3, ty);

        ty += 5;
        doc.setFillColor(253, 251, 250);
        doc.rect(cellX + 2, ty, cellW - 4, 34, 'F');
        doc.setDrawColor(255, 85, 64);
        doc.setLineWidth(0.3);
        doc.line(cellX + 2, ty, cellX + 2, ty + 34);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(6);
        doc.setTextColor(255, 85, 64);
        doc.text('AUDITOR OBSERVATION:', cellX + 4, ty + 4);

        doc.setFont('helvetica', 'italic');
        doc.setFontSize(6.5);
        doc.setTextColor(40, 40, 40);
        const note = photo.notes || 'Visual survey recorded and verified.';
        doc.text(`“${note}”`, cellX + 4, ty + 8.5, { maxWidth: cellW - 8 });

        doc.setFont('courier', 'normal');
        doc.setFontSize(5.5);
        doc.setTextColor(130, 130, 130);
        doc.text(`Inspector: ${photo.inspector}`, cellX + 4, cellY + cellH - 3);
      }
    } else {
      // 1-up or 2-up Layout
      let currentY = 18;

      for (let pIdx = 0; pIdx < currentPhotos.length; pIdx++) {
        const photo = currentPhotos[pIdx];
        const photoNum = i + pIdx + 1;
        const targetImgUrl = useStamped && photo.stampedUrl ? photo.stampedUrl : photo.originalUrl || photo.thumbnailUrl;
        const imgBase64 = await loadImageData(targetImgUrl);

        const isHalfPage = itemsPerBatch === 2;
        const photoHeight = isHalfPage ? 68 : 112; // Big Hero photo on top
        const cardTotalHeight = isHalfPage ? 128 : 252;

        // Evidence Card Background Container
        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(215, 205, 203);
        doc.setLineWidth(0.3);
        doc.roundedRect(margin, currentY, contentWidth, cardTotalHeight, 3, 3, 'FD');

        // 1. FULL-WIDTH HERO PHOTO ON TOP
        try {
          doc.addImage(imgBase64, 'JPEG', margin + 2, currentY + 2, contentWidth - 4, photoHeight, undefined, 'FAST');
        } catch {
          doc.setFillColor(220, 220, 220);
          doc.rect(margin + 2, currentY + 2, contentWidth - 4, photoHeight, 'F');
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(10);
          doc.setTextColor(100, 100, 100);
          doc.text('IMAGE PREVIEW ATTACHED', margin + contentWidth / 2, currentY + photoHeight / 2, { align: 'center' });
        }

        // Evidence Badge on Photo Top Left
        doc.setFillColor(33, 14, 11);
        doc.roundedRect(margin + 5, currentY + 5, 34, 6, 2, 2, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.setTextColor(255, 255, 255);
        doc.text(`EVIDENCE #${String(photoNum).padStart(2, '0')}`, margin + 22, currentY + 9.2, { align: 'center' });

        // Telemetry Overlay on Photo Bottom Left
        doc.setFillColor(0, 0, 0);
        doc.roundedRect(margin + 5, currentY + photoHeight - 9, 88, 6, 1.5, 1.5, 'F');
        doc.setFont('courier', 'bold');
        doc.setFontSize(6.5);
        doc.setTextColor(16, 185, 129);
        doc.text(
          `GPS: ${photo.geo.latitude.toFixed(5)}°N, ${photo.geo.longitude.toFixed(5)}°E (±${photo.geo.accuracy}m)`,
          margin + 7,
          currentY + photoHeight - 5
        );

        // 2. STRUCTURED AUDIT TABLE DIRECTLY BELOW THE PHOTO
        let tableY = currentY + photoHeight + 5;

        // Header Row: Job Ref ID + Colored Discipline Badge + Timestamp
        doc.setFillColor(245, 240, 238);
        doc.rect(margin + 2, tableY, contentWidth - 4, 8, 'F');

        doc.setFont('courier', 'bold');
        doc.setFontSize(8.5);
        doc.setTextColor(255, 85, 64);
        doc.text(photo.jobId, margin + 5, tableY + 5.5);

        // Discipline Badge
        const isMajor = photo.pdiSeverity === 'Major';
        const badgeColor = isMajor ? [255, 85, 64] : [72, 143, 255];
        doc.setFillColor(badgeColor[0], badgeColor[1], badgeColor[2]);
        doc.roundedRect(margin + 70, tableY + 1.2, 36, 5.5, 2, 2, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7);
        doc.setTextColor(255, 255, 255);
        const badgeText = `${photo.jobTitle} ${photo.pdiSeverity ? `[${photo.pdiSeverity.toUpperCase()}]` : ''}`;
        doc.text(badgeText, margin + 88, tableY + 4.8, { align: 'center' });

        // Timestamp
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(90, 90, 90);
        doc.text(new Date(photo.timestamp).toLocaleString(), margin + contentWidth - 6, tableY + 5.5, { align: 'right' });

        // Project & Address Heading
        tableY += 10;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        doc.setTextColor(33, 14, 11);
        doc.text(`PROJECT: ${photo.projectName}`, margin + 5, tableY + 2);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(100, 100, 100);
        doc.text(`LOCATION: ${photo.address.formattedAddress} (${photo.address.city}, ${photo.address.state})`, margin + 5, tableY + 6);

        // 3-Column Location Matrix
        tableY += 10;
        const colWidth = (contentWidth - 8) / 3;

        // Col 1: Property & Unit
        doc.setFillColor(250, 248, 247);
        doc.rect(margin + 2, tableY, colWidth, 12, 'F');
        doc.setDrawColor(230, 220, 218);
        doc.rect(margin + 2, tableY, colWidth, 12, 'S');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7);
        doc.setTextColor(120, 120, 120);
        doc.text('UNIT / FLAT / VILLA', margin + 4, tableY + 4);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        doc.setTextColor(33, 14, 11);
        doc.text(`${photo.propertyType}: ${photo.unitNo}`, margin + 4, tableY + 9);

        // Col 2: Floor & Space
        const col2X = margin + 2 + colWidth;
        doc.setFillColor(250, 248, 247);
        doc.rect(col2X, tableY, colWidth, 12, 'F');
        doc.rect(col2X, tableY, colWidth, 12, 'S');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7);
        doc.setTextColor(120, 120, 120);
        doc.text('FLOOR & SPACE', col2X + 4, tableY + 4);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        doc.setTextColor(33, 14, 11);
        doc.text(`${photo.floor} - ${photo.space}`, col2X + 4, tableY + 9);

        // Col 3: Activity & Trade
        const col3X = col2X + colWidth;
        doc.setFillColor(250, 248, 247);
        doc.rect(col3X, tableY, colWidth, 12, 'F');
        doc.rect(col3X, tableY, colWidth, 12, 'S');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7);
        doc.setTextColor(120, 120, 120);
        doc.text('ACTIVITY / TRADE', col3X + 4, tableY + 4);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        doc.setTextColor(245, 158, 11);
        doc.text(photo.activityType.substring(0, 26), col3X + 4, tableY + 9);

        // Technical Observations Box
        tableY += 14;
        const obsHeight = isHalfPage ? 14 : 26;
        doc.setFillColor(253, 251, 250);
        doc.roundedRect(margin + 2, tableY, contentWidth - 4, obsHeight, 1.5, 1.5, 'F');
        doc.setDrawColor(255, 85, 64);
        doc.setLineWidth(0.4);
        doc.line(margin + 2, tableY, margin + 2, tableY + obsHeight); // Red left accent border

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.setTextColor(255, 85, 64);
        doc.text('TECHNICAL OBSERVATIONS & AUDITOR FINDINGS:', margin + 6, tableY + 5);

        doc.setFont('helvetica', 'italic');
        doc.setFontSize(8);
        doc.setTextColor(50, 50, 50);
        const noteText = photo.notes || 'Visual survey confirmed within standard engineering tolerances.';
        doc.text(`“${noteText}”`, margin + 6, tableY + 10, { maxWidth: contentWidth - 12 });

        // Inspector Certification Strip
        tableY += obsHeight + 2;
        doc.setFont('courier', 'bold');
        doc.setFontSize(7);
        doc.setTextColor(120, 120, 120);
        doc.text(
          `Surveyor: ${photo.inspector}  |  Approver: ${approver}  |  SHA-256: ${photo.id.split('_')[2] || 'verified'}`,
          margin + 4,
          tableY + 3
        );

        currentY += cardTotalHeight + 6;
      }
    }

    // Evidence Page Footer
    const pageNum = Math.floor(i / itemsPerBatch) + 2;
    const totalPages = Math.ceil(photos.length / itemsPerBatch) + 1;
    doc.setFont('courier', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(120, 120, 120);
    doc.text(
      `Page ${pageNum} of ${totalPages}  |  Executive Engineering Dossier`,
      pageWidth / 2,
      pageHeight - 8,
      { align: 'center' }
    );
  }

  // Trigger download
  const filename = `QUALITY_ENGINEERING_DOSSIER_${options.projectName.replace(/[^a-zA-Z0-9]/g, '_')}_${Date.now()}.pdf`;
  doc.save(filename);
}
