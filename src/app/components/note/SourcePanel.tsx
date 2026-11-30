"use client";
import React, { useEffect, useState } from "react";
import { LuFile, LuFileText, LuLink } from "react-icons/lu";

type SourceNote = { [key: string]: any }; // eslint-disable-line @typescript-eslint/no-explicit-any

const formatSize = (bytes?: number) => {
  if (!bytes) return "";
  const mb = bytes / (1024 * 1024);
  return mb >= 1 ? `${mb.toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
};

const typeLabel = (mime?: string) => {
  if (mime?.includes("pdf")) return "PDF";
  if (mime?.includes("wordprocessingml") || mime?.includes("msword"))
    return "DOCX";
  if (mime?.includes("text")) return "TXT";
  return "File";
};

// Shows the original source next to the note: PDFs inline, text inline,
// everything else (DOCX) as a file card, since browsers can't preview it.
const SourcePanel = ({ note }: { note: SourceNote }) => {
  const isPdf = note.fileType?.includes("pdf");
  const isText = note.fileType?.includes("text");
  const [text, setText] = useState<string | null>(null);
  const [textFailed, setTextFailed] = useState(false);

  useEffect(() => {
    if (!isText || !note.fileUrl) return;

    let cancelled = false;
    fetch(note.fileUrl)
      .then((res) => (res.ok ? res.text() : Promise.reject()))
      .then((value) => !cancelled && setText(value))
      .catch(() => !cancelled && setTextFailed(true));

    return () => {
      cancelled = true;
    };
  }, [isText, note.fileUrl]);

  const Icon = note.type === "link" ? LuLink : isPdf ? LuFile : LuFileText;
  const heading =
    note.type === "link" ? note.linkUrl || "Linked page" : note.title;

  return (
    <aside
      aria-label="Source document"
      className="flex-[1_1_380px] md:max-w-[560px] min-w-0 bg-surface border border-line rounded-[20px] overflow-hidden flex flex-col"
    >
      <div className="flex items-center gap-3 px-4 py-3.5 border-b border-line">
        <span
          className={`w-9 h-9 rounded-[10px] grid place-items-center shrink-0 ${
            note.type === "link"
              ? "bg-link-soft text-link"
              : "bg-doc-soft text-doc"
          }`}
        >
          <Icon className="w-[18px] h-[18px]" />
        </span>

        <div className="min-w-0 flex-1">
          <b className="block text-sm truncate">{heading}</b>
          <span className="font-mono text-xs text-ink3">
            {note.type === "link" ? "Extracted text" : typeLabel(note.fileType)}
            {note.fileSizeInBytes
              ? ` · ${formatSize(note.fileSizeInBytes)}`
              : ""}
          </span>
        </div>
      </div>

      <div className="flex-1 min-h-[420px] md:min-h-[70vh] bg-[#fbfafe]">
        {isPdf ? (
          <iframe
            title="Source document"
            src={`${note.fileUrl}#toolbar=0`}
            className="w-full h-full min-h-[420px] md:min-h-[70vh] block"
          />
        ) : isText ? (
          <div className="p-5 max-h-[70vh] overflow-y-auto">
            {text !== null ? (
              <pre className="whitespace-pre-wrap break-words font-sans text-sm leading-relaxed text-ink2">
                {text}
              </pre>
            ) : textFailed ? (
              <p className="text-sm text-ink3">
                We couldn&apos;t load the source preview. Use Download Note
                Source to open it.
              </p>
            ) : (
              <div className="flex flex-col gap-2.5" aria-busy="true">
                <div className="skeleton h-3 w-full" />
                <div className="skeleton h-3 w-[92%]" />
                <div className="skeleton h-3 w-[96%]" />
                <div className="skeleton h-3 w-[60%]" />
              </div>
            )}
          </div>
        ) : (
          <div className="h-full min-h-[320px] grid place-items-center p-8 text-center">
            <div className="flex flex-col items-center gap-3 max-w-[280px]">
              <span className="w-14 h-14 rounded-2xl bg-doc-soft text-doc grid place-items-center">
                <LuFile className="w-7 h-7" />
              </span>
              <p className="text-sm leading-relaxed text-ink2">
                This file type can&apos;t be previewed in the browser. Use
                Download Note Source to open it.
              </p>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};

export default SourcePanel;
