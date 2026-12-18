"use client";

import { useEffect } from "react";
import Link from "next/link";
import L from "leaflet";
import {
  Circle,
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";

import type { Property } from "@/features/properties/types/property.types";

interface PropertyExploreMapProps {
  properties: Property[];
  selectedPropertyId: string | null;
  onSelectProperty: (propertyId: string) => void;
  onMapClick?: (latitude: number, longitude: number) => void;
  searchCenter?: {
    latitude: number;
    longitude: number;
  } | null;
  radiusKm?: number;
}

const DEFAULT_CENTER: [number, number] = [0.3556, 32.7520];

function formatRent(property: Property) {
  return new Intl.NumberFormat("en-UG", {
    style: "currency",
    currency: property.currency || "UGX",
    maximumFractionDigits: 0,
  }).format(Number(property.rentalAmount));
}

function hasCoordinates(property: Property) {
  return (
    property.latitude !== null &&
    property.latitude !== undefined &&
    property.longitude !== null &&
    property.longitude !== undefined &&
    Number.isFinite(Number(property.latitude)) &&
    Number.isFinite(Number(property.longitude))
  );
}

function createPriceIcon(property: Property, selected: boolean) {
  const amount = new Intl.NumberFormat("en-UG", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(Number(property.rentalAmount));

  return L.divIcon({
    className: "",
    html: `
      <div style="
        background: ${selected ? "#0F766E" : "#FFFFFF"};
        color: ${selected ? "#FFFFFF" : "#0F766E"};
        border: 2px solid #0F766E;
        border-radius: 999px;
        padding: 7px 11px;
        font-size: 12px;
        font-weight: 700;
        white-space: nowrap;
        box-shadow: 0 3px 10px rgba(15, 23, 42, 0.18);
      ">
        ${amount}
      </div>
    `,
    iconSize: [0, 0],
    iconAnchor: [35, 17],
  });
}

function MapClickHandler({
  onMapClick,
}: {
  onMapClick?: (latitude: number, longitude: number) => void;
}) {
  useMapEvents({
    click(event) {
      onMapClick?.(event.latlng.lat, event.latlng.lng);
    },
  });

  return null;
}

function MapController({
  properties,
  selectedPropertyId,
  searchCenter,
}: {
  properties: Property[];
  selectedPropertyId: string | null;
  searchCenter?: {
    latitude: number;
    longitude: number;
  } | null;
}) {
  const map = useMap();

  useEffect(() => {
    if (searchCenter) {
      map.flyTo(
        [searchCenter.latitude, searchCenter.longitude],
        13,
        { duration: 0.8 },
      );
      return;
    }

    const coordinates = properties
      .filter(hasCoordinates)
      .map(
        (property) =>
          [
            Number(property.latitude),
            Number(property.longitude),
          ] as [number, number],
      );

    if (selectedPropertyId) {
      const selected = properties.find(
        (property) => property.id === selectedPropertyId,
      );

      if (selected && hasCoordinates(selected)) {
        map.flyTo(
          [
            Number(selected.latitude),
            Number(selected.longitude),
          ],
          16,
          { duration: 0.8 },
        );
        return;
      }
    }

    if (coordinates.length === 1) {
      map.setView(coordinates[0], 15);
    } else if (coordinates.length > 1) {
      map.fitBounds(coordinates, {
        padding: [45, 45],
        maxZoom: 15,
      });
    }
  }, [map, properties, selectedPropertyId, searchCenter]);

  return null;
}

export default function PropertyExploreMap({
  properties,
  selectedPropertyId,
  onSelectProperty,
  onMapClick,
  searchCenter = null,
  radiusKm = 10,
}: PropertyExploreMapProps) {
  const mappedProperties = properties.filter(hasCoordinates);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="absolute left-4 top-4 z-[500] rounded-lg bg-white/95 px-3 py-2 text-xs font-semibold text-slate-700 shadow">
        {mappedProperties.length} mapped properties
      </div>

      {onMapClick && (
        <div className="absolute right-4 top-4 z-[500] max-w-[190px] rounded-lg bg-white/95 px-3 py-2 text-right text-xs font-medium text-slate-600 shadow">
          Tap anywhere on the map to search that area
        </div>
      )}

      <MapContainer
        center={DEFAULT_CENTER}
        zoom={12}
        scrollWheelZoom
        className="h-[420px] w-full sm:h-[540px] lg:h-[640px]"
        style={{ zIndex: 0 }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; CARTO'
          url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
        />

        <MapController
          properties={properties}
          selectedPropertyId={selectedPropertyId}
          searchCenter={searchCenter}
        />

        <MapClickHandler onMapClick={onMapClick} />

        {searchCenter && (
          <>
            <Circle
              center={[searchCenter.latitude, searchCenter.longitude]}
              radius={radiusKm * 1000}
              pathOptions={{
                color: "#0F766E",
                fillColor: "#0F766E",
                fillOpacity: 0.08,
                weight: 2,
              }}
            />
            <Marker
              position={[searchCenter.latitude, searchCenter.longitude]}
            >
              <Popup>
                <p className="text-sm font-semibold text-teal-800">
                  Selected search area
                </p>
                <p className="text-xs text-slate-600">
                  Searching within {radiusKm} km
                </p>
              </Popup>
            </Marker>
          </>
        )}

        {mappedProperties.map((property) => {
          const selected = property.id === selectedPropertyId;

          return (
            <Marker
              key={property.id}
              position={[
                Number(property.latitude),
                Number(property.longitude),
              ]}
              icon={createPriceIcon(property, selected)}
              eventHandlers={{
                click: () => onSelectProperty(property.id),
              }}
            >
              <Popup>
                <div className="w-56 space-y-2">
                  <p className="font-semibold text-slate-900">
                    {property.title}
                  </p>

                  <p className="text-sm font-bold text-teal-700">
                    {formatRent(property)}
                  </p>

                  <p className="text-xs text-slate-500">
                    {property.location.name}
                  </p>

                  <Link
                    href={`/properties/${encodeURIComponent(property.id)}`}
                    className="inline-block rounded-lg bg-teal-700 px-3 py-2 text-xs font-semibold text-white"
                  >
                    View property
                  </Link>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>

      {mappedProperties.length === 0 && !searchCenter && (
        <div className="absolute bottom-5 left-1/2 z-[500] w-[90%] max-w-md -translate-x-1/2 rounded-xl border border-slate-200 bg-white p-4 text-center shadow-lg">
          <p className="text-sm font-semibold text-slate-800">
            No exact property locations available yet
          </p>

          <p className="mt-1 text-xs text-slate-500">
            Properties will appear on the map when their owners provide map coordinates.
          </p>
        </div>
      )}
    </div>
  );
}

