import { WARD_LOCATIONS } from "@/lib/data";

export interface DeviceLocationInput {
  latitude: number;
  longitude: number;
}

function toRadians(value: number) {
  return (value * Math.PI) / 180;
}

export function getDistanceKm(
  first: DeviceLocationInput,
  second: DeviceLocationInput
) {
  const earthRadiusKm = 6371;

  const deltaLat = toRadians(second.latitude - first.latitude);
  const deltaLon = toRadians(second.longitude - first.longitude);

  const lat1 = toRadians(first.latitude);
  const lat2 = toRadians(second.latitude);

  const a =
    Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2) +
    Math.sin(deltaLon / 2) *
      Math.sin(deltaLon / 2) *
      Math.cos(lat1) *
      Math.cos(lat2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return earthRadiusKm * c;
}

export function findNearestWard(latitude: number, longitude: number) {
  const currentLocation = {
    latitude,
    longitude,
  };

  return [...WARD_LOCATIONS]
    .map((ward) => ({
      ...ward,
      distanceKm: getDistanceKm(currentLocation, {
        latitude: ward.latitude,
        longitude: ward.longitude,
      }),
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm)[0];
}

export function isInsideChennaiReferenceArea(latitude: number, longitude: number) {
  return (
    latitude >= 12.85 &&
    latitude <= 13.2 &&
    longitude >= 80.12 &&
    longitude <= 80.35
  );
}

export function findNearestChennaiWard(latitude: number, longitude: number) {
  if (!isInsideChennaiReferenceArea(latitude, longitude)) {
    return null;
  }

  return findNearestWard(latitude, longitude);
}
