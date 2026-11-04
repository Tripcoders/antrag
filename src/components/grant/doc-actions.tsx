"use client";

import { useEffect, useRef, useState } from "react";
import { IcCloudUpload, IcDocumentText, IcFileCheck, IcRestart } from "@/components/icons/solar";
import { useGrant } from "@/lib/sim-store";
import { type DocDef, formatSize } from "@/lib/grant-data";
import { fmtStamp } from "@/lib/time";
import { requestUnblock } from "@/lib/unblock";
import { snack } from "./snackbar";
import { Spinner } from "./spinner";

/**
 * DocActions — the real upload & confirm flow for one project document.
 *
 *  · "upload"  → a file card invites the pick; a hidden <input type="file">
 *                opens the OS picker, the transfer animates, then the file
 *                is STAGED — nothing is trusted yet.
 *  · "confirm" → the human can confirm what the agent read, or upload a
 *                newer file (same staged flow).
 *  · staged    → "Confirm & verify" unlocks every agent at once; "Replace"
 *                re-opens the picker.
 *
 * The staged file metadata is persisted to localStorage by the store, so a
 * refresh never loses what was uploaded.
 */
export function DocActions({ doc }: { doc: DocDef }) {
  const { stageDoc, verifyDoc, setView } = useGrant();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [fill, setFill] = useState(false);
  const [uploadingName, setUploadingName] = useState("");
  const [confirming, setConfirming] = useState(false);

  // The progress bar animates 0 → 100% via a transition once mounted.
  useEffect(() => {
    if (!busy) return;
    const raf = requestAnimationFrame(() => setFill(true));
    return () => cancelAnimationFrame(raf);
  }, [busy]);

  const pick = () => inputRef.current?.click();

  /*
   * Confirm → API → unblock. Verifying a document is a real round trip:
   * only when /api/unblock confirms does every agent get access, and the
   * snackbar reports it with a link into the agents view.
   */
  const confirmDoc = async () => {
    if (confirming) return;
    setConfirming(true);
    try {
      const data = await requestUnblock({ action: "verify-doc", docId: doc.id });
      verifyDoc(doc.id);
      snack({
        tone: "success",
        title: "Document verified",
        description: `${data.doc?.name ?? doc.name} — unlocked for all running agents.`,
        actionLabel: "View agents",
        onAction: () => setView("agents"),
      });
    } catch {
      snack({
        tone: "error",
        title: "Could not confirm",
        description: "The document is still unverified — please try again.",
      });
    } finally {
      setConfirming(false);
    }
  };

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const { name, size } = f;
    setUploadingName(name);
    setFill(false);
    setBusy(true);
    // A quiet, honest beat for the transfer — then it is staged, not verified.
    window.setTimeout(() => {
      stageDoc(doc.id, { name, size });
      setBusy(false);
      setFill(false);
      snack({
        tone: "success",
        title: "File staged",
        description: `${name} — confirm & verify to unblock the agents.`,
      });
    }, 1000);
    e.target.value = "";
  };

  const file = doc.status !== "verified" ? doc.file : undefined;

  return (
    <div>
      <input ref={inputRef} type="file" hidden accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.zip" onChange={onFile} />

      {busy && (
        <div className="animate-rise-sm mt-3 rounded-lg border border-blue-200 bg-blue-50/50 p-3">
          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-blue-700">
            <span className="truncate">Uploading {uploadingName}…</span>
            <span className="shrink-0 tabular-nums">100%</span>
          </div>
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-blue-100">
            <div
              className="h-full rounded-full bg-blue-600 transition-[width] duration-[950ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{ width: fill ? "100%" : "0%" }}
            />
          </div>
        </div>
      )}

      {!busy && file && (
        <div className="animate-rise-sm mt-3 rounded-lg border border-blue-200 bg-blue-50/40 p-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-blue-600 shadow-[0_1px_2px_rgba(15,23,42,0.06)]">
              <IcDocumentText size={15} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-bold text-slate-900">{file.name}</span>
              <span className="block text-[11px] text-slate-500">
                {formatSize(file.size)} · staged {fmtStamp(file.at)} · waiting for your confirm
              </span>
            </span>
          </div>
          <div className="mt-3 flex gap-2">
            <button
              onClick={confirmDoc}
              disabled={confirming}
              className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-[13px] font-bold text-white shadow-[0_4px_12px_-6px_rgba(37,99,235,0.6)] transition-colors duration-300 ${
                confirming ? "cursor-wait bg-blue-400" : "bg-blue-600 hover:bg-blue-700"
              }`}
            >
              {confirming ? <Spinner size={14} /> : <IcFileCheck size={14} />}
              {confirming ? "Confirming…" : "Confirm & verify"}
            </button>
            <button
              onClick={pick}
              className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[13px] font-semibold text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors duration-300 hover:bg-slate-50"
            >
              <IcRestart size={13} className="text-slate-400" />
              Replace
            </button>
          </div>
        </div>
      )}

      {!busy && !file && doc.status === "upload" && (
        <button
          onClick={pick}
          className="mt-3 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white py-2 text-sm font-semibold text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all duration-300 hover:border-slate-300 hover:bg-slate-50"
        >
          <IcCloudUpload size={15} className="text-slate-500" />
          Upload file
        </button>
      )}

      {!busy && !file && doc.status === "confirm" && (
        <div className="mt-3 flex gap-2">
          <button
            onClick={confirmDoc}
            disabled={confirming}
            className={`inline-flex cursor-pointer items-center justify-center rounded-lg px-4 py-2 text-sm font-semibold text-white shadow-[0_1px_2px_rgba(15,23,42,0.06)] transition-colors duration-300 ${
              confirming ? "cursor-wait bg-blue-400" : "bg-blue-600 hover:bg-blue-700"
            }`}
          >
            {confirming ? <Spinner size={14} /> : null}
            {confirming ? "Confirming…" : "Confirm"}
          </button>
          <button
            onClick={pick}
            className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors duration-300 hover:bg-slate-50"
          >
            Upload newer
          </button>
        </div>
      )}
    </div>
  );
}
