export type PropertyImageStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED";

export interface ModerationProperty {
  id: string;
  title: string;
  status: string;
  landlordId: string;
}

export interface ImageUploader {
  id: string;
  firstName: string;
  lastName: string;
  email: string | null;
}

export interface PendingPropertyImage {
  id: string;
  propertyId: string;
  uploadedById: string | null;
  imageUrl: string;
  storageKey: string | null;
  altText: string | null;
  displayOrder: number;
  isPrimary: boolean;
  status: PropertyImageStatus;
  createdAt: string;
  property: ModerationProperty;
  uploadedBy: ImageUploader | null;
}

export interface RejectPropertyImageRequest {
  comments: string;
}

export type PropertyStatus =
  | "DRAFT"
  | "PENDING_REVIEW"
  | "PUBLISHED"
  | "REJECTED"
  | "RENTED"
  | "ARCHIVED";

export type PropertyReviewDecision = "APPROVED" | "REJECTED";

export interface PropertyLocation {
  id: string;
  name: string;
  type: string;
  parentId: string | null;
}

export interface PropertyAmenity {
  propertyId: string;
  amenityId: string;
  amenity: {
    id: string;
    name: string;
    description: string | null;
  };
}

export interface PendingProperty {
  id: string;
  landlordId: string;
  locationId: string;
  title: string;
  description: string;
  propertyType: string;
  status: PropertyStatus;
  rentalAmount: number | string;
  currency: string;
  rentalPeriod: string;
  bedrooms: number;
  bathrooms: number;
  toilets: number;
  furnished: boolean;
  areaSqm: number | string | null;
  addressLine: string | null;
  latitude: number | string | null;
  longitude: number | string | null;
  availableFrom: string | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  location: PropertyLocation;
  images: PropertyReviewImage[];
  amenities: PropertyAmenity[];
}

export interface RejectPropertyRequest {
  comments: string;
}

export interface PropertyReview {
  id: string;
  propertyId: string;
  reviewerId: string;
  decision: PropertyReviewDecision;
  comments: string | null;
  reviewedAt: string;
  reviewer: ImageUploader;
}

export interface PropertyReviewHistory {
  property: {
    id: string;
    title: string;
  };
  reviews: PropertyReview[];
}

export interface PropertyModerationResult {
  id: string;
  title: string;
  status: PropertyStatus;
  location: PropertyLocation;
}

export interface PropertyReviewImage {
  id: string;
  propertyId: string;
  uploadedById: string | null;
  imageUrl: string;
  storageKey: string | null;
  altText: string | null;
  displayOrder: number;
  isPrimary: boolean;
  status: PropertyImageStatus;
  createdAt: string;
}


// ADMINISTRATION DASHBOARD

export interface AdministrationDashboardStats {
  users: {
    total: number;
    landlords: number;
    tenants: number;
  };
  properties: {
    total: number;
    draft: number;
    pendingReview: number;
    published: number;
    rejected: number;
    rented: number;
    archived: number;
  };
  images: {
    pending: number;
  };
  moderation: {
    propertyReviews: number;
    imageReviews: number;
    totalReviews: number;
  };
}

// USER MANAGEMENT

export type AccountStatus =
  | "PENDING"
  | "ACTIVE"
  | "SUSPENDED"
  | "DEACTIVATED";

export type AdministrationUserRole =
  | "ADMINISTRATOR"
  | "LANDLORD"
  | "TENANT";

export interface AdministrationUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  status: AccountStatus;
  emailVerified: boolean;
  phoneVerified: boolean;
  createdAt: string;
  updatedAt: string;
  roles: {
    assignedAt: string;
    role: {
      name: AdministrationUserRole;
    };
  }[];
}

export interface AdministrationUsersResponse {
  data: AdministrationUser[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface AdministrationUsersQuery {
  keyword?: string;
  role?: AdministrationUserRole;
  status?: AccountStatus;
  page?: number;
  limit?: number;
}


export interface UpdateAccountStatusRequest {
  status: AccountStatus;
  reason?: string;
}

export interface UpdateAccountStatusResult {
  id: string;
  firstName: string;
  lastName: string;
  email: string | null;
  status: AccountStatus;
  updatedAt: string;
}

export interface AccountStatusHistoryEntry {
  id: string;
  previousStatus: AccountStatus;
  newStatus: AccountStatus;
  reason: string | null;
  changedAt: string;
  user: {
    id: string;
    firstName: string;
    lastName: string;
    email: string | null;
  };
  administrator: {
    id: string;
    firstName: string;
    lastName: string;
    email: string | null;
  };
}




// COMMISSION SETTINGS

export interface CommissionSettingsAdministrator {
  id: string;
  firstName: string;
  lastName: string;
  email: string | null;
}

export interface CommissionSettings {
  id: string;
  commissionRate: number | string;
  isEnabled: boolean;
  currency: string;
  minimumCommission: number | string;
  maximumCommission: number | string | null;
  updatedById: string | null;
  createdAt: string;
  updatedAt: string;
  updatedBy: CommissionSettingsAdministrator | null;
}

export interface UpdateCommissionSettingsRequest {
  commissionRate: number;
  isEnabled: boolean;
  currency: string;
  minimumCommission: number;
  maximumCommission: number | null;
}


// COMMISSION RECORD MANAGEMENT

export type AdministrationCommissionStatus =
  | "PENDING"
  | "PAID"
  | "WAIVED";

export interface AdministrationCommissionParty {
  id: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone?: string | null;
}

export interface AdministrationCommissionRentalDeal {
  id: string;
  agreedRentalAmount: number | string;
  currency: string;
  rentalPeriod: string;
  status: string;
  property: {
    id: string;
    title: string;
    addressLine: string | null;
  };
  tenant: AdministrationCommissionParty;
  landlord: AdministrationCommissionParty;
}

export interface AdministrationCommission {
  id: string;
  rentalDealId: string;
  rentalAmount: number | string;
  commissionRate: number | string;
  commissionAmount: number | string;
  currency: string;
  status: AdministrationCommissionStatus;
  paymentReference: string | null;
  paidAt: string | null;
  waivedAt: string | null;
  waiverReason: string | null;
  paidBy?: AdministrationCommissionParty | null;
  waivedBy?: AdministrationCommissionParty | null;
  createdAt: string;
  updatedAt: string;
  rentalDeal: AdministrationCommissionRentalDeal;
}

export interface AdministrationCommissionsQuery {
  status?: AdministrationCommissionStatus;
  keyword?: string;
  page?: number;
  limit?: number;
}

export interface AdministrationCommissionsResponse {
  data: AdministrationCommission[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface MarkCommissionPaidRequest {
  paymentReference: string;
}

export interface WaiveCommissionRequest {
  reason: string;
}
// ADMINISTRATOR RENTAL-DEAL MANAGEMENT

export type AdministrationRentalDealStatus =
  | "PENDING_CONFIRMATION"
  | "CONFIRMED"
  | "CANCELLED"
  | "DISPUTED"
  | "RESOLVED";

export type AdministrationRentalDealResolution =
  | "UPHOLD_DEAL"
  | "CANCEL_DEAL";

export interface AdministrationRentalDealPerson {
  id: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
}

export interface AdministrationRentalDealProperty {
  id: string;
  title: string;
  addressLine: string | null;
  status: PropertyStatus;
  rentalAmount: number | string;
  currency: string;
  rentalPeriod: string;
}

export interface AdministrationRentalDealInspection {
  id: string;
  preferredDateTime: string;
  status: string;
}

export interface AdministrationRentalDealHistory {
  id: string;
  rentalDealId: string;
  actorId: string;
  previousStatus: AdministrationRentalDealStatus | null;
  newStatus: AdministrationRentalDealStatus;
  action: string;
  description: string | null;
  createdAt: string;
  actor: {
    id: string;
    firstName: string;
    lastName: string;
  };
}

export interface AdministrationRentalDeal {
  id: string;
  propertyId: string;
  inspectionRequestId: string;
  tenantId: string;
  landlordId: string;
  agreedRentalAmount: number | string;
  currency: string;
  rentalPeriod: string;
  status: AdministrationRentalDealStatus;
  tenantConfirmedAt: string | null;
  landlordConfirmedAt: string | null;
  confirmedAt: string | null;
  cancellationReason: string | null;
  disputeReason: string | null;
  disputeResolution: AdministrationRentalDealResolution | null;
  disputeResolutionReason: string | null;
  disputeResolvedAt: string | null;
  disputeResolvedById: string | null;
  createdAt: string;
  updatedAt: string;
  property: AdministrationRentalDealProperty;
  tenant: AdministrationRentalDealPerson;
  landlord: AdministrationRentalDealPerson;
  inspectionRequest: AdministrationRentalDealInspection;
  commission: AdministrationCommission | null;
  disputeResolvedBy: AdministrationRentalDealPerson | null;
  history: AdministrationRentalDealHistory[];
}

export interface AdministrationRentalDealsQuery {
  status?: AdministrationRentalDealStatus;
  keyword?: string;
  page?: number;
  limit?: number;
}

export interface AdministrationRentalDealsResponse {
  data: AdministrationRentalDeal[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ResolveRentalDisputeRequest {
  resolution: AdministrationRentalDealResolution;
  reason: string;
}
 // ADMINISTRATOR INSPECTION MANAGEMENT

export type AdministrationInspectionRequestStatus =
  | "REQUESTED"
  | "ACCEPTED"
  | "DECLINED"
  | "RESCHEDULE_PROPOSED"
  | "CANCELLED"
  | "COMPLETED";

export interface AdministrationInspectionRentalDeal {
  id: string;
  status: AdministrationRentalDealStatus;
  rentalAmount: number | string;
  currency: string;
  rentalPeriod: string;
}

export interface AdministrationInspectionRequest {
  id: string;
  propertyId: string;
  tenantId: string;
  landlordId: string;
  preferredDateTime: string;
  proposedDateTime: string | null;
  status: AdministrationInspectionRequestStatus;
  tenantMessage: string | null;
  landlordResponse: string | null;
  respondedAt: string | null;
  createdAt: string;
  updatedAt: string;
  property: AdministrationRentalDealProperty;
  tenant: AdministrationRentalDealPerson;
  landlord: AdministrationRentalDealPerson;
  rentalDeal: AdministrationInspectionRentalDeal | null;
}

export interface AdministrationInspectionRequestsQuery {
  status?: AdministrationInspectionRequestStatus;
  keyword?: string;
  page?: number;
  limit?: number;
}

export interface AdministrationInspectionRequestsResponse {
  data: AdministrationInspectionRequest[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
