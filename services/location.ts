import * as Location from "expo-location";
import { LocationData } from "../types";

export const locationService = {
  async requestPermission(): Promise<boolean> {
    const { status } = await Location.requestForegroundPermissionsAsync();
    return status === "granted";
  },

  async capture(): Promise<LocationData | null> {
    try {
      const granted = await this.requestPermission();
      if (!granted) return null;

      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      return {
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
        accuracy: loc.coords.accuracy ?? 0,
        timestamp: new Date(loc.timestamp).toISOString(),
      };
    } catch {
      return null;
    }
  },

  format(loc: LocationData | null): string {
    if (!loc) return "Location unavailable";
    return `${loc.latitude.toFixed(6)}, ${loc.longitude.toFixed(6)} (±${Math.round(loc.accuracy)}m)`;
  },
};
