import CompareClient from "@/components/CompareClient";

export default function ComparePage() {
  return (
    <div className="mx-auto max-w-[1400px] px-6 py-10">
      <div className="mb-8 space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Compare</h1>
        <p className="text-sm text-muted-foreground">
          Avoid re-ordering items that are already in transit from a previous sheet.
        </p>
      </div>
      <CompareClient />
    </div>
  );
}
