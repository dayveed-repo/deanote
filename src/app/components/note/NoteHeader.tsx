"use client";
import moment from "moment";
import React, { useState } from "react";
import { LuCheck, LuChevronLeft, LuCloudOff, LuDownload, LuRotateCw, LuTrash2 } from "react-icons/lu";
import toast, { Toaster } from "react-hot-toast";
import { saveAs } from "file-saver";
import DeleteModal from "./DeleteModal";
import Link from "next/link";
import { useRouter } from "next/navigation";

const MIME_EXTENSIONS: Record<string, string> = {
  "application/pdf": ".pdf",
  "text/plain": ".txt",
  "application/msword": ".doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
    ".docx",
};

const getExtension = (mimeType?: string) =>
  MIME_EXTENSIONS[mimeType || ""] || "";

type NoteData = { [key: string]: any }; // eslint-disable-line @typescript-eslint/no-explicit-any

const NoteHeader = ({
  note,
  setNote,
  saveError,
  savingData,
  lastUpdateTime,
  setRetry,
}: {
  note: NoteData | null;
  setNote: React.Dispatch<React.SetStateAction<NoteData | null>>;
  savingData: boolean;
  saveError: string;
  lastUpdateTime: string | null;
  setRetry: React.Dispatch<React.SetStateAction<number>>;
}) => {
  const [title, settitle] = useState(note?.title || "");
  const [downloadingFile, setdownloadingFile] = useState(false);
  const [isDeleteOpen, setisDeleteOpen] = useState(false);
  const [downloadingContent, setdownloadingContent] = useState(false);
  const router = useRouter();

  const hasSource = ["link", "document"].includes(note?.type);
  const busy = downloadingFile || downloadingContent;

  const downloadNoteSource = async () => {
    if (!note?.fileUrl || !hasSource) {
      return toast.error("Note source is not available for this note type");
    }

    setdownloadingFile(true);

    try {
      const loadedImageRes = await fetch("/api/fileblob", {
        method: "POST",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify({ fileUrl: note.fileUrl || "" }),
      });

      const fileRes = await loadedImageRes.json();
      const filebase64 = fileRes.filebase64 || "";

      if (!filebase64) {
        toast.error("An error occured while downloading note source");
        return;
      }

      // Cloudinary serves raw files (txt, docx) as application/octet-stream, so
      // the extension comes from the mime type saved on the note.
      saveAs(
        filebase64,
        `${note.title || "note"}_source${getExtension(note.fileType)}`
      );
    } catch (error) {
      console.log(error);
      toast.error("An error occured while downloading note source");
    } finally {
      setdownloadingFile(false);
    }
  };

  const downloadContent = async () => {
    if (!note?._id || !note.content) {
      return toast.error("Note content is not available");
    }

    try {
      setdownloadingContent(true);

      const loadedImageRes = await fetch("/api/downloadContent", {
        method: "POST",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify({ html: note.content || "" }),
      });

      const fileRes = await loadedImageRes.json();
      const filebase64 = fileRes?.base64 || "";

      if (!filebase64) {
        toast.error("Failed to download content");
        return;
      }
      saveAs(filebase64, `${note.title || "note"}_content.pdf`);
    } catch (error) {
      console.log(error);
      toast.error("An error occured while downloading content");
    } finally {
      setdownloadingContent(false);
    }
  };

  return (
    <header className="w-full bg-surface border-b border-line px-4 md:px-8 py-3.5">
      <Toaster />

      <div className="max-w-[1500px] mx-auto flex flex-wrap items-center gap-x-4 gap-y-3">
        <Link
          href="/dashboard"
          className="flex items-center gap-1 h-10 pl-2 pr-3 rounded-[10px] text-sm font-medium text-ink2 hover:bg-ground transition-colors"
        >
          <LuChevronLeft className="w-[18px] h-[18px]" />
          Notes
        </Link>

        <div className="flex-[1_1_300px] min-w-0">
          <label htmlFor="note-title" className="sr-only">
            Note title
          </label>
          <input
            id="note-title"
            type="text"
            value={title}
            className="w-full bg-transparent outline-none font-display font-bold text-2xl tracking-tight text-ink px-1.5 -ml-1.5 py-0.5 rounded-lg focus:ring-4 focus:ring-violet/20"
            onChange={(e) => {
              settitle(e.target.value);
              setNote({ ...(note || {}), title: e.target.value });
            }}
          />

          <div
            className="flex flex-wrap items-center gap-2 mt-0.5 font-mono text-xs text-ink3"
            aria-live="polite"
          >
            {savingData ? (
              <>
                <span className="w-3.5 h-3.5 rounded-full border-2 border-violet border-t-transparent animate-spin" />
                Saving...
              </>
            ) : saveError ? (
              <>
                <LuCloudOff className="text-danger text-sm" />
                <span className="text-danger">{saveError}</span>
                <button
                  onClick={() => setRetry(Math.random())}
                  className="flex items-center gap-1 text-violet font-semibold cursor-pointer hover:underline"
                >
                  <LuRotateCw className="w-3 h-3" /> Retry
                </button>
              </>
            ) : (
              <>
                <LuCheck className="text-ok text-sm" />
                Saved automatically · Last update{" "}
                {moment(lastUpdateTime || note?.updatedAt || "").format(
                  "DD MMM YYYY – HH:mm"
                )}
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {hasSource && (
            <button
              className="button-secondary !h-10 !px-4 !text-[13px]"
              onClick={downloadNoteSource}
              disabled={busy}
            >
              <LuDownload className="w-4 h-4" />
              {downloadingFile ? "Downloading..." : "Download Note Source"}
            </button>
          )}

          <button
            disabled={busy}
            className="button !h-10 !px-4 !text-[13px]"
            onClick={downloadContent}
          >
            <LuDownload className="w-4 h-4" />
            {downloadingContent ? "Downloading..." : "Download Note"}
          </button>

          <button
            aria-label="Delete note"
            className="w-10 h-10 grid place-items-center rounded-[10px] text-ink3 hover:bg-danger-soft hover:text-danger transition-colors cursor-pointer"
            onClick={() => setisDeleteOpen(true)}
          >
            <LuTrash2 className="w-[19px] h-[19px]" />
          </button>
        </div>
      </div>

      <DeleteModal
        isOpen={isDeleteOpen}
        noteId={note?._id}
        noteTitle={note?.title}
        onClose={() => setisDeleteOpen(false)}
        onSuccess={() => {
          router.replace("/dashboard");
        }}
      />
    </header>
  );
};

export default NoteHeader;
