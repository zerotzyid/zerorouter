import SetupForm from "./SetupForm";

export const metadata = { title: "Setup — ZR-ROUTER" };

// First-run setup: the dashboard password is created here (working-prompt
// rule — no silent weak default). The guard redirects /dashboard → /setup
// while passwordMustChange is true.
export default function SetupPage() {
  return (
    <main
      style={{
        minHeight: "100vh",
        background: "radial-gradient(60% 50% at 50% 0%, #16233f 0%, #0b1222 70%)",
        display: "grid",
        placeItems: "center",
        padding: 24,
        fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
        color: "#e8eefc",
      }}
    >
      <div style={{ width: "100%", maxWidth: 460 }}>
        <div style={{ textAlign: "center", marginBottom: 28 }}>
          <div style={{ fontSize: 13, letterSpacing: 2, color: "#4f8cff", fontWeight: 700 }}>ZR-ROUTER</div>
          <h1 style={{ margin: "10px 0 6px", fontSize: 28, fontWeight: 700 }}>Setup awal</h1>
          <p style={{ margin: 0, fontSize: 14, color: "#9fb3d9" }}>
            Buat password dashboard untuk memulai. Password disimpan sebagai hash bcrypt.
          </p>
        </div>
        <SetupForm />
      </div>
    </main>
  );
}