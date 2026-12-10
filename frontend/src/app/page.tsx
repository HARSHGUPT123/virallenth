"use client";

import { useEffect, useState } from "react";

export default function Home() {
  const [status, setStatus] = useState("Checking connection...");

  useEffect(() => {
    fetch("/api/health")
      .then((res) => {
        if (!res.ok) {
          throw new Error("Backend unavailable");
        }
        return res.json();
      })
      .then((data) => {
        setStatus(
          data.success
            ? "Backend connected successfully"
            : "Backend connection failed"
        );
      })
      .catch(() => {
        setStatus("Backend connection failed");
      });
  }, []);

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <nav className="flex items-center justify-between border-b border-slate-800 px-6 py-5 md:px-12">
        <h1 className="text-2xl font-bold">
          Viral<span className="text-indigo-400">lenth</span>
        </h1>

        <span className="rounded-full border border-slate-700 px-4 py-2 text-sm">
          Version 1.0
        </span>
      </nav>

      <section className="mx-auto flex min-h-[85vh] max-w-5xl flex-col items-center justify-center px-6 py-16 text-center">

        <div className="mb-8 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-5 py-2 text-sm text-indigo-300">
          AI-Powered Document Intelligence
        </div>

        <h2 className="text-5xl font-bold leading-tight md:text-7xl">
          Your documents.
          <br />
          <span className="text-indigo-400">
            Your answers.
          </span>
        </h2>

        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-slate-400">
          Transform your documents into knowledge.
          Ask questions and discover answers backed by
          verifiable sources.
        </p>

        <div className="mt-12 grid w-full gap-5 md:grid-cols-3">
          {[
            ["Private", "Your personal document workspace."],
            ["Intelligent", "AI-powered document retrieval."],
            ["Reliable", "Answers with source citations."],
          ].map(([title, description]) => (
            <div
              key={title}
              className="rounded-2xl border border-slate-800 bg-slate-900 p-6"
            >
              <h3 className="text-lg font-semibold text-indigo-300">
                {title}
              </h3>
              <p className="mt-3 text-sm text-slate-400">
                {description}
              </p>
            </div>
          ))}
        </div>

        <div
          className={`mt-10 rounded-full border px-5 py-3 text-sm ${
            status === "Backend connected successfully"
              ? "border-green-500/30 bg-green-500/10 text-green-400"
              : "border-yellow-500/30 bg-yellow-500/10 text-yellow-400"
          }`}
        >
          {status}
        </div>

      </section>
    </main>
  );
}
