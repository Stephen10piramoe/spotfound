"use client";

import { useEffect, useState } from "react";
import {
  getLocations,
  getRegions,
} from "../services/location.service";
import type { Location } from "../types/location.types";

interface LocationSelectorProps {
  value?: string;
  onChange: (locationId: string) => void;
  disabled?: boolean;
}

export default function LocationSelector({
  value = "",
  onChange,
  disabled = false,
}: LocationSelectorProps) {
  const [regions, setRegions] = useState<Location[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [selectedRegion, setSelectedRegion] = useState("");
  const [selectedLocation, setSelectedLocation] = useState(value);

  const [loadingRegions, setLoadingRegions] = useState(true);
  const [loadingLocations, setLoadingLocations] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadRegions() {
      try {
        setError("");

        const data = await getRegions();

        if (active) {
          setRegions(data);
        }
      } catch {
        if (active) {
          setError("Unable to load regions. Please try again.");
        }
      } finally {
        if (active) {
          setLoadingRegions(false);
        }
      }
    }

    void loadRegions();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function loadLocations() {
      if (!selectedRegion) {
        setLocations([]);
        return;
      }

      try {
        setLoadingLocations(true);
        setError("");

        const data = await getLocations({
          parentId: selectedRegion,
        });

        if (active) {
          setLocations(data);
        }
      } catch {
        if (active) {
          setError("Unable to load locations. Please try again.");
        }
      } finally {
        if (active) {
          setLoadingLocations(false);
        }
      }
    }

    void loadLocations();

    return () => {
      active = false;
    };
  }, [selectedRegion]);

  useEffect(() => {
    setSelectedLocation(value);
  }, [value]);

  function handleRegionChange(regionId: string) {
    setSelectedRegion(regionId);
    setSelectedLocation("");
    onChange("");
  }

  function handleLocationChange(locationId: string) {
    setSelectedLocation(locationId);
    onChange(locationId);
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="grid gap-2">
        <label
          htmlFor="property-region"
          className="text-sm font-medium text-gray-700"
        >
          Region
        </label>

        <select
          id="property-region"
          value={selectedRegion}
          onChange={(event) => handleRegionChange(event.target.value)}
          disabled={disabled || loadingRegions}
          className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-gray-100"
        >
          <option value="">
            {loadingRegions ? "Loading regions..." : "Select region"}
          </option>

          {regions.map((region) => (
            <option key={region.id} value={region.id}>
              {region.name}
            </option>
          ))}
        </select>
      </div>

      <div className="grid gap-2">
        <label
          htmlFor="property-location"
          className="text-sm font-medium text-gray-700"
        >
          District, city or municipality
        </label>

        <select
          id="property-location"
          value={selectedLocation}
          onChange={(event) => handleLocationChange(event.target.value)}
          disabled={
            disabled ||
            !selectedRegion ||
            loadingLocations ||
            locations.length === 0
          }
          className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-gray-100"
        >
          <option value="">
            {!selectedRegion
              ? "Select a region first"
              : loadingLocations
                ? "Loading locations..."
                : "Select district, city or municipality"}
          </option>

          {locations.map((location) => (
            <option key={location.id} value={location.id}>
              {location.name} ({location.type.toLowerCase()})
            </option>
          ))}
        </select>
      </div>

      {error && (
        <p className="text-sm text-red-600 sm:col-span-2" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}