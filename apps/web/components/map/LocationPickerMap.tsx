"use client";

import dynamic from "next/dynamic";
import type { PostType } from "@/lib/types";

const LocationPickerMapClient = dynamic(() => import("./LocationPickerMapClient"), {
  ssr: false,
  loading: () => <div className="h-64 w-full animate-pulse rounded-2xl bg-muted" />,
});

interface LocationPickerMapProps {
  latitude?: number;
  longitude?: number;
  postType: PostType;
  onChange: (lat: number, lng: number) => void;
}

export function LocationPickerMap(props: LocationPickerMapProps) {
  return <LocationPickerMapClient {...props} />;
}
