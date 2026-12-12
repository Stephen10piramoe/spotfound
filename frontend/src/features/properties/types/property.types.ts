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

export type PropertyStatus =
  | "DRAFT"
  | "PENDING_REVIEW"
  | "PUBLISHED"
  | "REJECTED"
  | "RENTED"
  | "ARCHIVED";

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
export type PropertyReviewDecision = "APPROVED" | "REJECTED";

export type PropertyImageStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface PropertyReviewFeedback {
  decision: PropertyReviewDecision;
  comments: string | null;
  reviewedAt: string;
}

export interface PropertyImageReviewFeedback {
  decision: PropertyReviewDecision;
  comments: string | null;
  reviewedAt: string;
}

export interface PropertyImage {
  id: string;
  imageUrl: string;
  altText: string | null;
  displayOrder: number;
  isPrimary: boolean;
  status: PropertyImageStatus;
  reviews: PropertyImageReviewFeedback[];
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
  status: PropertyStatus;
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
  reviews: PropertyReviewFeedback[];
}

export type PropertySortOption =
  | "NEWEST"
  | "OLDEST"
  | "PRICE_LOW_TO_HIGH"
  | "PRICE_HIGH_TO_LOW";

export interface PropertySearchParams {
  keyword?: string;
  locationId?: string;
  propertyType?: PropertyType;
  minRent?: number;
  maxRent?: number;
  rentalPeriod?: RentalPeriod;
  minBedrooms?: number;
  furnished?: boolean;
  sortBy?: PropertySortOption;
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



export type InspectionRequestStatus =
  | "REQUESTED"
  | "ACCEPTED"
  | "DECLINED"
  | "RESCHEDULE_PROPOSED"
  | "CANCELLED"
  | "COMPLETED";

export interface InspectionRequestProperty {
  id: string;
  title: string;
  propertyType?: PropertyType;
  rentalAmount?: string | number;
  currency?: string;
  rentalPeriod?: RentalPeriod | null;
  addressLine?: string | null;
  location?: PropertyLocation;
  images?: PropertyImage[];
}

export interface InspectionRequestPerson {
  id: string;
  firstName: string;
  lastName: string;
  email?: string | null;
  phone?: string | null;
}

export interface InspectionRequest {
  id: string;
  propertyId: string;
  tenantId: string;
  landlordId: string;
  preferredDateTime: string;
  proposedDateTime: string | null;
  status: InspectionRequestStatus;
  tenantMessage: string | null;
  landlordResponse: string | null;
  respondedAt: string | null;
  createdAt: string;
  updatedAt: string;
  property: InspectionRequestProperty;
  tenant?: InspectionRequestPerson;
  landlord?: InspectionRequestPerson;
}

export interface CreateInspectionRequestInput {
  preferredDateTime: string;
  tenantMessage?: string;
}

export interface RespondToInspectionRequestInput {
  status: "ACCEPTED" | "DECLINED" | "RESCHEDULE_PROPOSED";
  proposedDateTime?: string;
  landlordResponse?: string;
}

export interface TenantInspectionResponseInput {
  action: "ACCEPT_PROPOSAL" | "DECLINE_PROPOSAL" | "CANCEL";
  tenantMessage?: string;
}