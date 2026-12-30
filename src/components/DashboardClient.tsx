"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bike,
  Car,
  Loader2,
  LogOut,
  Phone,
  PlusCircle,
  Search,
  Trash2,
  User,
} from "lucide-react";
import CameraCapture from "./CameraCapture";

interface VehicleRecordItem {
  id: string;
  personName: string;
  phone: string;
  vehicleType: "car" | "bike";
  vehicleNumber: string;
  photoUrl: string | null;
  details: string | null;
  createdAt: string;
}

interface DashboardClientProps {
  userPhone: string;
}

export default function DashboardClient({ userPhone }: DashboardClientProps) {
  const router = useRouter();

  // Form state
  const [personName, setPersonName] = useState("");
  const [phone, setPhone] = useState("");
  const [vehicleType, setVehicleType] = useState<"car" | "bike">("car");
  const [vehicleNumber, setVehicleNumber] = useState("");
  const [details, setDetails] = useState("");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  // Records state
  const [records, setRecords] = useState<VehicleRecordItem[]>([]);
  const [loadingRecords, setLoadingRecords] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  const fetchRecords = useCallback(async (q: string) => {
    setLoadingRecords(true);
    try {
      const url = q.trim()
        ? `/api/records?q=${encodeURIComponent(q.trim())}`
        : "/api/records";
      const res = await fetch(url);
      if (res.status === 401) {
        router.refresh();
        return;
      }
      const data = await res.json();
      if (res.ok && Array.isArray(data.records)) {
        setRecords(data.records);
      }
    } finally {
      setLoadingRecords(false);
    }
  }, [router]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchRecords(searchQuery);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery, fetchRecords]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);
    setSubmitting(true);

    try {
      let photoPath: string | null = null;

      if (photoFile) {
        const uploadData = new FormData();
        uploadData.append("photo", photoFile);

        const uploadRes = await fetch("/api/upload", {
          method: "POST",
          body: uploadData,
        });
        const uploadJson = await uploadRes.json();
        if (!uploadRes.ok) {
          setFormError(uploadJson.error || "Photo upload failed");
          return;
        }
        photoPath = uploadJson.photoPath;
      }

      const res = await fetch("/api/records", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          personName,
          phone,
          vehicleType,
          vehicleNumber,
          photoPath,
          details,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || "Failed to save record");
        return;
      }

      setPersonName("");
      setPhone("");
      setVehicleNumber("");
      setDetails("");
      setPhotoFile(null);
      setPhotoPreview(null);
      setFormSuccess("Record saved successfully.");
      await fetchRecords(searchQuery);
    } catch {
      setFormError("Network error while saving record.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/records/${id}`, { method: "DELETE" });
    if (res.ok) {
      setRecords((prev) => prev.filter((item) => item.id !== id));
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5">
          <div>
            <h1 className="text-lg font-semibold text-slate-900">
              Vehicle &amp; Person Track Record
            </h1>
            <p className="text-xs text-slate-500">Signed in as {userPhone}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-6 px-4 py-6 lg:grid-cols-12">
        {/* Left: Entry Form */}
        <section className="lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-5">
              <PlusCircle className="h-5 w-5 text-indigo-600" />
              <h2 className="text-base font-semibold text-slate-900">
                New Entry
              </h2>
            </div>

            {formError && (
              <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700">
                {formError}
              </div>
            )}
            {formSuccess && (
              <div className="mb-4 rounded-lg bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-sm text-emerald-700">
                {formSuccess}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Vehicle Type
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setVehicleType("car")}
                    className={`inline-flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition ${
                      vehicleType === "car"
                        ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                        : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <Car className="h-4 w-4" />
                    Car
                  </button>
                  <button
                    type="button"
                    onClick={() => setVehicleType("bike")}
                    className={`inline-flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition ${
                      vehicleType === "bike"
                        ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                        : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <Bike className="h-4 w-4" />
                    Bike
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="vehicle-number"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Car / Bike Number
                </label>
                <input
                  id="vehicle-number"
                  type="text"
                  required
                  placeholder="MH 12 AB 1234"
                  value={vehicleNumber}
                  onChange={(e) =>
                    setVehicleNumber(e.target.value.toUpperCase())
                  }
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm font-mono uppercase text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div>
                <label
                  htmlFor="person-name"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Person Name
                </label>
                <input
                  id="person-name"
                  type="text"
                  required
                  placeholder="Full name"
                  value={personName}
                  onChange={(e) => setPersonName(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div>
                <label
                  htmlFor="person-phone"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Phone Number
                </label>
                <input
                  id="person-phone"
                  type="tel"
                  required
                  placeholder="9876543210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <CameraCapture
                previewUrl={photoPreview}
                onCapture={(file, url) => {
                  setPhotoFile(file);
                  setPhotoPreview(url);
                }}
              />

              <div>
                <label
                  htmlFor="person-details"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Person / Visit Details
                </label>
                <textarea
                  id="person-details"
                  rows={3}
                  placeholder="Purpose, address, ID notes, or remarks..."
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60 transition"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Record
              </button>
            </form>
          </div>
        </section>

        {/* Right: Records List */}
        <section className="lg:col-span-7 space-y-4">
          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              placeholder="Search by car/bike number, phone, or person name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          {loadingRecords ? (
            <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-12 text-sm text-slate-500">
              <Loader2 className="h-5 w-5 animate-spin mr-2" />
              Loading records...
            </div>
          ) : records.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-12 text-center text-sm text-slate-500">
              No records found. Add your first vehicle &amp; person entry.
            </div>
          ) : (
            <div className="space-y-3">
              {records.map((rec) => (
                <article
                  key={rec.id}
                  className="flex flex-col sm:flex-row gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                >
                  {rec.photoUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={rec.photoUrl}
                      alt={rec.personName}
                      className="h-28 w-full sm:w-28 rounded-xl object-cover border border-slate-200 shrink-0"
                    />
                  ) : (
                    <div className="h-28 w-full sm:w-28 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-xs text-slate-400 shrink-0">
                      No photo
                    </div>
                  )}

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-semibold font-mono text-indigo-700 border border-indigo-200">
                          {rec.vehicleType === "bike" ? (
                            <Bike className="h-3.5 w-3.5" />
                          ) : (
                            <Car className="h-3.5 w-3.5" />
                          )}
                          {rec.vehicleNumber}
                        </span>
                        <span className="text-xs text-slate-400">
                          {new Date(rec.createdAt).toLocaleString()}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDelete(rec.id)}
                        aria-label="Delete record"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 transition"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-2 space-y-1 text-sm text-slate-700">
                      <p className="flex items-center gap-1.5 font-medium text-slate-900">
                        <User className="h-3.5 w-3.5 text-slate-400" />
                        {rec.personName}
                      </p>
                      <p className="flex items-center gap-1.5 text-slate-600">
                        <Phone className="h-3.5 w-3.5 text-slate-400" />
                        {rec.phone}
                      </p>
                      {rec.details && (
                        <p className="text-xs text-slate-500 pt-1 whitespace-pre-line">
                          {rec.details}
                        </p>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
