"use client";

import { useEffect, useMemo, useState } from "react";
import L from "leaflet";
import {
  MapContainer,
  Marker,
  TileLayer,
  useMap,
} from "react-leaflet";

import type { Property } from "../types/property.types";

interface PropertyMapViewProps {
  properties: Property[];
}

function getCoordinates(property: Property): [number, number] | null {
  const latitude = Number(property.latitude);
  const longitude = Number(property.longitude);

  if (
    property.latitude === null ||
    property.latitude === undefined ||
    property.longitude === null ||
    property.longitude === undefined ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    return null;
  }

  return [latitude, longitude];
}

function formatPrice(property: Property): string {
  const amount = Number(property.rentalAmount);

  if (!Number.isFinite(amount)) return "View price";

  return new Intl.NumberFormat("en-UG", {
    style: "currency",
    currency: property.currency || "UGX",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(amount);
}

function MapFocus({
  property,
}: {
  property: Property | null;
}) {
  const map = useMap();

  useEffect(() => {
    if (!property) return;

    const coordinates = getCoordinates(property);

    if (coordinates) {
      map.flyTo(coordinates, 16, {
        duration: 0.8,
      });
    }
  }, [map, property]);

  return null;
}

function createPriceIcon(
  property: Property,
  selected: boolean,
) {
  const price = formatPrice(property);

  return L.divIcon({
    className: "spotfound-price-marker",
    html: `
      <div class="${
        selected
          ? "bg-teal-800 text-white ring-4 ring-teal-200"
          : "bg-white text-slate-900"
      } whitespace-nowrap rounded-full border border-slate-200 px-3 py-2 text-xs font-bold shadow-lg">
        ${price}
      </div>
    `,
    iconSize: [110, 38],
    iconAnchor: [55, 19],
  });
}

export default function PropertyMapView({
  properties,
}: PropertyMapViewProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const mappedProperties = useMemo(
    () =>
      properties
        .map((property) => ({
          property,
          coordinates: getCoordinates(property),
        }))
        .filter(
          (
            item,
          ): item is {
            property: Property;
            coordinates: [number, number];
          } => item.coordinates !== null,
        ),
    [properties],
  );

  const selectedProperty =
    mappedProperties.find(
      (item) => item.property.id === selectedId,
    )?.property ?? null;

  useEffect(() => {
    if (
      selectedId &&
      !mappedProperties.some(
        (item) => item.property.id === selectedId,
      )
    ) {
      setSelectedId(null);
    }
  }, [mappedProperties, selectedId]);

  return (
    <div className="relative isolate h-[560px] w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-sm">
      <MapContainer
        center={[0.3556, 32.7520]}
        zoom={12}
        scrollWheelZoom
        className="h-full w-full"
        style={{ zIndex: 0 }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; CARTO'
          url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
        />

        <MapFocus property={selectedProperty} />

        {mappedProperties.map(({ property, coordinates }) => (
          <Marker
            key={property.id}
            position={coordinates}
            icon={createPriceIcon(
              property,
              selectedId === property.id,
            )}
            eventHandlers={{
              click: () => setSelectedId(property.id),
            }}
          />
        ))}
      </MapContainer>

      <div className="absolute left-4 top-4 z-[500] rounded-xl border border-slate-200 bg-white/95 px-4 py-3 shadow-md backdrop-blur">
        <p className="text-sm font-bold text-slate-900">
          Explore properties
        </p>
        <p className="mt-1 text-xs text-slate-500">
          {mappedProperties.length} mapped{" "}
          {mappedProperties.length === 1 ? "property" : "properties"}
        </p>
      </div>

      {mappedProperties.length === 0 && (
        <div className="absolute inset-x-4 bottom-4 z-[500] rounded-xl border border-slate-200 bg-white p-4 shadow-lg">
          <p className="text-sm font-semibold text-slate-900">
            No mapped properties yet
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Properties with saved map coordinates will appear here.
          </p>
        </div>
      )}

      {selectedProperty && (
        <div className="absolute bottom-4 left-4 right-4 z-[500] max-w-md rounded-2xl border border-slate-200 bg-white p-4 shadow-xl sm:left-auto sm:right-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wide text-teal-700">
                Selected property
              </p>
              <h3 className="mt-1 truncate font-bold text-slate-900">
                {selectedProperty.title}
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                {selectedProperty.location.name}
              </p>
              <p className="mt-2 text-lg font-extrabold text-teal-800">
                {formatPrice(selectedProperty)}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setSelectedId(null)}
              aria-label="Close property preview"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200"
            >
              ×
            </button>
          </div>

          <a
            href={`/properties/${encodeURIComponent(selectedProperty.id)}`}
            className="mt-3 block rounded-lg bg-teal-700 px-4 py-2.5 text-center text-sm font-semibold text-white transition hover:bg-teal-800"
          >
            View property details
          </a>
        </div>
      )}
    </div>
  );
}
