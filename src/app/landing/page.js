import "server-only";
import landingBody, { LANDING_SCRIPT } from "./markup.js";

// Landing page (also served at `/` by src/app/page.js).
// `landingBody()` is the whole page; the App Router owns <html>/<head>, so
// the webfonts are linked inline inside markup.js and the page CSS is a
// plain <style> tag, scoped to `.landing`.
export const metadata = {
  title: "ZR-ROUTER — satu endpoint untuk semua model AI",
  description:
    "Satu endpoint OpenAI-compatible untuk semua provider AI. Fallback otomatis, kombinasi model, kuota per key, dan dasbor pemakaian di servermu sendiri.",
};

export default function LandingPage() {
  return (
    <>
      {/* markup.js is a server-side template literal — no user input reaches it. */}
      <div className="landing" dangerouslySetInnerHTML={{ __html: landingBody() }} />
      {/* Small inline behaviour: mobile nav toggle. */}
      <script dangerouslySetInnerHTML={{ __html: LANDING_SCRIPT }} />
    </>
  );
}
