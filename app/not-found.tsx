import Link from "next/link";

export default function NotFound() {
  return (
    <main className="main notfound">
      <h1>Nothing trending here</h1>
      <p>That page or repository doesn&apos;t exist, or GitHub didn&apos;t know about it.</p>
      <Link href="/" className="btn btn--primary">
        Back to trending
      </Link>
    </main>
  );
}
