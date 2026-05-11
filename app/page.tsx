import Link from "next/link";
import { Upload, Search } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export default function Home() {
  return (
    <div className="mx-auto max-w-4xl px-6 py-20">
      <div className="mb-12 space-y-2 text-center">
        <h1 className="text-4xl font-bold tracking-tight">Price Sheet Tracker</h1>
        <p className="text-muted-foreground">
          Upload daily spreadsheets, browse history, track what's been ordered.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Link href="/upload">
          <Card className="transition-colors hover:border-neutral-700 hover:bg-neutral-900/40">
            <CardHeader>
              <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                <Upload className="h-5 w-5 text-primary" />
              </div>
              <CardTitle>Upload</CardTitle>
              <CardDescription>
                Drop an .xlsx file and save its rows under today's batch.
              </CardDescription>
            </CardHeader>
          </Card>
        </Link>

        <Link href="/records">
          <Card className="transition-colors hover:border-neutral-700 hover:bg-neutral-900/40">
            <CardHeader>
              <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                <Search className="h-5 w-5 text-primary" />
              </div>
              <CardTitle>Records</CardTitle>
              <CardDescription>
                Filter by date, code, or name. Mark items as ordered.
              </CardDescription>
            </CardHeader>
          </Card>
        </Link>
      </div>
    </div>
  );
}
