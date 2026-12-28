"use client";

import { useEffect, useState } from "react";
import { useMap } from "react-leaflet";
import L from "leaflet";
import "@maplibre/maplibre-gl-leaflet";
import { useTheme } from "next-themes";
import { MAP_STYLES } from "@/lib/map-config";

function discardUnstartedLayer(map: L.Map, layer: L.MaplibreGL) {
  layer.onRemove = () => {
    layer.getContainer()?.remove();
    return layer;
  };
  map.removeLayer(layer);
}

export function ThemeBaseLayer({ decorative = false }: { decorative?: boolean }) {
  const map = useMap();
  const { resolvedTheme } = useTheme();
  const [unavailable, setUnavailable] = useState(false);
  const style = resolvedTheme === "dark" ? MAP_STYLES.dark : MAP_STYLES.light;

  useEffect(() => {
    const layer = L.maplibreGL({ style });
    try {
      layer.addTo(map);
    } catch (error) {
      console.warn("Mapa base indisponível", error);
      discardUnstartedLayer(map, layer);
      setUnavailable(true);
      return;
    }
    setUnavailable(false);
    return () => {
      map.removeLayer(layer);
    };
  }, [map, style]);

  if (!unavailable || decorative) return null;

  return (
    <p
      role="status"
      className="pointer-events-none absolute bottom-8 right-3 z-[500] max-w-44 rounded-xl bg-card/95 px-3 py-2 text-xs text-muted-foreground shadow-sm"
    >
      Não foi possível desenhar as ruas do mapa neste navegador.
    </p>
  );
}
