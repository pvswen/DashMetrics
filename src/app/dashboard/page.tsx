import { redirect } from "next/navigation";

import { DashboardView } from "@/components/DashboardView";
import { fetchDashboardDatasets } from "@/lib/supabase/dashboard-data";
import { createClient } from "@/lib/supabase/server";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const datasets = await fetchDashboardDatasets(supabase);

  return <DashboardView initialDatasets={datasets} userEmail={user.email} />;
}
