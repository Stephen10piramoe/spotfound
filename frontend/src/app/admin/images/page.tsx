"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { useAuth } from "@/features/authentication/context/AuthProvider";

import {
  approvePropertyImage,
  getPendingPropertyImages,
  rejectPropertyImage,
  AdministrationApiError,
} from "@/features/administration/services/administration.service";

import type {
  PendingPropertyImage,
} from "@/features/administration/types/administration.types";

export default function AdminImageModerationPage() {
  const router = useRouter();

  const {
    user,
    isLoading: isAuthLoading,
    isAuthenticated,
  } = useAuth();

  const [images, setImages] = useState<PendingPropertyImage[]>([]);
  const [isLoadingImages, setIsLoadingImages] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [processingImageId, setProcessingImageId] = useState<string | null>(null);
  const [comments, setComments] = useState<Record<string, string>>({});

  const isAdministrator =
    user?.roles.includes("ADMINISTRATOR") ?? false;

  const loadPendingImages = useCallback(async () => {
    setError(null);
    setIsLoadingImages(true);

    try {
      const pendingImages = await getPendingPropertyImages();
      setImages(pendingImages);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load pending images.",
      );
    } finally {
      setIsLoadingImages(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthLoading) {
      return;
    }

    if (!isAuthenticated) {
      router.replace("/login");
      return;
    }

    if (!isAdministrator) {
      router.replace("/");
      return;
    }

    void loadPendingImages();
  }, [
    isAuthLoading,
    isAuthenticated,
    isAdministrator,
    router,
    loadPendingImages,
  ]);

  async function handleApprove(imageId: string) {
    setError(null);
    setSuccess(null);
    setProcessingImageId(imageId);

    try {
      await approvePropertyImage(imageId);

      setImages((current) =>
        current.filter((image) => image.id !== imageId),
      );

      setSuccess("Property image approved successfully.");
    } catch (err) {
      setError(
        err instanceof AdministrationApiError
          ? err.message
          : "Unable to approve this image.",
      );
    } finally {
      setProcessingImageId(null);
    }
  }

  async function handleReject(imageId: string) {
    const rejectionComments = comments[imageId]?.trim() ?? "";

    if (rejectionComments.length < 10) {
      setError("Rejection comments must contain at least 10 characters.");
      return;
    }

    setError(null);
    setSuccess(null);
    setProcessingImageId(imageId);

    try {
      await rejectPropertyImage(imageId, {
        comments: rejectionComments,
      });

      setImages((current) =>
        current.filter((image) => image.id !== imageId),
      );

      setComments((current) => {
        const updated = { ...current };
        delete updated[imageId];
        return updated;
      });

      setSuccess("Property image rejected successfully.");
    } catch (err) {
      setError(
        err instanceof AdministrationApiError
          ? err.message
          : "Unable to reject this image.",
      );
    } finally {
      setProcessingImageId(null);
    }
  }


  if (
    isAuthLoading ||
    !isAuthenticated ||
    !isAdministrator
  ) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <p className="text-sm text-slate-600">
          Verifying administrator access...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50">
      

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-blue-600">
              Content moderation
            </p>

            <h1 className="mt-2 text-3xl font-bold text-slate-900">
              Property image reviews
            </h1>

            <p className="mt-2 text-sm text-slate-600">
              Review images submitted by landlords before they are displayed publicly.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadPendingImages()}
            disabled={isLoadingImages}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isLoadingImages ? "Refreshing..." : "Refresh queue"}
          </button>
        </div>

        <div className="mb-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">
            Images awaiting review
          </p>

          <p className="mt-1 text-3xl font-bold text-slate-900">
            {images.length}
          </p>
        </div>

        {success && (
          <div
            role="status"
            className="mb-6 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-800"
          >
            {success}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {isLoadingImages ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
            <p className="text-sm text-slate-600">
              Loading pending property images...
            </p>
          </div>
        ) : images.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">
              No images awaiting review
            </h2>

            <p className="mt-2 text-sm text-slate-600">
              All submitted property images have been reviewed.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {images.map((image) => {
              const isProcessing =
                processingImageId === image.id;

              const uploaderName = image.uploadedBy
                ? `${image.uploadedBy.firstName} ${image.uploadedBy.lastName}`
                : "Unknown uploader";

              return (
                <article
                  key={image.id}
                  className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
                >
                  <div className="bg-slate-100">
                    <img
                      src={image.imageUrl}
                      alt={image.altText ?? image.property.title}
                      className="h-72 w-full object-contain"
                    />
                  </div>

                  <div className="space-y-5 p-5">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="text-lg font-bold text-slate-900">
                          {image.property.title}
                        </h2>

                        <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
                          Pending review
                        </span>
                      </div>

                      {image.altText && (
                        <p className="mt-2 text-sm text-slate-600">
                          Image description: {image.altText}
                        </p>
                      )}
                    </div>

                    <div className="rounded-lg bg-slate-50 p-4 text-sm">
                      <p className="font-semibold text-slate-800">
                        Submitted by: {uploaderName}
                      </p>

                      <p className="mt-1 text-slate-600">
                        Email: {image.uploadedBy?.email ?? "Not available"}
                      </p>

                      <p className="mt-1 text-slate-600">
                        Submitted:{" "}
                        {new Date(image.createdAt).toLocaleString()}
                      </p>

                      <p className="mt-1 break-all text-xs text-slate-400">
                        Image ID: {image.id}
                      </p>
                    </div>

                    <div>
                      <label
                        htmlFor={`comments-${image.id}`}
                        className="mb-2 block text-sm font-semibold text-slate-700"
                      >
                        Rejection comments
                      </label>

                      <textarea
                        id={`comments-${image.id}`}
                        rows={3}
                        maxLength={2000}
                        value={comments[image.id] ?? ""}
                        onChange={(event) =>
                          setComments((current) => ({
                            ...current,
                            [image.id]: event.target.value,
                          }))
                        }
                        placeholder="Explain why this image should be rejected (at least 10 characters)."
                        disabled={isProcessing}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100"
                      />

                      <p className="mt-1 text-xs text-slate-500">
                        {(comments[image.id] ?? "").trim().length}/2000 characters. Minimum 10 characters.
                      </p>
                    </div>

                    <div className="flex flex-col gap-3 sm:flex-row">
                      <button
                        type="button"
                        onClick={() => void handleApprove(image.id)}
                        disabled={isProcessing}
                        className="flex-1 rounded-lg bg-green-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isProcessing ? "Processing..." : "Approve image"}
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleReject(image.id)}
                        disabled={
                          isProcessing ||
                          (comments[image.id] ?? "").trim().length < 10
                        }
                        className="flex-1 rounded-lg bg-red-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Reject image
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}

