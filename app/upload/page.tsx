import UploadClient from "@/components/UploadClient";

export default function UploadPage() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <div className="mb-8 space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Upload</h1>
        <p className="text-sm text-muted-foreground">
          Import a daily price sheet (.xlsx). Each upload is grouped by its batch date.
        </p>
      </div>
      <UploadClient />
    </div>
  );
}
