import { useUser } from "@clerk/nextjs";
import React, { useCallback, useEffect, useState } from "react";
import { LuFilePlus2 } from "react-icons/lu";
import Note from "./Note";
import { NOTES_REFRESH_EVENT } from "../dashboard/CreateNoteButton";
import CreateNoteButton from "../dashboard/CreateNoteButton";

type NoteItem = {
  _id: string;
  title: string;
  type: string;
  updatedAt: string;
};

const emptyCopy: Record<string, string> = {
  all: "Your first note starts here",
  text: "No text notes yet",
  document: "No document notes yet",
  link: "No link notes yet",
};

const NotesSkeleton = () => (
  <div
    className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-4"
    aria-busy="true"
    aria-label="Loading notes"
  >
    {Array.from({ length: 6 }).map((_, i) => (
      <div
        key={i}
        className="bg-surface border border-line rounded-[18px] p-5 min-h-[176px] flex flex-col gap-4"
      >
        <div className="skeleton h-7 w-24" />
        <div className="skeleton h-5 w-[85%]" />
        <div className="skeleton h-5 w-[55%]" />
        <div className="skeleton h-4 w-32 mt-auto" />
      </div>
    ))}
  </div>
);

const NotesList = ({ currentTab }: { currentTab: string }) => {
  const currentUser = useUser();
  const [notes, setNotes] = useState<NoteItem[] | null>(null);
  const [fetchingNotes, setfetchingNotes] = useState(true);
  const [refreshList, setRefreshList] = useState(0);

  const userId = currentUser.user?.id;

  const fetchNotes = useCallback(async () => {
    if (!userId) {
      return;
    }

    setfetchingNotes(true);
    try {
      const response = await fetch(
        `/api/getNotes?clerkId=${userId}${
          currentTab && currentTab !== "all" ? `&type=${currentTab}` : ""
        }`
      );
      const data = await response.json();
      if (data.success) {
        setNotes(data.notes || []);
      } else {
        setNotes([]);
        console.error("Error fetching notes:", data.error);
      }
    } catch (error) {
      setNotes([]);
      console.error("Error fetching notes:", error);
    } finally {
      setfetchingNotes(false);
    }
  }, [userId, currentTab]);

  useEffect(() => {
    fetchNotes();
  }, [fetchNotes, refreshList]);

  // The Create Note modal lives in the sidebar, so it signals us through an event
  useEffect(() => {
    const onRefresh = () => setRefreshList(Math.random());
    window.addEventListener(NOTES_REFRESH_EVENT, onRefresh);
    return () => window.removeEventListener(NOTES_REFRESH_EVENT, onRefresh);
  }, []);

  if (fetchingNotes || notes === null) {
    return <NotesSkeleton />;
  }

  if (notes.length === 0) {
    return (
      <div className="w-full flex flex-col items-center text-center gap-3.5 py-16 md:py-24">
        <div className="w-16 h-16 rounded-[18px] bg-violet-soft grid place-items-center text-violet">
          <LuFilePlus2 className="w-[30px] h-[30px]" />
        </div>
        <h2 className="font-display font-bold text-2xl tracking-tight">
          {emptyCopy[currentTab] || emptyCopy.all}
        </h2>
        <p className="text-sm text-ink2 max-w-[300px] leading-relaxed">
          Upload a PDF, paste a link, or write a note from scratch.
        </p>
        <div className="hidden md:block w-[180px]">
          <CreateNoteButton />
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-4">
      {notes.map((note) => (
        <Note
          key={note._id}
          _id={note._id}
          title={note.title}
          lastUpdate={note.updatedAt}
          type={note.type}
          onDeleted={() => setRefreshList(Math.random())}
        />
      ))}
    </div>
  );
};

export default NotesList;
