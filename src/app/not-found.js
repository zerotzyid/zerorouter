import Link from "next/link";
import { StateView } from "@/shared/components/ui";
import "@/shared/components/ui/ui.css";

export default function NotFound() {
  return (
    <main className="ui-auth">
      <StateView
        type="notfound"
        title="Halaman tidak ditemukan"
        text="Alamat ini tidak tersedia atau sudah dipindahkan."
      />
      <div className="ui-row" style={{ justifyContent: "center" }}>
        <Link href="/dashboard" className="ui-btn" data-variant="primary" style={{ display: "inline-flex", alignItems: "center", textDecoration: "none" }}>
          Kembali ke dasbor
        </Link>
      </div>
    </main>
  );
}
