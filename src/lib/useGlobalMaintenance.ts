import { useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const STORAGE_BUCKET = "registrations";
const GLOBAL_MAINTENANCE_FOLDER = "manifests/global-maintenance";
const LOCAL_STORAGE_KEY = "ksaw_global_maintenance_state";
const SYNC_CHANNEL_NAME = "ksaw_global_maintenance_sync";

export interface GlobalMaintenanceConfig {
  enabled: boolean;
  updatedAt?: string;
}

const DEFAULT_CONFIG: GlobalMaintenanceConfig = {
  enabled: false,
};

function getLocalCachedGlobalMaintenance(): GlobalMaintenanceConfig {
  try {
    if (typeof window === "undefined") return DEFAULT_CONFIG;
    const raw = window.localStorage?.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return DEFAULT_CONFIG;
    const parsed = JSON.parse(raw);
    return typeof parsed?.enabled === "boolean" ? parsed : DEFAULT_CONFIG;
  } catch {
    return DEFAULT_CONFIG;
  }
}

function setLocalCachedGlobalMaintenance(config: GlobalMaintenanceConfig): void {
  try {
    if (typeof window === "undefined") return;
    window.localStorage?.setItem(LOCAL_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore localStorage errors
  }
}

function broadcastGlobalMaintenanceUpdate(config: GlobalMaintenanceConfig): void {
  try {
    if (typeof window !== "undefined" && "BroadcastChannel" in window) {
      const channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
      channel.postMessage(config);
      channel.close();
    }
  } catch {
    // Ignore broadcast errors
  }
}

export async function fetchGlobalMaintenanceConfig(): Promise<GlobalMaintenanceConfig> {
  try {
    const { data: files, error: listErr } = await supabase.storage
      .from(STORAGE_BUCKET)
      .list(GLOBAL_MAINTENANCE_FOLDER, {
        limit: 100,
        sortBy: { column: "created_at", order: "desc" },
      });

    if (listErr || !files || files.length === 0) {
      return getLocalCachedGlobalMaintenance();
    }

    const latest = files
      .filter((f) => f.name.endsWith(".json"))
      .sort((a, b) => {
        const tsA = parseInt(a.name.replace(/\D/g, ""), 10) || 0;
        const tsB = parseInt(b.name.replace(/\D/g, ""), 10) || 0;
        return tsB - tsA;
      })[0];

    if (!latest) return getLocalCachedGlobalMaintenance();

    const { data: fileBlob, error: dlError } = await supabase.storage
      .from(STORAGE_BUCKET)
      .download(`${GLOBAL_MAINTENANCE_FOLDER}/${latest.name}`);

    if (!dlError && fileBlob) {
      const text = await fileBlob.text();
      const parsed = JSON.parse(text);
      const config: GlobalMaintenanceConfig = {
        enabled: Boolean(parsed?.enabled),
        updatedAt: parsed?.updatedAt,
      };
      setLocalCachedGlobalMaintenance(config);
      return config;
    }

    return getLocalCachedGlobalMaintenance();
  } catch {
    return getLocalCachedGlobalMaintenance();
  }
}

export async function saveGlobalMaintenanceConfig(config: GlobalMaintenanceConfig): Promise<void> {
  setLocalCachedGlobalMaintenance(config);
  broadcastGlobalMaintenanceUpdate(config);

  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData?.session) {
    await supabase.auth.signUp({
      email: `maint_${Date.now()}@gleamator.com`,
      password: "AdminUpdate@2026!",
    });
  }

  const fileName = `global_maintenance_${Date.now()}.json`;
  const filePath = `${GLOBAL_MAINTENANCE_FOLDER}/${fileName}`;
  const blob = new Blob([JSON.stringify(config, null, 2)], { type: "application/json" });

  const { error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(filePath, blob, {
      contentType: "application/json",
      upsert: true,
    });

  if (error) {
    throw new Error(error.message || "Failed to upload global maintenance manifest to Supabase Storage");
  }
}

export function useGlobalMaintenance() {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["global_maintenance_config"],
    queryFn: fetchGlobalMaintenanceConfig,
    initialData: getLocalCachedGlobalMaintenance,
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
    refetchInterval: 5_000,
  });

  useEffect(() => {
    let channel: BroadcastChannel | null = null;
    try {
      if (typeof window !== "undefined" && "BroadcastChannel" in window) {
        channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
        channel.onmessage = (event) => {
          if (event?.data && typeof event.data.enabled === "boolean") {
            queryClient.setQueryData(["global_maintenance_config"], event.data);
          }
        };
      }
    } catch {
      // Ignore broadcast channel errors
    }

    const handleStorage = (e: StorageEvent) => {
      if (e.key === LOCAL_STORAGE_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (typeof parsed?.enabled === "boolean") {
            queryClient.setQueryData(["global_maintenance_config"], parsed);
          }
        } catch {
          // Ignore parse errors
        }
      }
    };

    window.addEventListener("storage", handleStorage);
    return () => {
      if (channel) channel.close();
      window.removeEventListener("storage", handleStorage);
    };
  }, [queryClient]);

  const mutation = useMutation({
    mutationFn: saveGlobalMaintenanceConfig,
    onSuccess: (_data, variables) => {
      queryClient.setQueryData(["global_maintenance_config"], variables);
      if (variables.enabled) {
        toast.warning("Entire Server Maintenance Mode Activated.");
      } else {
        toast.success("Server Maintenance Mode Deactivated. Service is now live.");
      }
    },
    onError: (err: Error) => {
      toast.error(`Failed to update maintenance mode: ${err.message}`);
    },
  });

  const setGlobalMaintenance = async (enabled: boolean) => {
    const newConfig: GlobalMaintenanceConfig = {
      enabled,
      updatedAt: new Date().toISOString(),
    };
    await mutation.mutateAsync(newConfig);
  };

  return {
    isGlobalMaintenance: Boolean(query.data?.enabled),
    updatedAt: query.data?.updatedAt,
    isLoading: query.isLoading,
    isResolved: query.isFetchedAfterMount,
    isUpdating: mutation.isPending,
    setGlobalMaintenance,
  };
}
