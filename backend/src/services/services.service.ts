import { Injectable, Logger } from '@nestjs/common';

export interface Service {
  id: string;
  name: string;
  type: 'one_stop' | 'police' | 'legal' | 'hospital' | 'shelter';
  address: string;
  phone: string;
  hours: string;
  lat: number;
  lng: number;
}

interface OverpassElement {
  id: number;
  type: 'node' | 'way' | 'relation';
  lat?: number;
  lon?: number;
  center?: {
    lat: number;
    lon: number;
  };
  tags?: Record<string, string>;
}

@Injectable()
export class ServicesService {
  private readonly logger = new Logger(ServicesService.name);

  private readonly FALLBACK_SERVICES: Service[] = [
    { id: 's1', name: 'የአንድ ማዕከል አገልግሎት — ልደታ', type: 'one_stop', address: 'ልደታ ክፍለ ከተማ', phone: '7711', hours: '24 ሰዓት', lat: 9.0125, lng: 38.738 },
    { id: 's2', name: 'ልደታ ፖሊስ ጣቢያ', type: 'police', address: 'ልደታ ክፍለ ከተማ', phone: '991', hours: '24 ሰዓት', lat: 9.0089, lng: 38.7311 },
    { id: 's3', name: 'ቂርቆስ ፖሊስ ጣቢያ', type: 'police', address: 'ቂርቆስ ክፍለ ከተማ', phone: '991', hours: '24 ሰዓት', lat: 9.011, lng: 38.762 },
    { id: 's4', name: 'የሴቶች መጠለያ', type: 'shelter', address: 'ዋና ሰፈር', phone: '7711', hours: 'መጀመሪያ ይደውሉ', lat: 9.0301, lng: 38.741 },
    { id: 's5', name: 'የከተማ ሆስፒታል — ድንገተኛ', type: 'hospital', address: 'አራዳ ክፍለ ከተማ', phone: '7711', hours: '24 ሰዓት', lat: 9.0365, lng: 38.7525 },
  ];

  async getServices(lat: number, lng: number): Promise<(Service & { km: number })[]> {
    this.logger.log(`GET /api/services called for lat=${lat}, lng=${lng}`);
    const fallback = this.getServicesWithDistances(lat, lng, this.FALLBACK_SERVICES);

    void this.queryOpenStreetMap(lat, lng).catch((err) => {
      this.logger.debug(`Background OSM lookup skipped: ${err}`);
    });

    return fallback;
  }

  private async queryOpenStreetMap(lat: number, lng: number): Promise<Service[]> {
    const radius = 10000;
    return this.queryOverpass(lat, lng, radius, 'hospital');
  }

  private async queryOverpass(
    lat: number,
    lng: number,
    radius: number,
    type: 'hospital' | 'police',
  ): Promise<Service[]> {
    const query = `[out:json][timeout:2];(node["amenity"="${type}"](around:${radius},${lat},${lng});way["amenity"="${type}"](around:${radius},${lat},${lng}););out center;`;

    try {
      const res = await fetch('https://overpass-api.de/api/interpreter', {
        method: 'POST',
        body: query,
        signal: AbortSignal.timeout(2500),
      });

      if (!res.ok) return [];

      const data = (await res.json()) as { elements?: OverpassElement[] };
      if (!Array.isArray(data.elements)) return [];

      return data.elements
        .map((el) => ({
          el,
          elLat: typeof el.lat === 'number' ? el.lat : el.center?.lat,
          elLng: typeof el.lon === 'number' ? el.lon : el.center?.lon,
        }))
        .filter(
          (item): item is { el: OverpassElement; elLat: number; elLng: number } =>
            typeof item.elLat === 'number' &&
            typeof item.elLng === 'number' &&
            Boolean(item.el.tags?.name),
        )
        .slice(0, 3)
        .map(({ el, elLat, elLng }) => ({
          id: `osm-${el.type}-${el.id}`,
          name: el.tags!.name,
          type,
          address: el.tags!['addr:street'] || el.tags!['addr:city'] || 'ከተማ',
          phone: type === 'police' ? '991' : '7711',
          hours: '24 ሰዓት',
          lat: elLat,
          lng: elLng,
        }));
    } catch (error) {
      this.logger.debug(`Overpass failed: ${error}`);
      return [];
    }
  }

  private getServicesWithDistances(
    lat: number,
    lng: number,
    services: Service[],
  ): (Service & { km: number })[] {
    return services
      .map((s) => ({
        ...s,
        km: Math.round(this.distance(lat, lng, s.lat, s.lng) * 10) / 10,
      }))
      .sort((a, b) => a.km - b.km);
  }

  private distance(aLat: number, aLng: number, bLat: number, bLng: number): number {
    const R = 6371;
    const rad = Math.PI / 180;
    const dLat = (bLat - aLat) * rad;
    const dLng = (bLng - aLng) * rad;
    const x =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(aLat * rad) * Math.cos(bLat * rad) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(x));
  }
}