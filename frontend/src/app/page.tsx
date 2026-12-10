import Link from "next/link";
import {
  ShieldCheck,
  BrainCircuit,
  FileCheck,
} from "lucide-react";

export default function Home() {
  return (
    <main className="min-h-screen bg-slate-950 text-white">

      <header className="flex items-center justify-between border-b border-slate-800 px-6 py-5 md:px-12">

        <h1 className="text-2xl font-bold">
          Viral<span className="text-indigo-400">lenth</span>
        </h1>

        <div className="flex items-center gap-4">
          <Link
            href="/login"
            className="text-sm text-slate-300 hover:text-white"
          >
            Login
          </Link>

          <Link
            href="/signup"
            className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold hover:bg-indigo-500"
          >
            Get started
          </Link>
        </div>

      </header>

      <section className="mx-auto max-w-6xl px-6 py-24 text-center">

        <span className="rounded-full border border-indigo-800 bg-indigo-950/50 px-4 py-2 text-sm text-indigo-300">
          AI-Powered Document Intelligence
        </span>

        <h2 className="mt-10 text-5xl font-bold leading-tight md:text-7xl">
          Your documents.
          <span className="mt-2 block text-indigo-400">
            Your answers.
          </span>
        </h2>

        <p className="mx-auto mt-6 max-w-xl text-lg text-slate-400">
          Transform your documents into knowledge. Ask questions
          and discover answers backed by verifiable sources.
        </p>

        <div className="mt-10 flex justify-center gap-4">

          <Link
            href="/signup"
            className="rounded-xl bg-indigo-600 px-7 py-3 font-semibold hover:bg-indigo-500"
          >
            Create free account
          </Link>

          <Link
            href="/login"
            className="rounded-xl border border-slate-700 px-7 py-3 font-semibold hover:bg-slate-900"
          >
            Sign in
          </Link>

        </div>

        <div className="mt-16 grid gap-5 md:grid-cols-3">

          {[
            {
              icon: ShieldCheck,
              title: "Private",
              description: "Your personal document workspace.",
            },
            {
              icon: BrainCircuit,
              title: "Intelligent",
              description: "AI-powered document retrieval.",
            },
            {
              icon: FileCheck,
              title: "Reliable",
              description: "Answers with source citations.",
            },
          ].map((feature) => (
            <div
              key={feature.title}
              className="rounded-2xl border border-slate-800 bg-slate-900 p-8"
            >
              <feature.icon
                size={32}
                className="mx-auto text-indigo-400"
              />

              <h3 className="mt-4 text-lg font-semibold">
                {feature.title}
              </h3>

              <p className="mt-3 text-sm text-slate-400">
                {feature.description}
              </p>
            </div>
          ))}

        </div>

      </section>
    </main>
  );
}