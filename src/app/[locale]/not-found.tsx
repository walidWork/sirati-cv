import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="text-sm font-medium tracking-widest text-ink-soft uppercase">404</p>
      <h1 className="font-display text-3xl font-semibold">Page introuvable · Page not found</h1>
      <p className="max-w-md text-ink-soft">
        La page que vous cherchez n&apos;existe pas. The page you are looking for does not
        exist.
      </p>
      <Link
        href="/"
        className="mt-2 rounded-md bg-ink px-4 py-2.5 text-sm font-medium text-white hover:bg-ink/90"
      >
        Retour à l&apos;accueil · Back to home
      </Link>
    </main>
  );
}
