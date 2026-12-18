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
  addressLine?: string | null;
  latitude?: string | number | null;
  longitude?: string | number | null;
  distanceKm?: number;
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
  latitude?: number;
  longitude?: number;
  radiusKm?: number;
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
  latitude?: number | null;
  longitude?: number | null;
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
export type RentalDealStatus =
  | "PENDING_CONFIRMATION"
  | "CONFIRMED"
  | "CANCELLED"
  | "DISPUTED"
  | "RESOLVED";

export type RentalDealResolution =
  | "UPHOLD_DEAL"
  | "CANCEL_DEAL";

export type CommissionStatus =
  | "PENDING"
  | "PAID"
  | "WAIVED";

export interface CommissionRecord {
  id: string;
  rentalDealId: string;
  rentalAmount: string | number;
  commissionRate: string | number;
  commissionAmount: string | number;
  currency: string;
  status: CommissionStatus;
  paymentReference: string | null;
  paidAt: string | null;
  waivedAt: string | null;
  waiverReason: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RentalDealHistoryEntry {
  id: string;
  rentalDealId: string;
  actorId: string;
  previousStatus: RentalDealStatus | null;
  newStatus: RentalDealStatus;
  action: string;
  description: string | null;
  createdAt: string;
  actor: InspectionRequestPerson;
}

export interface RentalDeal {
  id: string;
  propertyId: string;
  inspectionRequestId: string;
  tenantId: string;
  landlordId: string;
  agreedRentalAmount: string | number;
  currency: string;
  rentalPeriod: RentalPeriod;
  status: RentalDealStatus;
  tenantConfirmedAt: string | null;
  landlordConfirmedAt: string | null;
  confirmedAt: string | null;
  cancellationReason: string | null;
  disputeReason: string | null;
  disputeResolution?: RentalDealResolution | null;
  disputeResolutionReason?: string | null;
  disputeResolvedAt?: string | null;
  disputeResolvedById?: string | null;
  disputeResolvedBy?: InspectionRequestPerson | null;
  createdAt: string;
  updatedAt: string;
  property: InspectionRequestProperty & {
    status?: PropertyStatus;
  };
  tenant?: InspectionRequestPerson;
  landlord?: InspectionRequestPerson;
  inspectionRequest?: {
    id: string;
    preferredDateTime: string;
    status: InspectionRequestStatus;
  };
  commission?: CommissionRecord | null;
  history?: RentalDealHistoryEntry[];
}

export interface CreateRentalDealInput {
  agreedRentalAmount: number;
  rentalPeriod: RentalPeriod;
}

export interface ConfirmRentalDealInput {
  confirmationMessage?: string;
}

export interface UpdateRentalDealStatusInput {
  status: "CANCELLED" | "DISPUTED";
  reason: string;
}



