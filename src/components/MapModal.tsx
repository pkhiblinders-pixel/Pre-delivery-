import React, { useState, useEffect, useRef } from 'react';
import L from 'leaflet';
import { BhaajeCapturedRecord } from '../types';
import { LiveGeoTelemetry, LiveAddress } from '../utils/geoService';

interface MapModalProps {
  photos: BhaajeCapturedRecord[];
  liveGeo: LiveGeoTelemetry | null;
  liveAddress: LiveAddress | null;
  onRefreshGeo?: () => void;
  onClose: () => void;
  onOpenPhotoDetails: (photo: BhaajeCapturedRecord) => void;
  onShowToast: (msg: string, icon?: string) => void;
}

export const MapModal: React.FC<MapModalProps> = ({
  photos,
  liveGeo,
  liveAddress,
  onRefreshGeo,
  onClose,
  onOpenPhotoDetails,
  onShowToast,
}) => {
  const [activeLayer, setActiveLayer] = useState<'snags' | 'streets' | 'satellite' | 'cad'>('snags');
  const [selectedPhotoId, setSelectedPhotoId] = useState<string>(photos[0]?.id || '');

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const userMarkerRef = useRef<L.Marker | null>(null);
  const userAccuracyCircleRef = useRef<L.Circle | null>(null);
  const photoMarkersGroupRef = useRef<L.LayerGroup | null>(null);

  const selectedPhoto = photos.find((p) => p.id === selectedPhotoId) || photos[0];

  // Primary GPS Coordinates: live hardware GPS, or fallback to first photo's coordinates
  const currentLat = liveGeo?.latitude ?? photos[0]?.geo?.latitude ?? 17.4504;
  const currentLng = liveGeo?.longitude ?? photos[0]?.geo?.longitude ?? 78.3808;

  // Initialize Leaflet Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [currentLat, currentLng],
        zoom: 16,
        zoomControl: false,
        attributionControl: false,
      });

      // Layer 1: Dark Engineering Map (OpenStreetMap + dark filter, zero API key)
      const darkTile = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        className: 'dark-engineering-tiles',
      });

      darkTile.addTo(map);
      tileLayerRef.current = darkTile;

      // Layer group for survey photo snag markers
      const photoGroup = L.layerGroup().addTo(map);
      photoMarkersGroupRef.current = photoGroup;

      mapInstanceRef.current = map;

      setTimeout(() => {
        map.invalidateSize();
      }, 150);
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Switch Tile Layer when activeLayer changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    if (activeLayer === 'satellite') {
      // Esri World Imagery Satellite Tiles (Open, zero API key)
      const satTile = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        { maxZoom: 19 }
      );
      satTile.addTo(map);
      tileLayerRef.current = satTile;
    } else if (activeLayer === 'cad') {
      // OpenStreetMap with High-Contrast Blueprint Styling
      const cadTile = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        className: 'cad-blueprint-tiles',
      });
      cadTile.addTo(map);
      tileLayerRef.current = cadTile;
    } else if (activeLayer === 'streets') {
      // Standard Clean OpenStreetMap
      const stdTile = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
      });
      stdTile.addTo(map);
      tileLayerRef.current = stdTile;
    } else {
      // Clean Dark Engineering Map (OpenStreetMap with dark filter, zero API key)
      const darkTile = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        className: 'dark-engineering-tiles',
      });
      darkTile.addTo(map);
      tileLayerRef.current = darkTile;
    }
  }, [activeLayer]);

  // Update Live Surveyor GPS Marker & Accuracy Circle
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const userLatLng: L.LatLngTuple = [currentLat, currentLng];

    // Pulsing Cyan / Azure Surveyor Beacon
    const surveyorHtml = `
      <div class="relative flex items-center justify-center w-10 h-10 -translate-x-1/2 -translate-y-1/2 cursor-pointer">
        <div class="absolute w-10 h-10 rounded-full bg-cyan-400/25 animate-ping"></div>
        <div class="absolute w-7 h-7 rounded-full bg-cyan-500/40 border border-cyan-300 animate-pulse"></div>
        <div class="w-4 h-4 rounded-full bg-cyan-400 border-2 border-white shadow-[0_0_12px_#22d3ee] flex items-center justify-center">
          <div class="w-1.5 h-1.5 rounded-full bg-white"></div>
        </div>
        <div class="absolute -bottom-5 px-1.5 py-0.5 rounded bg-black/90 text-[8.5px] font-mono font-bold text-cyan-300 whitespace-nowrap shadow-md border border-cyan-500/30">
          YOU (${(liveGeo?.heading ?? 78)}° ${liveGeo?.cardinal || 'ENE'})
        </div>
      </div>
    `;

    const surveyorIcon = L.divIcon({
      html: surveyorHtml,
      className: 'surveyor-marker',
      iconSize: [40, 40],
      iconAnchor: [20, 20],
    });

    if (!userMarkerRef.current) {
      userMarkerRef.current = L.marker(userLatLng, {
        icon: surveyorIcon,
        zIndexOffset: 1000,
      }).addTo(map);
    } else {
      userMarkerRef.current.setLatLng(userLatLng);
      userMarkerRef.current.setIcon(surveyorIcon);
    }

    // Accuracy Circle
    const accuracyRadius = Math.max(liveGeo?.accuracy ?? 8, 4);
    if (!userAccuracyCircleRef.current) {
      userAccuracyCircleRef.current = L.circle(userLatLng, {
        radius: accuracyRadius,
        color: '#22d3ee',
        weight: 1.5,
        opacity: 0.6,
        fillColor: '#06b6d4',
        fillOpacity: 0.12,
      }).addTo(map);
    } else {
      userAccuracyCircleRef.current.setLatLng(userLatLng);
      userAccuracyCircleRef.current.setRadius(accuracyRadius);
    }
  }, [currentLat, currentLng, liveGeo]);

  // Plot Color-Coded Photo Snag Pins
  useEffect(() => {
    const map = mapInstanceRef.current;
    const group = photoMarkersGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    photos.forEach((photo) => {
      // Color Coding:
      // Red/Coral (#ff5540): PDI Major Defects
      // Amber (#f59e0b): TPQA Quality Audits
      // Azure Blue (#488fff): PMC Site Milestones
      let pinColor = '#488fff';
      let tagBg = 'bg-[#488fff]';
      if (photo.jobTitle === 'PDI' || photo.pdiSeverity === 'Major') {
        pinColor = '#ff5540';
        tagBg = 'bg-[#ff5540]';
      } else if (photo.jobTitle === 'TPQA' || photo.tpqaStage) {
        pinColor = '#f59e0b';
        tagBg = 'bg-[#f59e0b]';
      }

      const isSelected = photo.id === selectedPhotoId;
      const floorShort = photo.floor.replace('Floor', 'FL').replace('Ground', 'GF').trim();
      const pLat = photo.geo?.latitude ?? 17.4504;
      const pLng = photo.geo?.longitude ?? 78.3808;
      const pHead = photo.geo?.heading ?? 78;

      const pinHtml = `
        <div class="group relative flex flex-col items-center cursor-pointer -translate-x-1/2 -translate-y-full transition-transform duration-200 ${
          isSelected ? 'scale-125 z-50' : 'hover:scale-110 z-10'
        }">
          <div class="px-1.5 py-0.5 rounded-full ${tagBg} text-black font-black font-mono text-[8px] shadow-lg whitespace-nowrap mb-0.5 border border-white/60">
            ${floorShort} • ${pHead}°
          </div>
          <div class="w-6 h-6 rounded-full flex items-center justify-center shadow-xl border-2 ${
            isSelected ? 'border-white ring-2 ring-primary' : 'border-white/80'
          }" style="background-color: ${pinColor}">
            <span class="material-symbols-outlined text-white text-[13px] font-bold">
              ${photo.jobTitle === 'PDI' ? 'report_problem' : photo.jobTitle === 'TPQA' ? 'verified' : 'domain'}
            </span>
          </div>
          <div class="w-1.5 h-1.5 rotate-45 -mt-1 shadow-sm" style="background-color: ${pinColor}"></div>
        </div>
      `;

      const customIcon = L.divIcon({
        html: pinHtml,
        className: 'defect-pin-marker',
        iconSize: [40, 48],
        iconAnchor: [20, 44],
      });

      const marker = L.marker([pLat, pLng], {
        icon: customIcon,
      });

      marker.on('click', () => {
        setSelectedPhotoId(photo.id);
        map.flyTo([pLat, pLng], Math.max(map.getZoom(), 17), {
          duration: 0.6,
        });
      });

      marker.addTo(group);
    });
  }, [photos, selectedPhotoId]);

  // Recenter Camera to Surveyor's Live GPS Position
  const handleRecenter = () => {
    if (!mapInstanceRef.current) return;
    mapInstanceRef.current.flyTo([currentLat, currentLng], 17, {
      duration: 0.8,
    });
    if (onRefreshGeo) {
      onRefreshGeo();
    }
    onShowToast(`Recycled to Surveyor GPS: ${currentLat.toFixed(5)}°N`, 'my_location');
  };

  // Fit All Photo Pins in Map Viewport
  const handleFitAll = () => {
    if (!mapInstanceRef.current) return;
    if (photos.length === 0) {
      handleRecenter();
      return;
    }

    const bounds = L.latLngBounds(
      photos.map((p) => [p.geo?.latitude ?? 17.4504, p.geo?.longitude ?? 78.3808] as [number, number])
    );
    bounds.extend([currentLat, currentLng]);

    mapInstanceRef.current.fitBounds(bounds, {
      padding: [50, 50],
      maxZoom: 18,
    });
    onShowToast(`Fitting all ${photos.length} survey snags`, 'fit_screen');
  };

  const source = liveGeo?.source || 'satellite';

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#120706] text-[#ffdad4] select-none font-sans animate-fade-in">
      {/* Top Engineering GIS Header Bar */}
      <header className="flex flex-col bg-[#210e0b] border-b border-white/10 shrink-0 z-30 shadow-xl">
        <div className="flex items-center justify-between px-3.5 py-2">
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
                <span className="font-headline text-[18px] leading-[20px] font-bold text-primary">
                  AK
                </span>
                <span className="text-[11px] font-bold tracking-wide uppercase text-white">
                  Live GIS Defect Map
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-[10px] font-mono">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    source === 'satellite'
                      ? 'bg-emerald-400 animate-ping'
                      : source === 'cellular'
                      ? 'bg-emerald-300 animate-pulse'
                      : 'bg-sky-400'
                  }`}
                />
                <span className="text-[#ebbbb4]/90 truncate max-w-[210px]">
                  {source === 'satellite'
                    ? `🛰️ Sat GPS: ±${(liveGeo?.accuracy ?? 2.5).toFixed(1)}m • ${liveGeo?.cardinal ?? 'ENE'}`
                    : source === 'cellular'
                    ? `📶 Cell/WiFi: ±${(liveGeo?.accuracy ?? 18).toFixed(0)}m`
                    : `🌐 Site Location: ${liveAddress?.city || 'GPS Locked'}`}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {/* Recenter button */}
            <button
              className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-primary active:scale-95 transition-transform cursor-pointer hover:bg-white/20"
              onClick={handleRecenter}
              title="Recenter to Live GPS Location"
              type="button"
            >
              <span className="material-symbols-outlined text-[18px]">my_location</span>
            </button>

            {/* Fit All button */}
            <button
              className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-amber active:scale-95 transition-transform cursor-pointer hover:bg-white/20"
              onClick={handleFitAll}
              title="Fit All Pinned Captures"
              type="button"
            >
              <span className="material-symbols-outlined text-[18px]">fit_screen</span>
            </button>

            {/* Close */}
            <button
              className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-[#5c0000] font-bold active:scale-95 transition-transform cursor-pointer"
              onClick={onClose}
              type="button"
            >
              <span className="material-symbols-outlined text-[18px]">close</span>
            </button>
          </div>
        </div>

        {/* Layer Filter Strip */}
        <div className="px-3 py-1.5 bg-[#2b1613]/90 flex items-center justify-between border-t border-white/5">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
            <button
              className={`px-2.5 py-1 rounded-full text-[10px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                activeLayer === 'snags'
                  ? 'bg-primary text-[#5c0000] font-black'
                  : 'bg-black/40 text-[#ebbbb4]/70 hover:text-white'
              }`}
              onClick={() => {
                setActiveLayer('snags');
                onShowToast(`Dark Engineering Map: ${photos.length} captures`, 'layers');
              }}
              type="button"
            >
              Dark Pins ({photos.length})
            </button>
            <button
              className={`px-2.5 py-1 rounded-full text-[10px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                activeLayer === 'streets'
                  ? 'bg-emerald-500 text-black font-extrabold'
                  : 'bg-black/40 text-[#ebbbb4]/70 hover:text-white'
              }`}
              onClick={() => {
                setActiveLayer('streets');
                onShowToast('Map Layer: OPEN STREET MAP', 'map');
              }}
              type="button"
            >
              Streets
            </button>
            <button
              className={`px-2.5 py-1 rounded-full text-[10px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                activeLayer === 'satellite'
                  ? 'bg-amber text-black font-extrabold'
                  : 'bg-black/40 text-[#ebbbb4]/70 hover:text-white'
              }`}
              onClick={() => {
                setActiveLayer('satellite');
                onShowToast('Map Layer: SATELLITE IMAGERY', 'satellite_alt');
              }}
              type="button"
            >
              Satellite
            </button>
            <button
              className={`px-2.5 py-1 rounded-full text-[10px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                activeLayer === 'cad'
                  ? 'bg-accent text-white font-extrabold'
                  : 'bg-black/40 text-[#ebbbb4]/70 hover:text-white'
              }`}
              onClick={() => {
                setActiveLayer('cad');
                onShowToast('Map Layer: CAD BLUEPRINT GRID', 'architecture');
              }}
              type="button"
            >
              CAD Grid
            </button>
          </div>

          <div className="text-[10px] font-mono text-amber font-bold flex items-center gap-1 shrink-0 ml-2">
            <span className="material-symbols-outlined text-[12px]">altitude</span>
            <span>{liveGeo ? `+${liveGeo.altitude.toFixed(1)}m EL` : '+121.0m EL'}</span>
          </div>
        </div>
      </header>

      {/* Main Interactive Leaflet Map Container */}
      <div className="relative flex-1 w-full overflow-hidden bg-[#120706]">
        {/* Real Leaflet Map DOM Element */}
        <div ref={mapContainerRef} className="w-full h-full z-0" />

        {/* Quick Zoom Controls Floating Overlay */}
        <div className="absolute right-3 top-4 z-20 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => mapInstanceRef.current?.zoomIn()}
            className="w-8 h-8 rounded-lg bg-black/80 text-white border border-white/20 flex items-center justify-center active:scale-95 hover:text-primary transition-all cursor-pointer shadow-lg"
            title="Zoom In"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
          </button>
          <button
            type="button"
            onClick={() => mapInstanceRef.current?.zoomOut()}
            className="w-8 h-8 rounded-lg bg-black/80 text-white border border-white/20 flex items-center justify-center active:scale-95 hover:text-primary transition-all cursor-pointer shadow-lg"
            title="Zoom Out"
          >
            <span className="material-symbols-outlined text-[18px]">remove</span>
          </button>
        </div>

        {/* Top-Left Real-Time WGS84 HUD Card */}
        <div className="absolute top-4 left-3 z-20 px-3 py-2 rounded-xl bg-black/85 backdrop-blur-md border border-white/15 text-[10px] font-mono text-[#ffdad4] shadow-2xl pointer-events-none">
          <div className="flex items-center gap-1.5 font-bold text-primary text-[11px]">
            <span className="material-symbols-outlined text-[14px]">explore</span>
            <span>WGS84 TELEMETRY</span>
          </div>
          <div className="mt-1 flex flex-col gap-0.5 text-[#ebbbb4]/90">
            <div>LAT: <span className="text-white font-bold">{currentLat.toFixed(6)}°N</span></div>
            <div>LNG: <span className="text-white font-bold">{currentLng.toFixed(6)}°E</span></div>
            <div>HEADING: <span className="text-amber font-bold">{liveGeo?.heading ?? 78}° {liveGeo?.cardinal ?? 'ENE'}</span></div>
          </div>
        </div>

        {/* Address Pill Bottom-Left */}
        <div className="absolute bottom-4 left-3 z-20 max-w-[70%] px-2.5 py-1.5 rounded-xl bg-black/85 backdrop-blur-md border border-white/15 text-[9.5px] font-mono text-[#ffdad4] shadow-2xl pointer-events-none">
          <div className="flex items-center gap-1 font-bold text-primary">
            <span className="material-symbols-outlined text-[12px]">location_on</span>
            <span className="truncate">{liveAddress?.city || 'Project Site'}, {liveAddress?.state || 'Survey Area'}</span>
          </div>
          <p className="text-white/60 truncate text-[8.5px] mt-0.5">
            {liveAddress?.formattedAddress || `${currentLat.toFixed(5)}°N, ${currentLng.toFixed(5)}°E`}
          </p>
        </div>
      </div>

      {/* Bottom Pinned Defect Preview Sheet */}
      {selectedPhoto && (
        <div className="p-3 bg-[#210e0b] border-t border-white/10 shrink-0 z-30 shadow-2xl">
          <div className="flex items-center gap-3">
            <div className="relative w-16 h-16 rounded-xl overflow-hidden bg-black shrink-0 border border-white/20">
              <img
                src={selectedPhoto.thumbnailUrl || selectedPhoto.originalUrl}
                alt={selectedPhoto.space}
                className="w-full h-full object-cover"
              />
              <span className="absolute bottom-1 right-1 px-1 rounded bg-black/80 font-mono text-[8px] text-white font-bold">
                {selectedPhoto.pdiSeverity === 'Major' ? '⚠️' : 'DEFECT'}
              </span>
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <span
                  className={`px-1.5 py-0.2 rounded text-[9px] font-black tracking-wider uppercase font-mono ${
                    selectedPhoto.pdiSeverity === 'Major'
                      ? 'bg-primary text-[#5c0000]'
                      : 'bg-amber text-black'
                  }`}
                >
                  {selectedPhoto.jobTitle} • {selectedPhoto.unitNo}
                </span>
                <span className="text-[10px] text-white/50 font-mono truncate">
                  {selectedPhoto.jobId}
                </span>
              </div>
              <p className="text-[12px] font-bold text-white truncate mt-0.5">
                {selectedPhoto.floor} • {selectedPhoto.space}
              </p>
              <p className="text-[10px] text-[#ebbbb4]/70 truncate font-mono">
                {selectedPhoto.activityType} — {selectedPhoto.notes || 'No observation notes'}
              </p>
            </div>

            <button
              className="px-3 py-2 rounded-xl bg-primary hover:bg-[#ff6957] text-[#5c0000] font-black text-xs uppercase tracking-wider shrink-0 active:scale-95 transition-all shadow-md cursor-pointer"
              onClick={() => onOpenPhotoDetails(selectedPhoto)}
              type="button"
            >
              Audit Detail
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
