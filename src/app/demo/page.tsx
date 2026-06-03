import { DashboardView } from "@/components/DashboardView";
import { portfolioDemoDataset } from "@/lib/demo-data";

export default function DemoPage() {
  return <DashboardView initialDatasets={[portfolioDemoDataset]} readOnly userEmail="Demo" />;
}
