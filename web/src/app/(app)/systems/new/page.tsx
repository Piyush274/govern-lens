"use client";

import { useRouter } from "next/navigation";
import { SystemForm } from "@/components/system-form";
import { card } from "@/components/ui";

export default function NewSystemPage() {
  const router = useRouter();
  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold">Register an AI system</h1>
      <p className="mt-1 mb-6 text-muted">Describe it first. You will assess its risks on the next screen.</p>
      <div className={`${card} p-6`}>
        <SystemForm onSaved={(system) => router.push(`/systems/${system.id}`)} />
      </div>
    </div>
  );
}
