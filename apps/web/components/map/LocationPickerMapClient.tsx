"use client";

import { useEffect, useMemo } from "react";
import { MapContainer, Marker, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "@maplibre/maplibre-gl-leaflet";
import { useTheme } from "next-themes";
import type { PostType } from "@/lib/types";
import { createPinHtml, DEFAULT_MAP_CENTER, MAP_STYLES } from "@/lib/map-config";
import "leaflet/dist/leaflet.css";
import "maplibre-gl/dist/maplibre-gl.css";

interface LocationPickerMapClientProps {
  latitude?: number;
  longitude?: number;
  postType: PostType;
  onChange: (lat: number, lng: number) => void;
}

function ThemeBaseLayer() {
  const map = useMap();
  const { resolvedTheme } = useTheme();
  const style = resolvedTheme === "dark" ? MAP_STYLES.dark : MAP_STYLES.light;

  useEffect(() => {
    const layer = L.maplibreGL({ style });
    layer.addTo(map);
    return () => {
      map.removeLayer(layer);
    };
  }, [map, style]);

  return null;
}

function MapClickHandler({ onChange }: { onChange: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      const wrapped = e.latlng.wrap();
      onChange(Number(wrapped.lat.toFixed(6)), Number(wrapped.lng.toFixed(6)));
    },
  });
  return null;
}

function isValidCoords(latitude?: number, longitude?: number): latitude is number {
  return (
    typeof latitude === "number" &&
    typeof longitude === "number" &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180
  );
}

function RecenterOnCoords({ latitude, longitude }: { latitude?: number; longitude?: number }) {
  const map = useMap();

  useEffect(() => {
    if (!isValidCoords(latitude, longitude)) return;
    map.panTo([latitude, longitude as number], { animate: true });
  }, [map, latitude, longitude]);

  return null;
}

export default function LocationPickerMapClient({
  latitude,
  longitude,
  postType,
  onChange,
}: LocationPickerMapClientProps) {
  const hasCoords = isValidCoords(latitude, longitude);
  const center: [number, number] = hasCoords
    ? [latitude, longitude as number]
    : DEFAULT_MAP_CENTER;

  const icon = useMemo(
    () =>
      L.divIcon({
        html: createPinHtml(postType, true),
        className: "pet-map-marker-wrap",
        iconSize: [40, 40],
        iconAnchor: [20, 20],
      }),
    [postType],
  );

  return (
    <div className="h-64 w-full overflow-hidden rounded-2xl border border-border">
      <MapContainer center={center} zoom={hasCoords ? 15 : 12} className="z-0 h-full w-full">
        <ThemeBaseLayer />
        <MapClickHandler onChange={onChange} />
        <RecenterOnCoords latitude={latitude} longitude={longitude} />
        {hasCoords && <Marker position={[latitude, longitude as number]} icon={icon} />}
      </MapContainer>
    </div>
  );
}
