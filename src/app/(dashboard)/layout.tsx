import { dataSource } from "@/lib/data-source";
import { DatasetProvider } from "@/components/providers/dataset-provider";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const dataset = await dataSource.getFullDataset();

  return (
    <DatasetProvider dataset={dataset}>
      <DashboardShell>{children}</DashboardShell>
    </DatasetProvider>
  );
}
