import { notFound } from "next/navigation";

import { DashboardView } from "@/components/DashboardView";
import { fetchPublicDashboardDataset } from "@/lib/supabase/dashboard-data";
import { createClient } from "@/lib/supabase/server";

interface SharePageProps {
  params: Promise<{
    shareToken: string;
  }>;
}

export default async function SharePage({ params }: SharePageProps) {
  const { shareToken } = await params;
  const supabase = await createClient();
  const dataset = await fetchPublicDashboardDataset(supabase, shareToken);

  if (!dataset) {
    notFound();
  }

  return <DashboardView initialDatasets={[dataset]} readOnly />;
}
