import LandingPage, { metadata as landingMetadata } from "./landing/page.js";

// `/` renders the landing page directly (no redirect). The dashboard stays
// at /dashboard; the landing page's own buttons point there.
export const metadata = landingMetadata;

export default function RootPage() {
  return <LandingPage />;
}
