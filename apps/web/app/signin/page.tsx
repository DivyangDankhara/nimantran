import Link from "next/link";
import { SignInForm } from "@/features/auth/sign-in-form";

export default function SignInPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-cream-50 p-6">
      <Link href="/" className="font-serif text-xl font-semibold text-maroon-900">
        <span className="text-gold-500">✦</span> Nimantran
      </Link>

      <SignInForm redirectTo="/app" />

      <p className="text-sm text-stone-500">
        Just exploring?{" "}
        <Link
          href="/app"
          className="font-medium text-maroon-800 underline-offset-4 hover:underline"
        >
          Continue as guest →
        </Link>
      </p>
    </main>
  );
}
