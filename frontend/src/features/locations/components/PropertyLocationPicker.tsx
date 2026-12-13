"use client";

import { useEffect, useState } from "react";
import L from "leaflet";
import {
  MapContainer,
  Marker,
  TileLayer,
  useMapEvents,
} from "react-leaflet";

type PropertyLocationPickerProps = {
  latitude: number | null;
  longitude: number | null;
  onChange: (latitude: number, longitude: number) => void;
};

const defaultCenter: [number, number] = [0.3556, 32.7520];

const markerIcon = L.icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

function LocationClickHandler({
  onChange,
}: {
  onChange: (latitude: number, longitude: number) => void;
}) {
  useMapEvents({
    click(event) {
      onChange(event.latlng.lat, event.latlng.lng);
    },
  });

  return null;
}

export default function PropertyLocationPicker({
  latitude,
  longitude,
  onChange,
}: PropertyLocationPickerProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="flex h-[350px] items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-500">
        Loading location map...
      </div>
    );
  }

  const hasCoordinates =
    latitude !== null &&
    longitude !== null &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude);

  const center: [number, number] = hasCoordinates
    ? [latitude, longitude]
    : defaultCenter;

  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-xl border border-slate-200">
        <MapContainer
          center={center}
          zoom={hasCoordinates ? 16 : 12}
          scrollWheelZoom
          className="h-[350px] w-full"
          style={{ zIndex: 0 }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; CARTO'
            url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
          />

          <LocationClickHandler onChange={onChange} />

          {hasCoordinates && (
            <Marker
              position={[latitude, longitude]}
              icon={markerIcon}
            />
          )}
        </MapContainer>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">
          {hasCoordinates
            ? `Selected: ${latitude.toFixed(7)}, ${longitude.toFixed(7)}`
            : "No exact location selected yet."}
        </p>

        {hasCoordinates && (
          <button
            type="button"
            onClick={() => onChange(Number.NaN, Number.NaN)}
            className="text-sm font-semibold text-red-600 hover:text-red-700"
          >
            Clear selected location
          </button>
        )}
      </div>
    </div>
  );
}
