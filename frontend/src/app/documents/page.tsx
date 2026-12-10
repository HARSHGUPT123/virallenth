"use client";

import {
  useEffect,
  useState,
  useCallback,
} from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  ArrowLeft,
  UploadCloud,
  FileText,
  Trash2,
  RefreshCw,
  Loader2,
  Files,
} from "lucide-react";

import { apiRequest } from "@/lib/api";

interface DocumentItem {
  id: string;
  title: string;
  original_filename: string;
  current_version: number;
  page_count: number;
  file_size: number | string;
  status: string;
  updated_at: string;
}

export default function DocumentsPage() {
  const router = useRouter();

  const [documents, setDocuments] =
    useState<DocumentItem[]>([]);

  const [file, setFile] =
    useState<File | null>(null);

  const [title, setTitle] = useState("");

  const [loading, setLoading] = useState(true);

  const [busy, setBusy] = useState(false);

  const [error, setError] = useState("");

  const [success, setSuccess] = useState("");

  function authHeaders() {
    return {
      Authorization:
        `Bearer ${sessionStorage.getItem("virallenth_token")}`,
    };
  }

  const loadDocuments = useCallback(async () => {
    const token = sessionStorage.getItem(
      "virallenth_token"
    );

    if (!token) {
      router.replace("/login");
      return;
    }

    try {
      const data = await apiRequest("/documents", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setDocuments(data.documents);

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load documents"
      );

    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadDocuments();
  }, [loadDocuments]);

  async function handleUpload(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    if (!file || busy) return;

    setError("");
    setSuccess("");
    setBusy(true);

    const form = e.currentTarget;

    try {
      const formData = new FormData();

      formData.append("file", file);

      if (title.trim()) {
        formData.append("title", title.trim());
      }

      const data = await apiRequest("/documents", {
        method: "POST",
        headers: authHeaders(),
        body: formData,
      });

      setSuccess(data.message);
      setFile(null);
      setTitle("");
      form.reset();

      await loadDocuments();

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Upload failed"
      );

    } finally {
      setBusy(false);
    }
  }

  async function replaceDocument(
    id: string,
    replacement: File
  ) {
    if (busy) return;

    setBusy(true);
    setError("");
    setSuccess("");

    try {
      const formData = new FormData();

      formData.append("file", replacement);

      const data = await apiRequest(
        `/documents/${id}/replace`,
        {
          method: "PUT",
          headers: authHeaders(),
          body: formData,
        }
      );

      setSuccess(
        `${data.message}. Version ${data.version} is now active.`
      );

      await loadDocuments();

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Replacement failed"
      );

    } finally {
      setBusy(false);
    }
  }

  async function deleteDocument(
    id: string,
    title: string
  ) {
    if (busy) return;

    if (
      !window.confirm(
        `Permanently delete "${title}" and all its versions?`
      )
    ) {
      return;
    }

    setBusy(true);
    setError("");
    setSuccess("");

    try {
      const data = await apiRequest(
        `/documents/${id}`,
        {
          method: "DELETE",
          headers: authHeaders(),
        }
      );

      setSuccess(data.message);

      await loadDocuments();

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Deletion failed"
      );

    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white">

      <header className="flex items-center justify-between border-b border-slate-800 px-6 py-5">

        <Link
          href="/dashboard"
          className="flex items-center gap-2 text-slate-400 hover:text-white"
        >
          <ArrowLeft size={20} />
          Dashboard
        </Link>

        <h1 className="text-xl font-bold">
          Viral<span className="text-indigo-400">lenth</span>
        </h1>

      </header>

      <div className="mx-auto max-w-6xl p-6 md:p-10">

        <h2 className="text-3xl font-bold">
          My documents
        </h2>

        <p className="mt-2 text-slate-400">
          Upload and manage your private knowledge base.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-red-800 bg-red-950/40 p-4 text-red-400"
          >
            {error}
          </div>
        )}

        {success && (
          <div
            role="status"
            className="mt-5 rounded-xl border border-emerald-800 bg-emerald-950/40 p-4 text-emerald-400"
          >
            {success}
          </div>
        )}

        <form
          onSubmit={handleUpload}
          className="mt-8 rounded-2xl border border-slate-800 bg-slate-900 p-6"
        >

          <UploadCloud
            size={36}
            className="text-indigo-400"
          />

          <h3 className="mt-4 text-xl font-semibold">
            Upload a PDF
          </h3>

          <p className="mt-2 text-sm text-slate-400">
            PDF files only. Maximum size: 20 MB.
          </p>

          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Document title (optional)"
            maxLength={255}
            className="mt-5 w-full rounded-xl border border-slate-700 bg-slate-950 p-3 outline-none focus:border-indigo-500"
          />

          <input
            type="file"
            accept=".pdf,application/pdf"
            required
            disabled={busy}
            onChange={(e) =>
              setFile(e.target.files?.[0] || null)
            }
            className="mt-4 block w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm file:mr-4 file:rounded-lg file:border-0 file:bg-indigo-600 file:px-4 file:py-2 file:text-white"
          />

          <button
            type="submit"
            disabled={!file || busy}
            className="mt-5 flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 font-semibold hover:bg-indigo-500 disabled:opacity-50"
          >
            {busy ? (
              <Loader2
                size={20}
                className="animate-spin"
              />
            ) : (
              <UploadCloud size={20} />
            )}

            {busy ? "Processing..." : "Upload document"}
          </button>

        </form>

        <div className="mt-10 flex items-center justify-between">

          <h3 className="text-xl font-semibold">
            Your documents ({documents.length})
          </h3>

          <button
            onClick={loadDocuments}
            disabled={busy}
            className="text-slate-400 hover:text-white"
            aria-label="Refresh documents"
          >
            <RefreshCw size={20} />
          </button>

        </div>

        {loading ? (
          <Loader2
            className="mx-auto mt-12 animate-spin"
            size={32}
          />
        ) : documents.length === 0 ? (
          <div className="mt-5 rounded-2xl border border-dashed border-slate-700 p-12 text-center">

            <Files
              size={48}
              className="mx-auto text-slate-500"
            />

            <h4 className="mt-4 font-semibold">
              No documents yet
            </h4>

            <p className="mt-2 text-sm text-slate-400">
              Upload your first PDF to get started.
            </p>

          </div>
        ) : (
          <div className="mt-5 space-y-4">

            {documents.map((doc) => (
              <div
                key={doc.id}
                className="flex flex-wrap items-center gap-5 rounded-2xl border border-slate-800 bg-slate-900 p-5"
              >

                <div className="rounded-xl bg-indigo-600/15 p-4">
                  <FileText
                    size={28}
                    className="text-indigo-400"
                  />
                </div>

                <div className="min-w-0 flex-1">

                  <h4 className="break-words font-semibold">
                    {doc.title}
                  </h4>

                  <p className="mt-1 break-all text-sm text-slate-400">
                    {doc.original_filename}
                  </p>

                  <p className="mt-2 text-xs text-slate-500">
                    {doc.page_count} pages ·{" "}
                    {(Number(doc.file_size) / 1024).toFixed(1)} KB
                    {" · "}Version {doc.current_version}
                  </p>

                </div>

                <span className="rounded-full border border-emerald-800 bg-emerald-950/40 px-3 py-1 text-xs text-emerald-400">
                  {doc.status}
                </span>

                <label
                  className={`flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-sm ${
                    busy
                      ? "cursor-not-allowed opacity-50"
                      : "cursor-pointer hover:bg-slate-800"
                  }`}
                >
                  <RefreshCw size={16} />
                  Replace

                  <input
                    type="file"
                    accept=".pdf,application/pdf"
                    className="hidden"
                    disabled={busy}
                    onChange={(e) => {
                      const replacement =
                        e.target.files?.[0];

                      if (replacement) {
                        replaceDocument(
                          doc.id,
                          replacement
                        );
                      }

                      e.target.value = "";
                    }}
                  />

                </label>

                <button
                  disabled={busy}
                  onClick={() =>
                    deleteDocument(doc.id, doc.title)
                  }
                  className="rounded-lg border border-red-900 p-2.5 text-red-400 hover:bg-red-950 disabled:opacity-50"
                  aria-label={`Delete ${doc.title}`}
                >
                  <Trash2 size={18} />
                </button>

              </div>
            ))}

          </div>
        )}

      </div>

    </main>
  );
}