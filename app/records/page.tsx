import RecordsClient from "@/components/RecordsClient";

export default function RecordsPage() {
  return (
    <div className="mx-auto max-w-[1400px] px-6 py-10">
      <div className="mb-8 space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Records</h1>
        <p className="text-sm text-muted-foreground">
          Search past uploads and mark items as ordered.
        </p>
      </div>
      <RecordsClient />
    </div>
  );
}
