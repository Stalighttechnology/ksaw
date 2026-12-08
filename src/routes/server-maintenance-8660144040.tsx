import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { SiteHeader } from "@/components/reg/SiteChrome";
import { useGlobalMaintenance } from "@/lib/useGlobalMaintenance";

const CONTROL_PASSWORD = "Stalight@8660144040";

export const Route = createFileRoute("/server-maintenance-8660144040")({
  component: ServerMaintenanceControlPage,
});

function ServerMaintenanceControlPage() {
  const [password, setPassword] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [error, setError] = useState("");
  const { isGlobalMaintenance, isUpdating, updatedAt, setGlobalMaintenance } = useGlobalMaintenance();

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === CONTROL_PASSWORD) {
      setUnlocked(true);
      setError("");
    } else {
      setError("Incorrect password. Please try again.");
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <SiteHeader />

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-lg overflow-hidden">
          <div className="h-1.5 bg-[#123A6B]" />

          <div className="p-6 sm:p-8 space-y-6">
            <div className="text-center space-y-1">
              <h1 className="text-xl font-extrabold text-[#123A6B]">
                Server Maintenance Control
              </h1>
              <p className="text-xs text-slate-500">
                Authorized access only
              </p>
            </div>

            {!unlocked ? (
              <form onSubmit={handleUnlock} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Enter Password
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError("");
                    }}
                    placeholder="Enter maintenance password"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#123A6B] focus:outline-none focus:ring-2 focus:ring-[#123A6B]/20"
                    autoFocus
                  />
                  {error && (
                    <p className="text-xs font-medium text-red-600">{error}</p>
                  )}
                </div>

                <button
                  type="submit"
                  className="w-full rounded-lg bg-[#123A6B] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0f2f57] transition-colors cursor-pointer"
                >
                  Unlock Control Panel
                </button>
              </form>
            ) : (
              <div className="space-y-5">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-600">Current Server Status:</span>
                    <span
                      className={`inline-flex items-center gap-1.5 font-bold ${
                        isGlobalMaintenance ? "text-amber-700" : "text-emerald-700"
                      }`}
                    >
                      <span
                        className={`h-2 w-2 rounded-full ${
                          isGlobalMaintenance ? "bg-amber-500 animate-pulse" : "bg-emerald-500"
                        }`}
                      />
                      {isGlobalMaintenance ? "UNDER MAINTENANCE" : "LIVE (ONLINE)"}
                    </span>
                  </div>
                  {updatedAt && (
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span>Last Updated:</span>
                      <span>{new Date(updatedAt).toLocaleString()}</span>
                    </div>
                  )}
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">
                  {isGlobalMaintenance
                    ? "The entire application is currently showing the official Server Under Maintenance page to all visitors."
                    : "The application is currently live. Activating maintenance mode will replace all pages with the official Server Under Maintenance screen."}
                </p>

                <button
                  type="button"
                  disabled={isUpdating}
                  onClick={() => setGlobalMaintenance(!isGlobalMaintenance)}
                  className={`w-full rounded-lg px-4 py-2.5 text-sm font-bold text-white transition-colors cursor-pointer disabled:opacity-50 ${
                    isGlobalMaintenance
                      ? "bg-emerald-600 hover:bg-emerald-700"
                      : "bg-amber-600 hover:bg-amber-700"
                  }`}
                >
                  {isUpdating
                    ? "Updating..."
                    : isGlobalMaintenance
                    ? "Turn OFF Maintenance (Restore Service)"
                    : "Turn ON Entire Server Maintenance"}
                </button>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
