import JailbreakClient from "./JailbreakClient";

export const metadata = {
  title: "Jailbreak Catalog | ZR-ROUTER",
  description: "Browse the bundled prompt collection, match it to a model, and feed it into templates or injections - manually or automatically.",
};

export default function JailbreakPage() {
  return <JailbreakClient />;
}
