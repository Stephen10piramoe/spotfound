export type LocationType =
  | "REGION"
  | "DISTRICT"
  | "CITY"
  | "MUNICIPALITY"
  | "TOWN"
  | "NEIGHBOURHOOD";

export interface Location {
  id: string;
  name: string;
  type: LocationType;
  parentId: string | null;
  _count?: {
    children: number;
    properties: number;
  };
}

export interface LocationHierarchyItem {
  id: string;
  name: string;
  type: LocationType;
}

export interface LocationDetails extends Location {
  parent?: Location | null;
  children?: Location[];
}