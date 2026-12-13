"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  createImageUploadSignature,
  deletePropertyImage,
  getMyProperties,
  registerPropertyImage,
  submitPropertyForReview,
  updateProperty,
  uploadImageToCloudinary,
} from "@/features/properties/services/property.service";
import type {
  CreatePropertyInput,
  Property,
  PropertyImage,
  PropertyType,
  RentalPeriod,
} from "@/features/properties/types/property.types";
import LocationSelector from "@/features/locations/components/LocationSelector";

const PropertyLocationPicker = dynamic(
  () => import("@/features/locations/components/PropertyLocationPicker"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[350px] items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-500">
        Loading location map...
      </div>
    ),
  },
);

type EditableProperty = Property & {
  addressLine?: string | null;
};

const propertyTypes: { value: PropertyType; label: string }[] = [
  { value: "ROOM", label: "Single room" },
  { value: "SELF_CONTAINED", label: "Self contained" },
  { value: "APARTMENT", label: "Apartment" },
  { value: "HOUSE", label: "House" },
  { value: "FURNISHED_APARTMENT", label: "Furnished apartment" },
  { value: "HOSTEL", label: "Hostel" },
  { value: "COMMERCIAL", label: "Commercial property" },
];

const rentalPeriods: { value: RentalPeriod; label: string }[] = [
  { value: "DAILY", label: "Daily" },
  { value: "WEEKLY", label: "Weekly" },
  { value: "MONTHLY", label: "Monthly" },
  { value: "YEARLY", label: "Yearly" },
];

const inputClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100";

function imageStatusLabel(status: PropertyImage["status"]) {
  switch (status) {
    case "APPROVED":
      return "Approved";
    case "REJECTED":
      return "Rejected";
    default:
      return "Awaiting review";
  }
}

export default function EditLandlordPropertyPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const propertyId = params.id;

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [property, setProperty] = useState<EditableProperty | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [locationId, setLocationId] = useState("");
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [selectedImages, setSelectedImages] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deletingImageId, setDeletingImageId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState("");
  const [feedbackType, setFeedbackType] = useState<"success" | "error">("success");

  const [form, setForm] = useState({
    title: "",
    description: "",
    propertyType: "ROOM" as PropertyType,
    rentalAmount: "",
    rentalPeriod: "MONTHLY" as RentalPeriod,
    bedrooms: "",
    bathrooms: "",
    toilets: "",
    furnished: false,
    areaSqm: "",
    addressLine: "",
    availableFrom: "",
  });

  const loadProperty = useCallback(async () => {
    setLoading(true);
    setLoadError("");

    try {
      const properties = await getMyProperties();
      const found = properties.find((item) => item.id === propertyId) as
        | EditableProperty
        | undefined;

      if (!found) {
        setLoadError("Property not found or you do not have access to it.");
        return;
      }

      if (found.status !== "DRAFT" && found.status !== "REJECTED") {
        setLoadError(
          "Only draft and rejected properties can be edited. Properties under review or already published cannot be edited here.",
        );
        return;
      }

      setProperty(found);
      setLocationId(found.location.id);
      setLatitude(found.latitude == null ? null : Number(found.latitude));
      setLongitude(found.longitude == null ? null : Number(found.longitude));
      setForm({
        title: found.title ?? "",
        description: found.description ?? "",
        propertyType: found.propertyType,
        rentalAmount: String(found.rentalAmount ?? ""),
        rentalPeriod: found.rentalPeriod ?? "MONTHLY",
        bedrooms: found.bedrooms == null ? "" : String(found.bedrooms),
        bathrooms: found.bathrooms == null ? "" : String(found.bathrooms),
        toilets: found.toilets == null ? "" : String(found.toilets),
        furnished: found.furnished ?? false,
        areaSqm: found.areaSqm == null ? "" : String(found.areaSqm),
        addressLine: found.addressLine ?? "",
        availableFrom: found.availableFrom
          ? found.availableFrom.slice(0, 10)
          : "",
      });
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : "Unable to load this property.",
      );
    } finally {
      setLoading(false);
    }
  }, [propertyId]);

  useEffect(() => {
    void loadProperty();
  }, [loadProperty]);

  function updateField<K extends keyof typeof form>(
    field: K,
    value: (typeof form)[K],
  ) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function handleImageSelection(files: FileList | null) {
    if (!files || !property) return;

    setFeedback("");

    const incoming = Array.from(files);
    const total = property.images.length + selectedImages.length + incoming.length;

    if (total > 10) {
      setFeedbackType("error");
      setFeedback("A property cannot have more than 10 photos in total.");
      return;
    }

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/avif",
    ];

    for (const file of incoming) {
      if (!allowedTypes.includes(file.type)) {
        setFeedbackType("error");
        setFeedback("Only JPG, PNG, WEBP and AVIF images are supported.");
        return;
      }

      if (file.size > 10 * 1024 * 1024) {
        setFeedbackType("error");
        setFeedback("Each photo must be 10 MB or smaller.");
        return;
      }
    }

    setSelectedImages((current) => [...current, ...incoming]);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  function removeSelectedImage(index: number) {
    setSelectedImages((current) =>
      current.filter((_, imageIndex) => imageIndex !== index),
    );
  }

  async function handleDeletePropertyImage(image: PropertyImage) {
    if (!property || deletingImageId || saving || uploading || submitting) {
      return;
    }

    if (image.status !== "PENDING" || image.reviews.length > 0) {
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to permanently remove this photo? This action cannot be undone.",
    );

    if (!confirmed) return;

    setDeletingImageId(image.id);
    setFeedback("");

    try {
      await deletePropertyImage(property.id, image.id);

      setProperty((current) => {
        if (!current) return current;

        return {
          ...current,
          images: current.images.filter(
            (currentImage) => currentImage.id !== image.id,
          ),
        };
      });

      setFeedbackType("success");
      setFeedback("Property photo removed successfully.");
    } catch (error) {
      setFeedbackType("error");
      setFeedback(
        error instanceof Error
          ? error.message
          : "Unable to remove this photo. Please try again.",
      );
    } finally {
      setDeletingImageId(null);
    }
  }

  async function uploadSelectedImages(): Promise<boolean> {
    if (!property || selectedImages.length === 0) return true;

    setUploading(true);
    setFeedback("");

    try {
      for (const file of selectedImages) {
        const signature = await createImageUploadSignature(property.id);
        const uploaded = await uploadImageToCloudinary(file, signature);

        await registerPropertyImage(
          property.id,
          uploaded.publicId,
          file.name.replace(/\.[^.]+$/, ""),
        );
      }

      setSelectedImages([]);
      await loadProperty();
      return true;
    } catch (error) {
      setFeedbackType("error");
      setFeedback(
        error instanceof Error
          ? error.message
          : "One or more photos could not be uploaded. Please try again.",
      );
      return false;
    } finally {
      setUploading(false);
    }
  }

  function buildUpdateInput(): Partial<CreatePropertyInput> {
    const amount = Number(form.rentalAmount);

    return {
      title: form.title.trim(),
      description: form.description.trim(),
      propertyType: form.propertyType,
      locationId,
      rentalAmount: amount,
      rentalPeriod: form.rentalPeriod,
      bedrooms: form.bedrooms === "" ? undefined : Number(form.bedrooms),
      bathrooms: form.bathrooms === "" ? undefined : Number(form.bathrooms),
      toilets: form.toilets === "" ? undefined : Number(form.toilets),
      furnished: form.furnished,
      areaSqm: form.areaSqm === "" ? undefined : Number(form.areaSqm),
      addressLine: form.addressLine.trim() || undefined,
      latitude: latitude ?? undefined,
      longitude: longitude ?? undefined,
      availableFrom: form.availableFrom || undefined,
    };
  }

  function validateForm() {
    if (!form.title.trim() || !form.description.trim() || !locationId) {
      setFeedbackType("error");
      setFeedback("Enter the property title, description and location.");
      return false;
    }

    if (!Number.isFinite(Number(form.rentalAmount)) || Number(form.rentalAmount) <= 0) {
      setFeedbackType("error");
      setFeedback("Enter a valid rental amount greater than zero.");
      return false;
    }

    const numericFields = [
      form.bedrooms,
      form.bathrooms,
      form.toilets,
      form.areaSqm,
    ];

    if (
      numericFields.some(
        (value) => value !== "" && (!Number.isFinite(Number(value)) || Number(value) < 0),
      )
    ) {
      setFeedbackType("error");
      setFeedback("Room counts and property area must be valid non-negative numbers.");
      return false;
    }

    return true;
  }

  async function saveChanges(): Promise<boolean> {
    if (!property || !validateForm()) return false;

    setSaving(true);
    setFeedback("");

    try {
      const updated = await updateProperty(property.id, buildUpdateInput());
      setProperty((current) =>
        current ? ({ ...current, ...updated } as EditableProperty) : current,
      );
      setFeedbackType("success");
      setFeedback("Property details saved successfully.");
      return true;
    } catch (error) {
      setFeedbackType("error");
      setFeedback(
        error instanceof Error ? error.message : "Unable to save property changes.",
      );
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function handleSave() {
    if (saving || uploading || submitting) return;

    const saved = await saveChanges();
    if (!saved) return;

    if (selectedImages.length > 0) {
      const uploaded = await uploadSelectedImages();
      if (uploaded) {
        setFeedbackType("success");
        setFeedback("Property details and new photos saved. New photos are awaiting administrator review.");
      }
    }
  }

  async function handleSubmitForReview() {
    if (saving || uploading || submitting || !property) return;

    setSubmitting(true);
    setFeedback("");

    try {
      if (!validateForm()) return;

      const saved = await saveChanges();
      if (!saved) return;

      if (selectedImages.length > 0) {
        const uploaded = await uploadSelectedImages();
        if (!uploaded) return;
      }

      const eligibleImages = property.images.filter(
        (image) => image.status === "APPROVED" || image.status === "PENDING",
      );

      if (eligibleImages.length === 0 && selectedImages.length === 0) {
        const refreshed = await getMyProperties();
        const latest = refreshed.find((item) => item.id === property.id);

        if (!latest?.images.some(
          (image) => image.status === "APPROVED" || image.status === "PENDING",
        )) {
          setFeedbackType("error");
          setFeedback("Upload at least one photo before submitting this property.");
          return;
        }
      }

      await submitPropertyForReview(property.id);

      setFeedbackType("success");
      setFeedback("Property submitted successfully for administrator review.");
      router.push("/landlord");
      router.refresh();
    } catch (error) {
      setFeedbackType("error");
      setFeedback(
        error instanceof Error
          ? error.message
          : "Unable to submit this property for review.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-12">
        <p className="text-sm text-gray-600">Loading property details...</p>
      </main>
    );
  }

  if (loadError || !property) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-12">
        <div className="rounded-xl border border-red-200 bg-red-50 p-6">
          <h1 className="text-lg font-semibold text-red-900">
            Unable to edit property
          </h1>
          <p className="mt-2 text-sm text-red-800">
            {loadError || "Property information is unavailable."}
          </p>
          <Link
            href="/landlord"
            className="mt-5 inline-flex rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white"
          >
            Return to dashboard
          </Link>
        </div>
      </main>
    );
  }

  const isBusy = saving || uploading || submitting;
  const rejectedFeedback = property.reviews.find(
    (review) => review.decision === "REJECTED",
  );

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link href="/landlord" className="text-sm text-blue-700 hover:underline">
            â† Back to landlord dashboard
          </Link>
          <h1 className="mt-3 text-2xl font-bold text-gray-900">
            Edit property
          </h1>
          <p className="mt-1 text-sm text-gray-600">
            Update your property information and prepare it for review.
          </p>
        </div>

        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            property.status === "REJECTED"
              ? "bg-red-100 text-red-800"
              : "bg-gray-100 text-gray-700"
          }`}
        >
          {property.status === "REJECTED" ? "Rejected" : "Draft"}
        </span>
      </div>

      {property.status === "REJECTED" && (
        <section className="mb-6 rounded-xl border border-red-200 bg-red-50 p-5">
          <h2 className="font-semibold text-red-900">
            Administrator feedback
          </h2>
          {rejectedFeedback?.comments ? (
            <p className="mt-2 whitespace-pre-wrap text-sm text-red-800">
              {rejectedFeedback.comments}
            </p>
          ) : (
            <p className="mt-2 text-sm text-red-800">
              This property was rejected. Review its details, make the necessary corrections and resubmit it.
            </p>
          )}
        </section>
      )}

      {feedback && (
        <div
          role="status"
          className={`mb-6 rounded-lg border p-4 text-sm ${
            feedbackType === "error"
              ? "border-red-200 bg-red-50 text-red-800"
              : "border-green-200 bg-green-50 text-green-800"
          }`}
        >
          {feedback}
        </div>
      )}

      <form
        className="space-y-8"
        onSubmit={(event) => {
          event.preventDefault();
          void handleSave();
        }}
      >
        <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-7">
          <h2 className="text-lg font-semibold text-gray-900">
            Property information
          </h2>

          <div className="mt-5 grid gap-5">
            <div className="grid gap-2">
              <label htmlFor="property-title" className="text-sm font-medium text-gray-700">
                Property title
              </label>
              <input
                id="property-title"
                className={inputClass}
                value={form.title}
                maxLength={150}
                onChange={(event) => updateField("title", event.target.value)}
                disabled={isBusy}
                required
              />
            </div>

            <div className="grid gap-2">
              <label htmlFor="property-description" className="text-sm font-medium text-gray-700">
                Description
              </label>
              <textarea
                id="property-description"
                className={inputClass}
                rows={5}
                value={form.description}
                onChange={(event) => updateField("description", event.target.value)}
                disabled={isBusy}
                required
              />
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <div className="grid gap-2">
                <label htmlFor="property-type" className="text-sm font-medium text-gray-700">
                  Property type
                </label>
                <select
                  id="property-type"
                  className={inputClass}
                  value={form.propertyType}
                  onChange={(event) => updateField("propertyType", event.target.value as PropertyType)}
                  disabled={isBusy}
                >
                  {propertyTypes.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid gap-2">
                <label htmlFor="rental-period" className="text-sm font-medium text-gray-700">
                  Rental period
                </label>
                <select
                  id="rental-period"
                  className={inputClass}
                  value={form.rentalPeriod}
                  onChange={(event) => updateField("rentalPeriod", event.target.value as RentalPeriod)}
                  disabled={isBusy}
                >
                  {rentalPeriods.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-2">
              <label htmlFor="rental-amount" className="text-sm font-medium text-gray-700">
                Rental amount (UGX)
              </label>
              <input
                id="rental-amount"
                type="number"
                min="1"
                step="1"
                className={inputClass}
                value={form.rentalAmount}
                onChange={(event) => updateField("rentalAmount", event.target.value)}
                disabled={isBusy}
                required
              />
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-7">
          <h2 className="text-lg font-semibold text-gray-900">Location</h2>
          <p className="mt-1 text-sm text-gray-600">
            Select the property's location within Uganda.
          </p>
          <div className="mt-5">
            <LocationSelector value={locationId} onChange={setLocationId} disabled={isBusy} />
          </div>

          <div className="mt-5 grid gap-2">
            <label htmlFor="address-line" className="text-sm font-medium text-gray-700">
              Street address or additional directions
            </label>
            <input
              id="address-line"
              className={inputClass}
              value={form.addressLine}
              onChange={(event) => updateField("addressLine", event.target.value)}
              disabled={isBusy}
              placeholder="Optional"
            />
          </div>
        </section>

        <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-7">
          <h2 className="text-lg font-semibold text-gray-900">
            Property features
          </h2>

          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            {([
              ["bedrooms", "Bedrooms"],
              ["bathrooms", "Bathrooms"],
              ["toilets", "Toilets"],
              ["areaSqm", "Area (square metres)"],
            ] as const).map(([field, label]) => (
              <div className="grid gap-2" key={field}>
                <label htmlFor={field} className="text-sm font-medium text-gray-700">
                  {label}
                </label>
                <input
                  id={field}
                  type="number"
                  min="0"
                  step={field === "areaSqm" ? "0.1" : "1"}
                  className={inputClass}
                  value={form[field]}
                  onChange={(event) => updateField(field, event.target.value)}
                  disabled={isBusy}
                />
              </div>
            ))}

            <div className="grid gap-2">
              <label htmlFor="available-from" className="text-sm font-medium text-gray-700">
                Available from
              </label>
              <input
                id="available-from"
                type="date"
                className={inputClass}
                value={form.availableFrom}
                onChange={(event) => updateField("availableFrom", event.target.value)}
                disabled={isBusy}
              />
            </div>

            <label className="flex items-center gap-3 self-end rounded-lg border border-gray-200 p-3 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={form.furnished}
                onChange={(event) => updateField("furnished", event.target.checked)}
                disabled={isBusy}
                className="h-4 w-4 rounded border-gray-300"
              />
              Furnished property
            </label>
          </div>
        </section>

        <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-7">
          <h2 className="text-lg font-semibold text-gray-900">
            Property photos
          </h2>
          <p className="mt-1 text-sm text-gray-600">
            Existing photos remain subject to administrator moderation. New photos are reviewed before publication.
          </p>

          {property.images.length > 0 ? (
            <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {property.images.map((photo) => (
                <div key={photo.id} className="overflow-hidden rounded-lg border border-gray-200">
                  <img
                    src={photo.imageUrl}
                    alt={photo.altText || property.title}
                    className="h-36 w-full object-cover"
                  />
                  <div className="p-3">
                    <span
                      className={`text-xs font-semibold ${
                        photo.status === "APPROVED"
                          ? "text-green-700"
                          : photo.status === "REJECTED"
                            ? "text-red-700"
                            : "text-amber-700"
                      }`}
                    >
                      {imageStatusLabel(photo.status)}
                    </span>
                    {photo.reviews[0]?.comments && (
                      <p className="mt-1 text-xs text-gray-600">
                        {photo.reviews[0].comments}
                      </p>
                    )}
                    {photo.isPrimary && (
                      <p className="mt-1 text-xs text-gray-500">Primary photo</p>
                    )}

                    {photo.status === "PENDING" &&
                      photo.reviews.length === 0 && (
                        <button
                          type="button"
                          onClick={() => handleDeletePropertyImage(photo)}
                          disabled={isBusy || deletingImageId !== null}
                          className="mt-2 text-sm font-medium text-red-700 hover:underline disabled:opacity-50"
                        >
                          {deletingImageId === photo.id
                            ? "Removing..."
                            : "Remove photo"}
                        </button>
                      )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-4 rounded-lg bg-gray-50 p-4 text-sm text-gray-600">
              No photos have been added to this property yet.
            </p>
          )}

          <div className="mt-6">
            <label htmlFor="new-property-images" className="text-sm font-medium text-gray-700">
              Add more photos
            </label>
            <input
              ref={fileInputRef}
              id="new-property-images"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              multiple
              onChange={(event) => handleImageSelection(event.target.files)}
              disabled={isBusy || property.images.length + selectedImages.length >= 10}
              className="mt-2 block w-full text-sm text-gray-700 file:mr-4 file:rounded-lg file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:font-medium file:text-blue-700 hover:file:bg-blue-100"
            />
            <p className="mt-1 text-xs text-gray-500">
              JPG, PNG, WEBP or AVIF. Maximum 10 MB per photo and 10 photos per property.
            </p>
          </div>

          {selectedImages.length > 0 && (
            <div className="mt-4 space-y-2">
              <p className="text-sm font-medium text-gray-700">Photos selected for upload</p>
              {selectedImages.map((file, index) => (
                <div
                  key={`${file.name}-${file.lastModified}-${index}`}
                  className="flex items-center justify-between gap-3 rounded-lg bg-gray-50 px-3 py-2"
                >
                  <span className="truncate text-sm text-gray-700">{file.name}</span>
                  <button
                    type="button"
                    onClick={() => removeSelectedImage(index)}
                    disabled={isBusy}
                    className="shrink-0 text-sm font-medium text-red-700 hover:underline disabled:opacity-50"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <div className="flex flex-col-reverse gap-3 border-t border-gray-200 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <Link
            href="/landlord"
            className="rounded-lg border border-gray-300 px-5 py-3 text-center text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Cancel
          </Link>

          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="submit"
              disabled={isBusy}
              className="rounded-lg border border-blue-700 px-5 py-3 text-sm font-semibold text-blue-700 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving || uploading ? "Saving..." : "Save changes"}
            </button>

            <button
              type="button"
              onClick={() => void handleSubmitForReview()}
              disabled={isBusy}
              className="rounded-lg bg-blue-700 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting
                ? "Submitting..."
                : "Save and submit for review"}
            </button>
          </div>
        </div>
      </form>
    </main>
  );
}
