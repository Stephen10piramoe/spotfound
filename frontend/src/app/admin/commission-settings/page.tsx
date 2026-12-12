"use client";

import { useEffect, useState } from "react";

import {
  getCommissionSettings,
  updateCommissionSettings,
} from "@/features/administration/services/administration.service";

import type {
  CommissionSettings,
} from "@/features/administration/types/administration.types";

const dateFormatter = new Intl.DateTimeFormat("en-UG", {
  dateStyle: "medium",
  timeStyle: "short",
});

export default function AdminCommissionSettingsPage() {
  const [settings, setSettings] = useState<CommissionSettings | null>(null);

  const [commissionRate, setCommissionRate] = useState("0");
  const [isEnabled, setIsEnabled] = useState(false);
  const [currency, setCurrency] = useState("UGX");
  const [minimumCommission, setMinimumCommission] = useState("0");
  const [maximumCommission, setMaximumCommission] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    async function loadSettings() {
      setIsLoading(true);
      setError(null);

      try {
        const result = await getCommissionSettings();

        setSettings(result);
        setCommissionRate(String(result.commissionRate));
        setIsEnabled(result.isEnabled);
        setCurrency(result.currency);
        setMinimumCommission(String(result.minimumCommission));
        setMaximumCommission(
          result.maximumCommission === null
            ? ""
            : String(result.maximumCommission),
        );
      } catch (requestError) {
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Unable to load commission settings.",
        );
      } finally {
        setIsLoading(false);
      }
    }

    void loadSettings();
  }, []);

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSaving) return;

    const rate = Number(commissionRate);
    const minimum = Number(minimumCommission);
    const maximum =
      maximumCommission.trim() === ""
        ? null
        : Number(maximumCommission);

    if (
      !Number.isFinite(rate) ||
      rate < 0 ||
      rate > 100
    ) {
      setError("Commission rate must be between 0 and 100.");
      return;
    }

    if (
      !Number.isFinite(minimum) ||
      minimum < 0
    ) {
      setError("Minimum commission must be zero or greater.");
      return;
    }

    if (
      maximum !== null &&
      (!Number.isFinite(maximum) || maximum < 0)
    ) {
      setError("Maximum commission must be zero or greater.");
      return;
    }

    if (maximum !== null && minimum > maximum) {
      setError("Minimum commission cannot exceed maximum commission.");
      return;
    }

    if (isEnabled && rate <= 0) {
      setError("Enter a commission rate greater than zero before enabling commissions.");
      return;
    }

    if (!/^[A-Z]{3}$/.test(currency)) {
      setError("Currency must be a valid three-letter uppercase code.");
      return;
    }

    setIsSaving(true);
    setError(null);
    setFeedback(null);

    try {
      const result = await updateCommissionSettings({
        commissionRate: rate,
        isEnabled,
        currency,
        minimumCommission: minimum,
        maximumCommission: maximum,
      });

      setSettings(result);
      setCommissionRate(String(result.commissionRate));
      setIsEnabled(result.isEnabled);
      setCurrency(result.currency);
      setMinimumCommission(String(result.minimumCommission));
      setMaximumCommission(
        result.maximumCommission === null
          ? ""
          : String(result.maximumCommission),
      );

      setFeedback("Commission settings saved successfully.");
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to save commission settings.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8">
        <p className="text-sm text-slate-600">
          Loading commission settings...
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wider text-blue-600">
          Financial management
        </p>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">
          Commission settings
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Configure the commission SpotFound applies to successfully confirmed rental deals.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {feedback && (
        <div
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
        >
          {feedback}
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Commission configuration
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Set the rate and limits used when a rental deal is confirmed.
            </p>
          </div>

          <span
            className={`inline-flex w-fit rounded-full px-3 py-1 text-xs font-semibold ${
              isEnabled
                ? "bg-emerald-50 text-emerald-700"
                : "bg-slate-100 text-slate-600"
            }`}
          >
            {isEnabled ? "Commission enabled" : "Commission disabled"}
          </span>
        </div>

        <form onSubmit={handleSave} className="mt-6 space-y-6">
          <div className="flex items-start justify-between gap-5 rounded-lg bg-slate-50 p-4">
            <div>
              <p className="font-semibold text-slate-900">
                Enable commission collection
              </p>
              <p className="mt-1 text-sm text-slate-500">
                When enabled, the configured commission is recorded for newly confirmed rental deals.
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={isEnabled}
              onClick={() => setIsEnabled((current) => !current)}
              className={`relative mt-1 h-6 w-11 shrink-0 rounded-full transition ${
                isEnabled ? "bg-blue-600" : "bg-slate-300"
              }`}
            >
              <span
                className={`absolute top-1 h-4 w-4 rounded-full bg-white transition ${
                  isEnabled ? "left-6" : "left-1"
                }`}
              />
            </button>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="commissionRate"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Commission rate (%)
              </label>
              <input
                id="commissionRate"
                type="number"
                min="0"
                max="100"
                step="0.01"
                required
                value={commissionRate}
                onChange={(event) => setCommissionRate(event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
              <p className="mt-1 text-xs text-slate-500">
                Percentage of the agreed rental amount.
              </p>
            </div>

            <div>
              <label
                htmlFor="currency"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Currency code
              </label>
              <input
                id="currency"
                type="text"
                required
                maxLength={3}
                pattern="[A-Z]{3}"
                value={currency}
                onChange={(event) =>
                  setCurrency(event.target.value.toUpperCase())
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-3 text-sm uppercase outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
              <p className="mt-1 text-xs text-slate-500">
                Use a three-letter code, such as UGX.
              </p>
            </div>

            <div>
              <label
                htmlFor="minimumCommission"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Minimum commission
              </label>
              <input
                id="minimumCommission"
                type="number"
                min="0"
                step="0.01"
                required
                value={minimumCommission}
                onChange={(event) => setMinimumCommission(event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label
                htmlFor="maximumCommission"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Maximum commission
              </label>
              <input
                id="maximumCommission"
                type="number"
                min="0"
                step="0.01"
                value={maximumCommission}
                onChange={(event) => setMaximumCommission(event.target.value)}
                placeholder="No maximum"
                className="w-full rounded-lg border border-slate-300 px-3 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
              <p className="mt-1 text-xs text-slate-500">
                Leave empty if no maximum applies.
              </p>
            </div>
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-500">
              Changes apply to newly confirmed deals, not existing commission records.
            </p>

            <button
              type="submit"
              disabled={isSaving}
              className="rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSaving ? "Saving settings..." : "Save commission settings"}
            </button>
          </div>
        </form>
      </div>

      {settings && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="font-semibold text-slate-900">
            Configuration history
          </h2>

          <div className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <p className="text-slate-500">Last updated</p>
              <p className="mt-1 font-medium text-slate-900">
                {dateFormatter.format(new Date(settings.updatedAt))}
              </p>
            </div>

            <div>
              <p className="text-slate-500">Updated by</p>
              <p className="mt-1 font-medium text-slate-900">
                {settings.updatedBy
                  ? `${settings.updatedBy.firstName} ${settings.updatedBy.lastName}`
                  : "System default"}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}