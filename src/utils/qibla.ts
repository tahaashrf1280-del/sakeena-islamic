const KAABA_LAT = 21.422487;
const KAABA_LNG = 39.826206;

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

function toDegrees(rad: number): number {
  return (rad * 180) / Math.PI;
}

/**
 * Computes exact initial bearing (clockwise from true North) to the Kaaba in Makkah.
 */
export function calculateQiblaBearing(latitude: number, longitude: number): number {
  const lat1 = toRadians(latitude);
  const lat2 = toRadians(KAABA_LAT);
  const deltaLng = toRadians(KAABA_LNG - longitude);

  const y = Math.sin(deltaLng);
  const x = Math.cos(lat1) * Math.tan(lat2) - Math.sin(lat1) * Math.cos(deltaLng);
  const bearing = toDegrees(Math.atan2(y, x));
  return (bearing + 360) % 360;
}

/**
 * Computes Haversine distance in kilometers to the Kaaba.
 */
export function calculateDistanceToKaabaKm(latitude: number, longitude: number): number {
  const R = 6371;
  const dLat = toRadians(KAABA_LAT - latitude);
  const dLng = toRadians(KAABA_LNG - longitude);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(latitude)) *
      Math.cos(toRadians(KAABA_LAT)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function getCardinalDirectionAr(angle: number): string {
  const normalized = ((angle % 360) + 360) % 360;
  if (normalized >= 337.5 || normalized < 22.5) return 'الشمال';
  if (normalized >= 22.5 && normalized < 67.5) return 'الشمال الشرقي';
  if (normalized >= 67.5 && normalized < 112.5) return 'الشرق';
  if (normalized >= 112.5 && normalized < 157.5) return 'الجنوب الشرقي';
  if (normalized >= 157.5 && normalized < 202.5) return 'الجنوب';
  if (normalized >= 202.5 && normalized < 247.5) return 'الجنوب الغربي';
  if (normalized >= 247.5 && normalized < 292.5) return 'الغرب';
  return 'الشمال الغربي';
}
