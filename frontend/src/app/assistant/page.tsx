
"use client";

import {
  useEffect,
  useState,
  useRef,
  type FormEvent,
} from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  BrainCircuit,
  LayoutDashboard,
  Files,
  MessageSquare,
  Plus,
  Send,
  Loader2,
  Database,
  FileText,
  ShieldCheck,
  UserRound,
  Bot,
  LogOut,
  Menu,
  X,
} from "lucide-react";

import { apiRequest } from "@/lib/api";

interface Citation {
  sourceId: string;
  documentId: string;
  title: string;
  filename: string;
  version: number;
  page: number;
  quote: string;
}

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations?: Citation[];
  supported?: boolean;
}

interface User {
  id: string;
  name: string;
  email: string;
}

export default function AssistantPage() {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [indexing, setIndexing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [indexStatus, setIndexStatus] = useState("");
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const bottomRef = useRef<HTMLDivElement>(null);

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
      })
      .catch(() => {
        sessionStorage.removeItem("virallenth_token");
        router.replace("/login");
      })
      .finally(() => {
        setLoading(false);
      });
  }, [router]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, busy]);

  function authHeaders() {
    const token = sessionStorage.getItem("virallenth_token");

    if (!token) {
      router.replace("/login");
      throw new Error("Please log in again");
    }

    return {
      Authorization: `Bearer ${token}`,
    };
  }

  function logout() {
    sessionStorage.removeItem("virallenth_token");
    router.replace("/login");
  }

  function newChat() {
    if (busy || indexing) return;

    setMessages([]);
    setQuestion("");
    setError("");
    setSidebarOpen(false);
  }

  async function syncDocuments() {
    if (indexing || busy) return;

    setIndexing(true);
    setError("");
    setIndexStatus("Preparing your knowledge base...");

    try {
      let remaining = 1;
      let totalPages = 0;

      while (remaining > 0) {
        const data = await apiRequest("/ai/index", {
          method: "POST",
          headers: authHeaders(),
        });

        totalPages += data.indexedPages;
        remaining = data.remainingPages;

        setIndexStatus(
          `${totalPages} pages indexed. ${remaining} remaining.`
        );

        if (remaining > 0 && data.indexedPages === 0) {
          throw new Error("Indexing could not make progress");
        }

        if (remaining > 0) {
          await new Promise((resolve) =>
            setTimeout(resolve, 1000)
          );
        }
      }

      setIndexStatus(
        "Synchronization complete. You can ask questions."
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Indexing failed"
      );

      setIndexStatus(
        "Synchronization paused. Click Sync documents to retry."
      );
    } finally {
      setIndexing(false);
    }
  }

  async function sendQuestion(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const text = question.trim();

    if (!text || busy || indexing) return;

    setError("");
    setQuestion("");
    setBusy(true);

    const messageId = crypto.randomUUID();

    setMessages((previous) => [
      ...previous,
      {
        id: messageId,
        role: "user",
        content: text,
      },
    ]);

    try {
      const data = await apiRequest("/ai/ask", {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({
          question: text,
        }),
      });

      setMessages((previous) => [
        ...previous,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: data.answer,
          citations: data.citations || [],
          supported: data.supported,
        },
      ]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to generate an answer"
      );

      setMessages((previous) =>
        previous.filter((message) => message.id !== messageId)
      );

      setQuestion(text);
    } finally {
      setBusy(false);
    }
  }

  if (loading || !user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
        <Loader2 className="animate-spin text-indigo-400" size={36} />
      </main>
    );
  }

  return (
    <main className="flex h-dvh overflow-hidden bg-slate-950 text-white">

      {/* Mobile overlay */}

      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/60 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-800 bg-slate-900 p-5 transition-transform md:static md:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <div className="rounded-xl bg-indigo-600 p-2">
              <BrainCircuit size={24} />
            </div>

            <span className="text-xl font-bold">
              Virallenth
            </span>
          </Link>

          <button
            aria-label="Close menu"
            className="md:hidden"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={22} />
          </button>
        </div>

        <button
          onClick={newChat}
          disabled={busy || indexing}
          className="mt-8 flex items-center justify-center gap-2 rounded-xl bg-indigo-600 p-3 font-medium hover:bg-indigo-500 disabled:opacity-50"
        >
          <Plus size={20} />
          New chat
        </button>

        <nav className="mt-8 space-y-2">
          <Link
            href="/dashboard"
            className="flex items-center gap-3 rounded-xl p-3 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <LayoutDashboard size={20} />
            Dashboard
          </Link>

          <Link
            href="/documents"
            className="flex items-center gap-3 rounded-xl p-3 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <Files size={20} />
            Documents
          </Link>

          <Link
            href="/assistant"
            className="flex items-center gap-3 rounded-xl bg-indigo-600/20 p-3 text-indigo-300"
          >
            <MessageSquare size={20} />
            AI Assistant
          </Link>
        </nav>

        <div className="mt-auto border-t border-slate-800 pt-5">
          <div className="flex items-center gap-3">
            <div className="rounded-full bg-slate-800 p-3">
              <UserRound size={22} />
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">
                {user.name}
              </p>

              <p className="truncate text-xs text-slate-400">
                {user.email}
              </p>
            </div>
          </div>

          <button
            onClick={logout}
            className="mt-4 flex w-full items-center gap-3 rounded-xl p-3 text-sm text-red-400 hover:bg-red-500/10"
          >
            <LogOut size={18} />
            Logout
          </button>
        </div>
      </aside>

      {/* Main assistant */}

      <section className="flex min-w-0 flex-1 flex-col">

        <header className="flex items-center justify-between gap-4 border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-3">
            <button
              aria-label="Open menu"
              onClick={() => setSidebarOpen(true)}
              className="md:hidden"
            >
              <Menu size={24} />
            </button>

            <BrainCircuit className="text-indigo-400" size={28} />

            <div>
              <h1 className="text-lg font-bold">
                Virallenth AI
              </h1>

              <p className="text-xs text-slate-400">
                Your private document assistant
              </p>
            </div>
          </div>

          <span className="hidden items-center gap-2 rounded-full bg-emerald-500/10 px-3 py-2 text-xs text-emerald-400 sm:flex">
            <ShieldCheck size={15} />
            Authenticated
          </span>
        </header>

        {/* Chat content */}

        <div className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-5xl p-4 md:p-8">

            {/* Knowledge base */}

            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="flex items-center gap-2 font-semibold">
                    <Database size={20} className="text-indigo-400" />
                    Knowledge base
                  </h2>

                  <p className="mt-2 text-sm text-slate-400">
                    Sync your documents after uploading or replacing PDFs.
                  </p>
                </div>

                <button
                  onClick={syncDocuments}
                  disabled={indexing || busy}
                  className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-medium hover:bg-indigo-500 disabled:opacity-50"
                >
                  {indexing ? (
                    <Loader2 size={18} className="animate-spin" />
                  ) : (
                    <Database size={18} />
                  )}

                  {indexing ? "Indexing..." : "Sync documents"}
                </button>
              </div>

              {indexStatus && (
                <p
                  role="status"
                  className="mt-4 text-sm text-indigo-300"
                >
                  {indexStatus}
                </p>
              )}
            </div>

            {/* Error message */}

            {error && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-red-800 bg-red-950/40 p-4 text-sm text-red-400"
              >
                {error}
              </div>
            )}

            {/* Empty chat */}

            {messages.length === 0 && (
              <div className="py-14 text-center">
                <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-indigo-600/15">
                  <BrainCircuit size={45} className="text-indigo-400" />
                </div>

                <h2 className="mt-6 text-3xl font-bold">
                  How can I help you?
                </h2>

                <p className="mx-auto mt-3 max-w-lg text-slate-400">
                  Ask questions about your uploaded documents
                  and receive answers with verifiable source citations.
                </p>

                <div className="mx-auto mt-8 grid max-w-2xl gap-3 sm:grid-cols-2">
                  {[
                    "What is the main topic of my document?",
                    "What are the key findings?",
                    "What deadlines are mentioned?",
                    "What are the main recommendations?",
                  ].map((suggestion) => (
                    <button
                      key={suggestion}
                      disabled={indexing || busy}
                      onClick={() => setQuestion(suggestion)}
                      className="rounded-xl border border-slate-800 bg-slate-900 p-4 text-left text-sm text-slate-300 transition hover:border-indigo-500 hover:bg-slate-800 disabled:opacity-50"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Chat messages */}

            <div className="mt-8 space-y-6">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex items-start gap-3 ${
                    message.role === "user"
                      ? "justify-end"
                      : "justify-start"
                  }`}
                >
                  {message.role === "assistant" && (
                    <div className="shrink-0 rounded-xl bg-indigo-600/20 p-3">
                      <Bot size={22} className="text-indigo-400" />
                    </div>
                  )}

                  <div
                    className={`min-w-0 max-w-[85%] rounded-2xl p-5 ${
                      message.role === "user"
                        ? "bg-indigo-600"
                        : "border border-slate-800 bg-slate-900"
                    }`}
                  >
                    {message.role === "assistant" && (
                      <p className="mb-3 text-xs font-semibold text-indigo-400">
                        VIRALLENTH AI
                      </p>
                    )}

                    <p className="whitespace-pre-wrap break-words text-sm leading-relaxed md:text-base">
                      {message.content}
                    </p>

                    {message.role === "assistant" &&
                      message.supported === false && (
                        <p className="mt-4 rounded-lg bg-amber-500/10 p-3 text-xs text-amber-400">
                          Insufficient supporting evidence found.
                        </p>
                      )}

                    {/* Source citations */}

                    {!!message.citations?.length && (
                      <div className="mt-5 border-t border-slate-700 pt-4">
                        <h3 className="flex items-center gap-2 text-sm font-semibold text-indigo-300">
                          <ShieldCheck size={18} />
                          Source citations
                        </h3>

                        <div className="mt-3 space-y-3">
                          {message.citations.map((citation, index) => (
                            <details
                              key={`${citation.sourceId}-${index}`}
                              className="rounded-xl border border-slate-700 bg-slate-950 p-4"
                            >
                              <summary className="cursor-pointer text-sm">
                                <span className="font-semibold text-indigo-400">
                                  [{citation.sourceId}]
                                </span>{" "}

                                {citation.title}

                                <span className="ml-2 text-xs text-slate-400">
                                  Page {citation.page}
                                  {" · "}
                                  Version {citation.version}
                                </span>
                              </summary>

                              <p className="mt-4 flex items-center gap-2 break-all text-xs text-slate-500">
                                <FileText size={16} />
                                {citation.filename}
                              </p>

                              <blockquote className="mt-3 border-l-2 border-indigo-500 pl-3 text-sm leading-relaxed text-slate-300">
                                {citation.quote}
                              </blockquote>
                            </details>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {message.role === "user" && (
                    <div className="shrink-0 rounded-xl bg-slate-800 p-3">
                      <UserRound size={22} />
                    </div>
                  )}
                </div>
              ))}

              {/* Loading indicator */}

              {busy && (
                <div className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900 p-4 text-sm text-slate-400">
                  <Loader2
                    size={22}
                    className="animate-spin text-indigo-400"
                  />

                  Searching your documents and generating an answer...
                </div>
              )}

              <div ref={bottomRef} />
            </div>
          </div>
        </div>

        {/* Message input */}

        <footer className="border-t border-slate-800 bg-slate-950 p-4">
          <form
            onSubmit={sendQuestion}
            className="mx-auto flex max-w-5xl items-end gap-3"
          >
            <textarea
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => {
                if (
                  e.key === "Enter" &&
                  !e.shiftKey &&
                  !e.nativeEvent.isComposing
                ) {
                  e.preventDefault();
                  e.currentTarget.form?.requestSubmit();
                }
              }}
              placeholder="Ask a question about your documents..."
              rows={2}
              maxLength={2000}
              disabled={busy || indexing}
              className="min-w-0 flex-1 resize-none rounded-xl border border-slate-700 bg-slate-900 p-4 text-sm outline-none focus:border-indigo-500"
            />

            <button
              type="submit"
              aria-label="Send question"
              disabled={!question.trim() || busy || indexing}
              className="rounded-xl bg-indigo-600 p-4 hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy ? (
                <Loader2 size={22} className="animate-spin" />
              ) : (
                <Send size={22} />
              )}
            </button>
          </form>

          <p className="mt-3 text-center text-xs text-slate-500">
            AI answers may contain errors. Always verify the original sources.
          </p>
        </footer>
      </section>
    </main>
  );
}
