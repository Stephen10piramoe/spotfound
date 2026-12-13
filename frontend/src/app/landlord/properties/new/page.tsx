"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import {
  createProperty,
  createImageUploadSignature,
  uploadImageToCloudinary,
  registerPropertyImage,
  submitPropertyForReview,
} from "@/features/properties/services/property.service";
import type {
  CreatePropertyInput,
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

const propertyTypes = [
  { value: "ROOM", label: "Single room" },
  { value: "SELF_CONTAINED", label: "Self-contained" },
  { value: "APARTMENT", label: "Apartment" },
  { value: "HOUSE", label: "House" },
  { value: "FURNISHED_APARTMENT", label: "Furnished apartment" },
  { value: "HOSTEL", label: "Hostel" },
  { value: "COMMERCIAL", label: "Commercial property" },
];

const rentalPeriods = [
  { value: "DAILY", label: "Per day" },
  { value: "WEEKLY", label: "Per week" },
  { value: "MONTHLY", label: "Per month" },
  { value: "YEARLY", label: "Per year" },
];

const inputClass =
  "mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

const labelClass = "block text-sm font-semibold text-slate-700";

function SectionHeading({
  number,
  title,
  description,
}: {
  number: string;
  title: string;
  description: string;
}) {
  return (
    <div className="mb-6 flex gap-4">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-50 text-sm font-bold text-blue-700">
        {number}
      </span>

      <div>
        <h2 className="text-lg font-bold text-slate-900">{title}</h2>
        <p className="mt-1 text-sm text-slate-500">{description}</p>
      </div>
    </div>
  );
}

export default function NewPropertyPage() {
  const [locationId, setLocationId] = useState("");
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [selectedImages, setSelectedImages] = useState<File[]>([]);
  const [imageError, setImageError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [savedPropertyId, setSavedPropertyId] = useState("");
  const [isUploadingImages, setIsUploadingImages] = useState(false);
  const [imageUploadStatuses, setImageUploadStatuses] = useState<Record<number, string>>({});
  const [uploadedPublicIds, setUploadedPublicIds] = useState<Record<number, string>>({});

  function handleImageSelection(
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    const files = Array.from(event.target.files ?? []);
    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/avif",
    ];

    setImageError("");

    if (files.length > 10) {
      setImageError("You can select a maximum of 10 images.");
      event.target.value = "";
      return;
    }

    const invalidFile = files.find(
      (file) =>
        !allowedTypes.includes(file.type) ||
        file.size > 10 * 1024 * 1024,
    );

    if (invalidFile) {
      setImageError(
        "Use JPG, PNG, WEBP or AVIF images. Each image must be 10 MB or smaller.",
      );
      event.target.value = "";
      return;
    }

    setSelectedImages(files);
  }

  async function handleUploadImages() {
    if (!savedPropertyId || selectedImages.length === 0 || isUploadingImages) {
      return;
    }

    setIsUploadingImages(true);
    setFeedback("");

    let successfulUploads = 0;
    let failedUploads = 0;

    try {
      for (let index = 0; index < selectedImages.length; index++) {
        if (imageUploadStatuses[index] === "Uploaded") {
          successfulUploads++;
          continue;
        }

        const file = selectedImages[index];

        try {
          setImageUploadStatuses((current) => ({
            ...current,
            [index]: "Uploading",
          }));

          let publicId = uploadedPublicIds[index];

          if (!publicId) {
            const signature = await createImageUploadSignature(savedPropertyId);
            const uploadedImage = await uploadImageToCloudinary(file, signature);

            publicId = uploadedImage.publicId;

            setUploadedPublicIds((current) => ({
              ...current,
              [index]: publicId,
            }));
          }

          setImageUploadStatuses((current) => ({
            ...current,
            [index]: "Registering",
          }));

          await registerPropertyImage(savedPropertyId, publicId);

          setImageUploadStatuses((current) => ({
            ...current,
            [index]: "Uploaded",
          }));

          successfulUploads++;
        } catch (error) {
          failedUploads++;

          setImageUploadStatuses((current) => ({
            ...current,
            [index]: "Failed",
          }));

          console.error(`Image upload failed for ${file.name}:`, error);
        }
      }

      setFeedback(
        `${successfulUploads} photo(s) uploaded successfully. ${failedUploads} photo(s) failed. You can retry failed photos.`,
      );
    } finally {
      setIsUploadingImages(false);
    }
  }
  async function handleSubmitForReview() {
    if (
      !savedPropertyId ||
      selectedImages.length === 0 ||
      isUploadingImages ||
      isSubmitting ||
      isSubmitted
    ) {
      return;
    }

    const allImagesUploaded = selectedImages.every(
      (_, index) => imageUploadStatuses[index] === "Uploaded",
    );

    if (!allImagesUploaded) {
      setFeedback(
        "Please upload all selected photos successfully before submitting.",
      );
      return;
    }

    setIsSubmitting(true);
    setFeedback("");

    try {
      await submitPropertyForReview(savedPropertyId);

      setIsSubmitted(true);
      setFeedback(
        "Property submitted successfully. It is now awaiting administrator review.",
      );
    } catch (error) {
      setFeedback(
        error instanceof Error
          ? error.message
          : "Unable to submit the property. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleSaveDraft(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (savedPropertyId) return;

    if (!locationId) {
      setFeedback("Please select the property's location.");
      return;
    }

    const formData = new FormData(event.currentTarget);

    const optionalNumber = (name: string) => {
      const value = String(formData.get(name) ?? "").trim();
      return value ? Number(value) : undefined;
    };

    const bedrooms = optionalNumber("bedrooms");
    const bathrooms = optionalNumber("bathrooms");
    const toilets = optionalNumber("toilets");
    const areaSqm = optionalNumber("areaSqm");

    const addressLine = String(
      formData.get("addressLine") ?? "",
    ).trim();

    const availableFrom = String(
      formData.get("availableFrom") ?? "",
    );

    const input: CreatePropertyInput = {
      title: String(formData.get("title") ?? "").trim(),
      description: String(formData.get("description") ?? "").trim(),
      propertyType: String(
        formData.get("propertyType"),
      ) as PropertyType,
      locationId,
      rentalAmount: Number(formData.get("rentalAmount")),
      rentalPeriod: String(
        formData.get("rentalPeriod"),
      ) as RentalPeriod,
      ...(bedrooms !== undefined ? { bedrooms } : {}),
      ...(bathrooms !== undefined ? { bathrooms } : {}),
      ...(toilets !== undefined ? { toilets } : {}),
      furnished: formData.get("furnished") === "on",
      ...(areaSqm !== undefined ? { areaSqm } : {}),
      ...(addressLine ? { addressLine } : {}),
      ...(latitude !== null && longitude !== null
        ? { latitude, longitude }
        : {}),
      ...(availableFrom ? { availableFrom } : {}),
    };

    setIsSaving(true);
    setFeedback("");

    try {
      const property = await createProperty(input);

      setSavedPropertyId(property.id);
      setFeedback(
        `Draft saved successfully. Reference: ${property.id}. Photos have not been uploaded yet.`,
      );
    } catch (error) {
      setFeedback(
        error instanceof Error
          ? error.message
          : "Unable to save your draft. Please try again.",
      );
    } finally {
      setIsSaving(false);
    }
  }
  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-8">
        <p className="text-sm font-semibold uppercase tracking-wide text-blue-600">
          Landlord workspace
        </p>

        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
          Add a property
        </h1>

        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
          Provide accurate information about your property so potential
          tenants can understand what you are offering.
        </p>
      </div>

      <div className="mb-6 rounded-xl border border-blue-100 bg-blue-50 p-4">
        <p className="text-sm font-semibold text-blue-900">
          Before you begin
        </p>
        <p className="mt-1 text-sm leading-6 text-blue-800">
          Complete the property details and provide clear photos. Your
          listing will be saved as a draft before you submit it for review.
        </p>
      </div>

      <form onSubmit={handleSaveDraft} className="space-y-6">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <SectionHeading
            number="01"
            title="Property information"
            description="Give your property a clear title and describe its main features."
          />

          <div className="space-y-5">
            <div>
              <label htmlFor="title" className={labelClass}>
                Property title
              </label>
              <input
                id="title"
                name="title"
                type="text"
                minLength={5}
                maxLength={191}
                placeholder="e.g. Modern two-bedroom apartment"
                className={inputClass}
              />
              <p className="mt-1 text-xs text-slate-500">
                Use a short, descriptive title.
              </p>
            </div>

            <div>
              <label htmlFor="propertyType" className={labelClass}>
                Property type
              </label>
              <select
                id="propertyType"
                name="propertyType"
                defaultValue=""
                className={inputClass}
              >
                <option value="" disabled>
                  Select property type
                </option>
                {propertyTypes.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="description" className={labelClass}>
                Property description
              </label>
              <textarea
                id="description"
                name="description"
                rows={5}
                minLength={20}
                placeholder="Describe the rooms, facilities, condition and other important features of the property..."
                className={inputClass}
              />
              <p className="mt-1 text-xs text-slate-500">
                Provide at least 20 characters. Be accurate and specific.
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <SectionHeading
            number="02"
            title="Property location"
            description="Select where the property is physically located in Uganda."
          />

          <div>
            <label className={labelClass}>Location</label>
            <div className="mt-2">
              <LocationSelector
                value={locationId}
                onChange={setLocationId}
              />
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Select the most specific available location for your property.
            </p>
          </div>

          <div className="mt-5">
            <label htmlFor="addressLine" className={labelClass}>
              Street address or additional directions
              <span className="ml-2 font-normal text-slate-400">
                Optional
              </span>
            </label>
            <input
              id="addressLine"
              name="addressLine"
              type="text"
              maxLength={255}
              placeholder="e.g. Near the main road, opposite the shopping centre"
              className={inputClass}
            />
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <SectionHeading
            number="03"
            title="Rental details"
            description="Set the rental price and provide details about the property."
          />

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="rentalAmount" className={labelClass}>
                Rental amount (UGX)
              </label>
              <input
                id="rentalAmount"
                name="rentalAmount"
                type="number"
                min="1"
                step="0.01"
                placeholder="e.g. 900000"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="rentalPeriod" className={labelClass}>
                Rental period
              </label>
              <select
                id="rentalPeriod"
                name="rentalPeriod"
                defaultValue="MONTHLY"
                className={inputClass}
              >
                {rentalPeriods.map((period) => (
                  <option key={period.value} value={period.value}>
                    {period.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="bedrooms" className={labelClass}>
                Bedrooms
              </label>
              <input
                id="bedrooms"
                name="bedrooms"
                type="number"
                min="0"
                max="100"
                placeholder="e.g. 2"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="bathrooms" className={labelClass}>
                Bathrooms
              </label>
              <input
                id="bathrooms"
                name="bathrooms"
                type="number"
                min="0"
                max="100"
                placeholder="e.g. 2"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="toilets" className={labelClass}>
                Toilets
              </label>
              <input
                id="toilets"
                name="toilets"
                type="number"
                min="0"
                max="100"
                placeholder="e.g. 2"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="areaSqm" className={labelClass}>
                Floor area (square metres)
                <span className="ml-2 font-normal text-slate-400">
                  Optional
                </span>
              </label>
              <input
                id="areaSqm"
                name="areaSqm"
                type="number"
                min="0.01"
                step="0.01"
                placeholder="e.g. 85"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="availableFrom" className={labelClass}>
                Available from
                <span className="ml-2 font-normal text-slate-400">
                  Optional
                </span>
              </label>
              <input
                id="availableFrom"
                name="availableFrom"
                type="date"
                className={inputClass}
              />
            </div>

            <div className="flex items-center rounded-lg border border-slate-200 px-4 py-3">
              <input
                id="furnished"
                name="furnished"
                type="checkbox"
                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <label
                htmlFor="furnished"
                className="ml-3 text-sm font-medium text-slate-700"
              >
                This property is furnished
              </label>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <SectionHeading
            number="04"
            title="Property photos"
            description="Select clear images that accurately represent the property."
          />

          <label
            htmlFor="propertyImages"
            className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-5 py-10 text-center transition hover:border-blue-400 hover:bg-blue-50"
          >
            <span className="text-3xl text-slate-400">?</span>
            <span className="mt-3 text-sm font-semibold text-slate-800">
              Choose property photos
            </span>
            <span className="mt-1 text-xs text-slate-500">
              JPG, PNG, WEBP or AVIF Â· Maximum 10 images Â· 10 MB each
            </span>

            <input
              id="propertyImages"
              name="propertyImages"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              multiple
              disabled={Boolean(savedPropertyId) || isUploadingImages || isSubmitted}
              onChange={handleImageSelection}
              className="sr-only"
            />
          </label>

          {imageError && (
            <p className="mt-3 text-sm text-red-600">{imageError}</p>
          )}

          {selectedImages.length > 0 && (
            <div className="mt-4 rounded-lg border border-slate-200 p-4">
              <p className="text-sm font-semibold text-slate-800">
                {selectedImages.length} image(s) selected
              </p>

              <ul className="mt-3 space-y-2">
                {selectedImages.map((file, index) => (
                  <li
                    key={`${file.name}-${index}`}
                    className="flex items-center justify-between gap-3 text-sm"
                  >
                    <span className="min-w-0 truncate text-slate-700">
                      {file.name}
                    </span>
                    <span className="shrink-0 text-xs text-slate-500">
                      {(file.size / (1024 * 1024)).toFixed(2)} MB
                    </span>
                    <span className={`shrink-0 text-xs font-semibold ${
                      imageUploadStatuses[index] === "Uploaded"
                        ? "text-green-600"
                        : imageUploadStatuses[index] === "Failed"
                          ? "text-red-600"
                          : "text-slate-500"
                    }`}>
                      {imageUploadStatuses[index] ?? (savedPropertyId ? "Ready to upload" : "Waiting for draft")}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {selectedImages.length > 0 && (
            <div className="mt-4">
              <button
                type="button"
                onClick={handleUploadImages}
                disabled={!savedPropertyId || isUploadingImages || isSubmitted || selectedImages.every((_, index) => imageUploadStatuses[index] === "Uploaded")}
                className="rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isUploadingImages ? "Uploading photos..." : "Upload selected photos"}
              </button>

              {!savedPropertyId && (
                <p className="mt-2 text-xs text-slate-500">
                  Save the property as a draft before uploading its photos.
                </p>
              )}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <h2 className="text-lg font-bold text-slate-900">
            Ready to continue?
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            Your property is saved as a draft. Upload its photos before continuing with
            the administrator review process.
          </p>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:justify-end">
            <button
              type="submit"
              disabled={isSaving || Boolean(savedPropertyId)}
              className="rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSaving ? "Saving draft..." : savedPropertyId ? "Draft saved" : "Save as draft"}
            </button>

            <button
              type="button"
              onClick={handleSubmitForReview}
              disabled={
                !savedPropertyId ||
                selectedImages.length === 0 ||
                !selectedImages.every(
                  (_, index) => imageUploadStatuses[index] === "Uploaded",
                ) ||
                isUploadingImages ||
                isSubmitting ||
                isSubmitted
              }
              className="rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting
                ? "Submitting..."
                : isSubmitted
                  ? "Submitted for review"
                  : "Submit for review"}
            </button>
          </div>

          {feedback && (
            <p className="mt-4 rounded-lg bg-blue-50 p-3 text-sm text-blue-800">
              {feedback}
            </p>
          )}
          <p className="mt-3 text-right text-xs text-slate-400">
            Save your draft first, then upload the selected photos.
          </p>
        </section>
      </form>
    </div>
  );
}

