import { SourceForm } from "@/components/features/growth/SourceForm";
import { SourceList } from "@/components/features/growth/SourceList";
import { AdminShell } from "@/components/layout/AdminShell";
import { Card } from "@/components/ui/Card";
import { sourcesCopy } from "@/lib/i18n/mn/growth";
import { listSources } from "@/server/services/growth.service";

// /admin/sources (admin only, AC-M1-27, AC-M1-42): create sources and download QR codes.
export default async function SourcesPage() {
  const sources = await listSources();
  return (
    <AdminShell level="admin">
      <h1 className="mb-4 text-2xl font-bold text-gray-900">{sourcesCopy.title}</h1>
      <div className="flex flex-col gap-4">
        <Card title={sourcesCopy.createTitle}>
          <SourceForm />
        </Card>
        <section aria-labelledby="sources-list">
          <h2 id="sources-list" className="mb-2 text-lg font-semibold text-gray-900">{sourcesCopy.listTitle}</h2>
          {sources.ok ? <SourceList rows={sources.data} /> : <p role="alert">{sources.error.message}</p>}
        </section>
      </div>
    </AdminShell>
  );
}
