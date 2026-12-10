export type PropertyType =
  | "ROOM"
  | "SELF_CONTAINED"
  | "APARTMENT"
  | "HOUSE"
  | "FURNISHED_APARTMENT"
  | "HOSTEL"
  | "COMMERCIAL";

export type RentalPeriod =
  | "DAILY"
  | "WEEKLY"
  | "MONTHLY"
  | "YEARLY";

export interface PropertyLocation {
  id: string;
  name: string;
  type:
    | "REGION"
    | "DISTRICT"
    | "CITY"
    | "MUNICIPALITY"
    | "TOWN"
    | "NEIGHBOURHOOD";
  parentId: string | null;
}

export interface CloudinaryUploadSignature {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  publicId: string;
  signature: string;
  uploadUrl: string;
}
export interface PropertyImage {
  id: string;
  imageUrl: string;
  altText: string | null;
  displayOrder: number;
  isPrimary: boolean;
}

export interface PropertyAmenity {
  amenity: {
    id: string;
    name: string;
    description: string | null;
  };
}

export interface Property {
  id: string;
  title: string;
  description: string;
  propertyType: PropertyType;
  rentalAmount: string | number;
  currency: string;
  rentalPeriod: RentalPeriod | null;
  bedrooms: number | null;
  bathrooms: number | null;
  toilets: number | null;
  furnished: boolean;
  areaSqm: string | number | null;
  availableFrom: string | null;
  publishedAt: string | null;
  createdAt: string;
  location: PropertyLocation;
  images: PropertyImage[];
  amenities: PropertyAmenity[];
}

export interface PropertySearchParams {
  keyword?: string;
  locationId?: string;
  propertyType?: PropertyType;
  minRent?: number;
  maxRent?: number;
  rentalPeriod?: RentalPeriod;
  minBedrooms?: number;
  furnished?: boolean;
  page?: number;
  limit?: number;
}

export interface PropertyPagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PropertySearchResponse {
  data: Property[];
  pagination: PropertyPagination;
}

// Data accepted when creating a landlord property draft.
export interface CreatePropertyInput {
  title: string;
  description: string;
  propertyType: PropertyType;
  locationId: string;
  rentalAmount: number;
  rentalPeriod?: RentalPeriod;
  bedrooms?: number;
  bathrooms?: number;
  toilets?: number;
  furnished?: boolean;
  areaSqm?: number;
  addressLine?: string;
  availableFrom?: string;
}
