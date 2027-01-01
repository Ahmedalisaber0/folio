import Link from "next/link";

export default function DocumentNotFound() {
  return (
    <main className="not-found-page">
      <div className="not-found-card">
        <span className="brand-mark" aria-hidden="true">f</span>
        <p className="eyebrow">DOCUMENT UNAVAILABLE</p>
        <h1>This page isn’t here.</h1>
        <p>The document may have been deleted, or you may not have access to it.</p>
        <Link className="button button-dark" href="/">Back to your documents</Link>
      </div>
    </main>
  );
}
