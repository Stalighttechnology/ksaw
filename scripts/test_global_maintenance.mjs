import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = "https://wgtzcjsajncrvibtlhxv.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_ipyAcrU1KLwKoS20uWRBdA_iMVuIWtx";
const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

const STORAGE_BUCKET = "registrations";
const GLOBAL_MAINTENANCE_FOLDER = "manifests/global-maintenance";

async function testGlobalMaintenance() {
  console.log("1. Listing existing files in", GLOBAL_MAINTENANCE_FOLDER);
  const { data: files, error: listErr } = await supabase.storage
    .from(STORAGE_BUCKET)
    .list(GLOBAL_MAINTENANCE_FOLDER, {
      limit: 100,
      sortBy: { column: "created_at", order: "desc" },
    });

  console.log("List result (anon):", { files, listErr });

  console.log("\n2. Signing up temp session and testing upload...");
  const { data: authData, error: authErr } = await supabase.auth.signUp({
    email: `maint_test_${Date.now()}@gleamator.com`,
    password: "AdminUpdate@2026!",
  });
  console.log("Auth result:", { hasSession: Boolean(authData?.session), authErr });

  const testConfig = { enabled: false, updatedAt: new Date().toISOString() };
  const fileName = `global_maintenance_${Date.now()}.json`;
  const filePath = `${GLOBAL_MAINTENANCE_FOLDER}/${fileName}`;

  const { data: upData, error: upErr } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(filePath, JSON.stringify(testConfig, null, 2), {
      contentType: "application/json",
      upsert: true,
    });
  console.log("Upload result:", { upData, upErr });

  console.log("\n3. Listing again as anon...");
  const anonClient = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
  const { data: files2, error: listErr2 } = await anonClient.storage
    .from(STORAGE_BUCKET)
    .list(GLOBAL_MAINTENANCE_FOLDER, {
      limit: 100,
      sortBy: { column: "created_at", order: "desc" },
    });
  console.log("Anon list result:", { count: files2?.length, latest: files2?.[0]?.name, listErr2 });
}

testGlobalMaintenance().catch(console.error);
