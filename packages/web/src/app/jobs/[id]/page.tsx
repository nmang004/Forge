import { JobPageShell } from "@/components/job-page-shell";

export default async function JobPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <JobPageShell jobId={id} />;
}
