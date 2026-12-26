import { Suspense } from "react";
import { StateView } from "@/shared/components/ui";
import ProviderLimits from "../usage/components/ProviderLimits";
import CommunityUsageCard from "./CommunityUsageCard";

export default function QuotaPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-[#263754] bg-[#111a2b] text-[#60a5fa]">
          <svg
            viewBox="0 0 24 24"
            width="22"
            height="22"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 3a9 9 0 1 0 9 9h-9V3zM15 3.5A9 9 0 0 1 20.5 9H15V3.5z" />
          </svg>
        </span>
        <div>
          <h1 className="ui-title" style={{ fontSize: 30 }}>Kuota penyedia</h1>
          <p className="ui-muted">Pantau sisa kuota dan batas penggunaan per koneksi penyedia ZR-ROUTER.</p>
        </div>
      </div>
      <CommunityUsageCard providerId="kryzen-team" />
      <Suspense fallback={<StateView type="loading" title="Memuat kuota ZR" text="Mengambil batas kuota penyedia ZR-ROUTER." />}>
        <ProviderLimits />
      </Suspense>
    </div>
  );
}
