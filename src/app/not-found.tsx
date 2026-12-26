import Link from "next/link";

export default function NotFound() {
  return (
    <div className="wrap grid min-h-svh content-center">
      <h1 className="title">This page does not exist</h1>
      <p className="mt-3 text-ivory-2">The property may have been sold or the address mistyped.</p>
      <Link href="/#collection" className="btn btn-gold mt-8 justify-self-start">See all properties</Link>
    </div>
  );
}
