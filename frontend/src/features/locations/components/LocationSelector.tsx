"use client";

import { useEffect, useRef, useState } from "react";
import {
  getLocations,
  getLocationHierarchy,
  getRegions,
} from "../services/location.service";
import type {
  Location,
  LocationHierarchyItem,
} from "../types/location.types";

interface LocationSelectorProps {
  value?: string;
  onChange: (locationId: string) => void;
  disabled?: boolean;
}

interface LocationLevel {
  parentId: string;
  label: string;
  locations: Location[];
  selectedId: string;
}

function getLocationLabel(type: Location["type"]): string {
  switch (type) {
    case "REGION":
      return "Region";
    case "DISTRICT":
      return "District";
    case "CITY":
      return "City";
    case "MUNICIPALITY":
      return "Municipality";
    case "TOWN":
      return "Town";
    case "NEIGHBOURHOOD":
      return "Neighbourhood";
    default:
      return "Location";
  }
}

function getLevelLabel(locations: Location[]): string {
  const labels = Array.from(
    new Set(locations.map((location) => getLocationLabel(location.type))),
  );

  return labels.join(" / ");
}

export default function LocationSelector({
  value = "",
  onChange,
  disabled = false,
}: LocationSelectorProps) {
  const [regions, setRegions] = useState<Location[]>([]);
  const [selectedRegion, setSelectedRegion] = useState("");
  const [levels, setLevels] = useState<LocationLevel[]>([]);
  const [loadingRegions, setLoadingRegions] = useState(true);
  const [loadingHierarchy, setLoadingHierarchy] = useState(false);
  const [error, setError] = useState("");

  const requestVersion = useRef(0);
  const lastEmittedValue = useRef<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadRegions() {
      try {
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

    async function restoreLocationHierarchy() {
      if (loadingRegions) {
        return;
      }

      if (lastEmittedValue.current === value) {
        lastEmittedValue.current = null;
        return;
      }

      const currentRequest = ++requestVersion.current;

      if (!value) {
        setSelectedRegion("");
        setLevels([]);
        setLoadingHierarchy(false);
        setError("");
        return;
      }

      setLoadingHierarchy(true);
      setError("");

      try {
        const hierarchy: LocationHierarchyItem[] =
          await getLocationHierarchy(value);

        if (!active || currentRequest !== requestVersion.current) {
          return;
        }

        const region = hierarchy.find(
          (location) => location.type === "REGION",
        );

        if (!region) {
          throw new Error("Selected location has no region.");
        }

        const childrenByParent = await Promise.all(
          hierarchy.map((location) =>
            getLocations({ parentId: location.id }),
          ),
        );

        if (!active || currentRequest !== requestVersion.current) {
          return;
        }

        const nextLevels: LocationLevel[] = [];

        hierarchy.forEach((parent, index) => {
          const children = childrenByParent[index];
          const selectedChild = hierarchy[index + 1];

          if (children.length > 0) {
            nextLevels.push({
              parentId: parent.id,
              label: getLevelLabel(children),
              locations: children,
              selectedId: selectedChild?.id ?? "",
            });
          }
        });

        setSelectedRegion(region.id);
        setLevels(nextLevels);
      } catch {
        if (active && currentRequest === requestVersion.current) {
          setError("Unable to load the selected location hierarchy.");
          setLevels([]);
        }
      } finally {
        if (active && currentRequest === requestVersion.current) {
          setLoadingHierarchy(false);
        }
      }
    }

    void restoreLocationHierarchy();

    return () => {
      active = false;
    };
  }, [value, loadingRegions]);

  async function handleRegionChange(regionId: string) {
    const currentRequest = ++requestVersion.current;

    lastEmittedValue.current = regionId;

    setSelectedRegion(regionId);
    setLevels([]);
    setError("");

    onChange(regionId);

    if (!regionId) {
      setLoadingHierarchy(false);
      return;
    }

    setLoadingHierarchy(true);

    try {
      const children = await getLocations({
        parentId: regionId,
      });

      if (currentRequest !== requestVersion.current) {
        return;
      }

      if (children.length > 0) {
        setLevels([
          {
            parentId: regionId,
            label: getLevelLabel(children),
            locations: children,
            selectedId: "",
          },
        ]);
      }
    } catch {
      if (currentRequest === requestVersion.current) {
        setError("Unable to load locations. Please try again.");
      }
    } finally {
      if (currentRequest === requestVersion.current) {
        setLoadingHierarchy(false);
      }
    }
  }

  async function handleLocationChange(
    levelIndex: number,
    locationId: string,
  ) {
    const selectedLevel = levels[levelIndex];

    if (!selectedLevel) {
      return;
    }

    const currentRequest = ++requestVersion.current;
    const nextLocationId = locationId || selectedLevel.parentId;

    lastEmittedValue.current = nextLocationId;

    setError("");

    const updatedLevels = levels.slice(0, levelIndex + 1);

    updatedLevels[levelIndex] = {
      ...selectedLevel,
      selectedId: locationId,
    };

    setLevels(updatedLevels);
    onChange(nextLocationId);

    if (!locationId) {
      setLoadingHierarchy(false);
      return;
    }

    setLoadingHierarchy(true);

    try {
      const children = await getLocations({
        parentId: locationId,
      });

      if (currentRequest !== requestVersion.current) {
        return;
      }

      if (children.length > 0) {
        setLevels((currentLevels) => {
          if (currentRequest !== requestVersion.current) {
            return currentLevels;
          }

          return [
            ...updatedLevels,
            {
              parentId: locationId,
              label: getLevelLabel(children),
              locations: children,
              selectedId: "",
            },
          ];
        });
      }
    } catch {
      if (currentRequest === requestVersion.current) {
        setError("Unable to load child locations. Please try again.");
      }
    } finally {
      if (currentRequest === requestVersion.current) {
        setLoadingHierarchy(false);
      }
    }
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="grid gap-2">
        <label
          htmlFor="property-region"
          className="text-sm font-semibold text-slate-700"
        >
          Region
        </label>

        <select
          id="property-region"
          value={selectedRegion}
          onChange={(event) =>
            void handleRegionChange(event.target.value)
          }
          disabled={disabled || loadingRegions}
          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 shadow-sm outline-none transition-all duration-200 hover:border-slate-300 focus:border-teal-600 focus:ring-4 focus:ring-teal-50 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400"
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

      {levels.map((level, index) => (
        <div className="grid gap-2" key={level.parentId}>
          <label
            htmlFor={`property-location-${index}`}
            className="text-sm font-semibold text-slate-700"
          >
            {level.label}
          </label>

          <select
            id={`property-location-${index}`}
            value={level.selectedId}
            onChange={(event) =>
              void handleLocationChange(index, event.target.value)
            }
            disabled={disabled || loadingHierarchy}
            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 shadow-sm outline-none transition-all duration-200 hover:border-slate-300 focus:border-teal-600 focus:ring-4 focus:ring-teal-50 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400"
          >
            <option value="">
              {`Select ${level.label.toLowerCase()}`}
            </option>

            {level.locations.map((location) => (
              <option key={location.id} value={location.id}>
                {location.name}
              </option>
            ))}
          </select>
        </div>
      ))}

      {error && (
        <p className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700 sm:col-span-2" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

