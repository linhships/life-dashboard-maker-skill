import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-md px-6 py-24 text-center">
      <h1 className="text-3xl font-semibold text-slate-900">Nothing here</h1>
      <p className="mt-2 text-sm text-slate-500">This page doesn&apos;t exist.</p>
      <Link href="/" className="mt-6 inline-block text-sm font-medium text-blue-600 hover:underline">
        Back to the start
      </Link>
    </main>
  );
}
