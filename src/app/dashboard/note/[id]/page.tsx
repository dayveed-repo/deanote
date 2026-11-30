"use client";
import NoteHeader from "@/app/components/note/NoteHeader";
import SourcePanel from "@/app/components/note/SourcePanel";
import Tiptap from "@/app/components/TipTapEditor";
import moment from "moment";
import Link from "next/link";
import { useParams } from "next/navigation";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { LuCircleAlert } from "react-icons/lu";

type NoteData = { [key: string]: any }; // eslint-disable-line @typescript-eslint/no-explicit-any

const NoteSkeleton = () => (
  <div className="w-full" aria-busy="true" aria-label="Loading note">
    <div className="bg-surface border-b border-line px-4 md:px-8 py-4 flex flex-col gap-2">
      <div className="skeleton h-7 w-64" />
      <div className="skeleton h-4 w-48" />
    </div>
    <div className="w-full max-w-[1500px] mx-auto px-4 md:px-8 py-6 flex flex-wrap gap-5">
      <div className="flex-[1_1_560px] bg-surface border border-line rounded-[20px] p-10 flex flex-col gap-4 min-h-[60vh]">
        <div className="skeleton h-8 w-1/3" />
        <div className="skeleton h-4 w-full" />
        <div className="skeleton h-4 w-[90%]" />
        <div className="skeleton h-4 w-[70%]" />
      </div>
    </div>
  </div>
);

const Note = () => {
  const { id } = useParams();
  const [note, setnote] = useState<NoteData | null>(null);
  const [error, seterror] = useState("");
  const [fetchingNote, setfetchingNote] = useState(true);
  const [saving, setsaving] = useState(false);
  const [saveError, setsaveError] = useState("");
  const [lastUpdateTime, setlastUpdateTime] = useState<null | string>(null);
  const [retry, setretry] = useState(0);

  const saveTimeout = useRef<NodeJS.Timeout | null>(null);
  // Skip the autosave that would otherwise fire right after the first load
  const loadedRef = useRef(false);

  const fetchNote = useCallback(async () => {
    if (!id) {
      return;
    }

    setfetchingNote(true);
    try {
      const response = await fetch(`/api/note/get?noteId=${id}`);
      const data = await response.json();

      if (data.success) {
        setnote(data.note);
      } else {
        seterror(data.error);
        console.error("Error fetching note:", data.error);
      }
    } catch (error) {
      console.error("Error fetching note:", error);
    } finally {
      setfetchingNote(false);
    }
  }, [id]);

  const saveNote = useCallback(async () => {
    if (!note || !note._id) return;

    setsaving(true);
    setsaveError("");

    await fetch("/api/note/edit", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        noteId: note._id,
        content: note.content,
        title: note.title,
      }),
    })
      .then((res) => res.json())
      .then((res) => {
        if (!res.success) {
          setsaveError("Failed to save note");
        } else {
          setlastUpdateTime(moment().toISOString());
        }
        setsaving(false);
      })
      .catch(() => {
        setsaveError("Error saving note");
        setsaving(false);
      });
  }, [note]);

  useEffect(() => {
    fetchNote();
  }, [fetchNote]);

  const noteSnapshot = JSON.stringify(note);

  useEffect(() => {
    if (!note?._id) return;

    if (!loadedRef.current) {
      loadedRef.current = true;
      return;
    }

    if (saveTimeout.current) {
      clearTimeout(saveTimeout.current);
    }
    saveTimeout.current = setTimeout(() => {
      saveNote();
    }, 5000);

    return () => {
      if (saveTimeout.current) clearTimeout(saveTimeout.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [noteSnapshot]);

  useEffect(() => {
    if (note?._id && retry !== 0) {
      saveNote();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [retry]);

  if (fetchingNote) {
    return <NoteSkeleton />;
  }

  if (!note || !note?._id) {
    return (
      <div className="w-full max-w-[1500px] mx-auto px-4 pt-[12vh] flex flex-col items-center text-center gap-3.5">
        <div className="w-14 h-14 rounded-2xl bg-danger-soft text-danger grid place-items-center">
          <LuCircleAlert className="w-[26px] h-[26px]" />
        </div>
        <h1 className="font-display font-bold text-2xl tracking-tight">
          We couldn&apos;t open this note
        </h1>
        <p className="text-sm text-ink2 max-w-[300px] leading-relaxed">
          {error || "It may have been deleted, or the link is wrong."}
        </p>
        <Link href="/dashboard" className="button-secondary">
          Back to Notes
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full">
      <NoteHeader
        note={note}
        lastUpdateTime={lastUpdateTime}
        saveError={saveError}
        savingData={saving}
        setNote={setnote}
        setRetry={setretry}
      />

      <div className="w-full max-w-[1500px] mx-auto px-4 md:px-8 py-6 pb-10 flex flex-wrap gap-5">
        <Tiptap noteId={note._id} setNote={setnote} note={note} />

        {note.fileUrl && <SourcePanel note={note} />}
      </div>
    </div>
  );
};

export default Note;
