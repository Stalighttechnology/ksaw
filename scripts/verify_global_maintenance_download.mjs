import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = "https://wgtzcjsajncrvibtlhxv.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_ipyAcrU1KLwKoS20uWRBdA_iMVuIWtx";
const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

async function verifyStorageDownload() {
  await supabase.auth.signUp({
    email: `cleanup_${Date.now()}@gleamator.com`,
    password: "AdminUpdate@2026!",
  });

  // Remove the test file we created earlier
  await supabase.storage
    .from("registrations")
    .remove(["manifests/global-maintenance/global_maintenance_1797583204159.json"]);

  // Verify anon download of latest manifest
  const anon = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
  const { data: files, error: listErr } = await anon.storage
    .from("registrations")
    .list("manifests/global-maintenance", { limit: 100 });

  if (listErr) {
    console.error("List error:", listErr);
    return;
  }

  const latest = files
    .filter((f) => f.name.endsWith(".json"))
    .sort((a, b) => {
      const tsA = parseInt(a.name.replace(/\D/g, ""), 10) || 0;
      const tsB = parseInt(b.name.replace(/\D/g, ""), 10) || 0;
      return tsB - tsA;
    })[0];

  console.log("Latest manifest file:", latest?.name);

  const { data: blob, error: dlErr } = await anon.storage
    .from("registrations")
    .download(`manifests/global-maintenance/${latest.name}`);

  console.log("Download error:", dlErr);
  if (blob) {
    console.log("Downloaded content:", await blob.text());
  }
}

verifyStorageDownload().catch(console.error);
