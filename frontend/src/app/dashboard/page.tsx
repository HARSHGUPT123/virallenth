"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  FileText,
  MessageSquare,
  LogOut,
  ShieldCheck,
  LayoutDashboard,
  Loader2,
} from "lucide-react";

import { apiRequest } from "@/lib/api";

interface User {
  id: string;
  name: string;
  email: string;
}

export default function DashboardPage() {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = sessionStorage.getItem("virallenth_token");

    if (!token) {
      router.replace("/login");
      return;
    }

    apiRequest("/auth/me", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then((data) => {
        setUser(data.user);
        setLoading(false);
      })
      .catch(() => {
        sessionStorage.removeItem("virallenth_token");
        router.replace("/login");
      });
  }, [router]);

  function logout() {
    sessionStorage.removeItem("virallenth_token");
    router.replace("/login");
  }

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
        <Loader2 className="animate-spin" size={32} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white md:flex">

      <aside className="border-b border-slate-800 bg-slate-900 p-6 md:flex md:min-h-screen md:w-64 md:flex-col md:border-b-0 md:border-r">

        <h1 className="text-2xl font-bold">
          Viral<span className="text-indigo-400">lenth</span>
        </h1>

        <nav className="mt-8 space-y-3">

          <div className="flex items-center gap-3 rounded-xl bg-indigo-600/20 p-3 text-indigo-400">
            <LayoutDashboard size={20} />
            Dashboard
          </div>

          <Link href="/documents" className="flex items-center gap-3 rounded-xl p-3 text-slate-400 hover:bg-slate-800 hover:text-white">
            <FileText size={20} />
            Documents
        </Link>

          <Link
            href="/assistant"
            className="flex items-center gap-3 rounded-xl p-3 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <MessageSquare size={20} />
            AI Assistant
          </Link>

        </nav>

        <div className="mt-8 border-t border-slate-800 pt-5 md:mt-auto">
          <p className="font-semibold">{user.name}</p>
          <p className="break-all text-sm text-slate-400">
            {user.email}
          </p>

          <button
            onClick={logout}
            className="mt-4 flex items-center gap-2 text-red-400 hover:text-red-300"
          >
            <LogOut size={18} />
            Logout
          </button>
        </div>

      </aside>

      <main className="flex-1 p-6 md:p-10">

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold">
              Welcome, {user.name}
            </h2>

            <p className="mt-2 text-slate-400">
              Manage your personal AI document workspace.
            </p>
          </div>
          <div className="mt-6 rounded-2xl border border-indigo-500/20 bg-indigo-600/10 p-6">

            <h2 className="text-xl font-bold text-white">
              Your AI Knowledge Assistant
            </h2>

            <p className="mt-2 text-sm text-slate-400">
              Ask questions about your uploaded documents
              and receive answers with source citations.
            </p>

            <Link
              href="/assistant"
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-500"
            >
              <MessageSquare size={18} />
              Launch AI Assistant
            </Link>

          </div>

          <div className="flex items-center gap-2 rounded-full border border-emerald-800 bg-emerald-950/40 px-4 py-2 text-sm text-emerald-400">
            <ShieldCheck size={18} />
            Authenticated
          </div>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-3">

          {[
            { label: "Total documents", value: "0" },
            { label: "Questions asked", value: "0" },
            { label: "Active documents", value: "0" },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-2xl border border-slate-800 bg-slate-900 p-6"
            >
              <p className="text-sm text-slate-400">
                {item.label}
              </p>

              <p className="mt-3 text-4xl font-bold">
                {item.value}
              </p>
            </div>
          ))}

        </div>

        <div className="mt-8 rounded-2xl border border-dashed border-slate-700 bg-slate-900/50 p-12 text-center">

          <FileText
            size={48}
            className="mx-auto text-indigo-400"
          />

          <h3 className="mt-5 text-xl font-semibold">
            Your document workspace
          </h3>

          <p className="mt-2 text-slate-400">
            Upload PDFs to build your personal knowledge base.
          </p>

          <Link href="/documents" className="mt-6 inline-block rounded-xl bg-indigo-600 px-6 py-3 font-semibold hover:bg-indigo-500"
            >
            Manage documents
          </Link>

        </div>

      </main>
      
    </div>
    
  );
}