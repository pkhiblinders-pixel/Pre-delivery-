export interface LiveGeoTelemetry {
  latitude: number;
  longitude: number;
  altitude: number;
  accuracy: number;
  heading: number;
  cardinal: string;
  speed: number;
  timestamp: number;
  source?: 'satellite' | 'cellular' | 'network' | 'cache';
}

export interface LiveAddress {
  formattedAddress: string;
  city: string;
  state: string;
  country?: string;
  postcode?: string;
}

export function degreesToCardinal(deg: number): string {
  const normalized = ((deg % 360) + 360) % 360;
  const directions = [
    'N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE',
    'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW',
  ];
  const index = Math.round(normalized / 22.5) % 16;
  return directions[index];
}

// In-memory cache for reverse geocoding to prevent excessive network requests
const geocodeCache = new Map<string, LiveAddress>();

export async function reverseGeocode(lat: number, lng: number): Promise<LiveAddress> {
  const cacheKey = `${lat.toFixed(4)},${lng.toFixed(4)}`;
  if (geocodeCache.has(cacheKey)) {
    return geocodeCache.get(cacheKey)!;
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3500);

    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`,
      {
        headers: {
          'Accept-Language': 'en',
          'User-Agent': 'BhaajeQualityAudit/2.0',
        },
        signal: controller.signal,
      }
    );
    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();
      const addr = data.address || {};
      const city =
        addr.city ||
        addr.town ||
        addr.suburb ||
        addr.county ||
        addr.neighbourhood ||
        'Project Zone';
      const state = addr.state || addr.region || addr.country || 'Telangana';
      const road = addr.road || addr.pedestrian || addr.suburb || '';

      const parts = [road, city, state].filter(Boolean);
      const formatted = parts.length > 0 ? parts.join(', ') : data.display_name || `${lat.toFixed(4)}°N, ${lng.toFixed(4)}°E`;

      const result: LiveAddress = {
        formattedAddress: formatted,
        city,
        state,
        country: addr.country,
        postcode: addr.postcode,
      };

      geocodeCache.set(cacheKey, result);
      return result;
    }
  } catch (err) {
    console.warn('Reverse geocoding network notice:', err);
  }

  const fallback: LiveAddress = {
    formattedAddress: `${lat >= 0 ? lat.toFixed(5) + '°N' : Math.abs(lat).toFixed(5) + '°S'}, ${lng >= 0 ? lng.toFixed(5) + '°E' : Math.abs(lng).toFixed(5) + '°W'}`,
    city: 'Field Audit Zone',
    state: 'GPS Locked',
  };
  return fallback;
}

/**
 * Fast network/IP-based Geolocation fallback
 * Runs instantly if device GPS hardware or browser permission times out
 */
export async function fetchIpLocation(): Promise<{
  telemetry: LiveGeoTelemetry;
  address: LiveAddress;
} | null> {
  // Try geojs.io
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2500);

    const res = await fetch('https://get.geojs.io/v1/ip/geo.json', {
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();
      const lat = parseFloat(data.latitude);
      const lng = parseFloat(data.longitude);

      if (!isNaN(lat) && !isNaN(lng)) {
        const telemetry: LiveGeoTelemetry = {
          latitude: lat,
          longitude: lng,
          altitude: 125.0,
          accuracy: data.accuracy ? Math.max(parseFloat(data.accuracy), 120) : 180,
          heading: 78,
          cardinal: 'ENE',
          speed: 0,
          timestamp: Date.now(),
          source: 'network',
        };

        const city = data.city || 'Regional Center';
        const state = data.region || data.country || 'Field Survey Site';
        const address: LiveAddress = {
          formattedAddress: `${city}, ${state}`,
          city,
          state,
          country: data.country,
        };

        return { telemetry, address };
      }
    }
  } catch {
    // try secondary
  }

  // Try ipwho.is
  try {
    const controller2 = new AbortController();
    const timeoutId2 = setTimeout(() => controller2.abort(), 2500);

    const res2 = await fetch('https://ipwho.is/', { signal: controller2.signal });
    clearTimeout(timeoutId2);

    if (res2.ok) {
      const data2 = await res2.json();
      if (data2.success && typeof data2.latitude === 'number') {
        const telemetry: LiveGeoTelemetry = {
          latitude: data2.latitude,
          longitude: data2.longitude,
          altitude: 120.0,
          accuracy: 160,
          heading: 78,
          cardinal: 'ENE',
          speed: 0,
          timestamp: Date.now(),
          source: 'network',
        };
        const address: LiveAddress = {
          formattedAddress: `${data2.city || 'Field Zone'}, ${data2.region || data2.country}`,
          city: data2.city || 'Field Zone',
          state: data2.region || '',
          country: data2.country,
        };
        return { telemetry, address };
      }
    }
  } catch {
    // fallback
  }

  // Try ipapi.co json
  try {
    const controller3 = new AbortController();
    const timeoutId3 = setTimeout(() => controller3.abort(), 2500);

    const res3 = await fetch('https://ipapi.co/json/', { signal: controller3.signal });
    clearTimeout(timeoutId3);

    if (res3.ok) {
      const data3 = await res3.json();
      if (typeof data3.latitude === 'number' && typeof data3.longitude === 'number') {
        const telemetry: LiveGeoTelemetry = {
          latitude: data3.latitude,
          longitude: data3.longitude,
          altitude: 125.0,
          accuracy: 150,
          heading: 78,
          cardinal: 'ENE',
          speed: 0,
          timestamp: Date.now(),
          source: 'network',
        };
        const address: LiveAddress = {
          formattedAddress: `${data3.city || 'Field Zone'}, ${data3.region || data3.country_name || 'India'}`,
          city: data3.city || 'Field Zone',
          state: data3.region || '',
          country: data3.country_name,
        };
        return { telemetry, address };
      }
    }
  } catch {
    // fallback
  }

  return null;
}

export async function getBrowserLocationPermissionState(): Promise<'granted' | 'prompt' | 'denied' | 'unsupported'> {
  if (typeof navigator === 'undefined' || !navigator.permissions || !navigator.permissions.query) {
    return 'unsupported';
  }
  try {
    const result = await navigator.permissions.query({ name: 'geolocation' });
    return result.state;
  } catch {
    return 'unsupported';
  }
}
