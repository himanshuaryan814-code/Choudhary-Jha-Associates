import { Header, Footer, ArrowLink } from "@/components/chrome";
import { settings } from "@/lib/store";
export default async function Missing() {
  return (
    <>
      <Header />
      <main id="main" className="interior wrap">
        <p className="kicker">404</p>
        <h1>This page is unavailable.</h1>
        <p>
          The link may have changed or the property may have been withdrawn.
        </p>
        <ArrowLink href="/properties">Return to the catalogue</ArrowLink>
      </main>
      <Footer s={await settings()} />
    </>
  );
}
