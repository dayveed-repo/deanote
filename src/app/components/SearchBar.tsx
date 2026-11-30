"use client";
import { useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { FiSearch } from "react-icons/fi";
import { NoteTypeTile, getNoteTypeMeta } from "./note/NoteTypeBadge";

const SearchBar = () => {
  const [notes, setNotes] = useState<
    { _id: string; title: string; type: string }[] | null
  >(null);
  const [fetchingNotes, setfetchingNotes] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const currentUser = useUser();
  const router = useRouter();
  const [showOptions, setshowOptions] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const requestId = useRef(0);

  const fetchSearchedNotes = async (value: string) => {
    setQuery(value);

    if (!currentUser.user?.id) {
      return;
    }
    setshowOptions(value ? true : false);
    if (!value) return;

    // Ignore slow responses that arrive after a newer search
    const thisRequest = ++requestId.current;
    setfetchingNotes(true);
    setActive(0);
    try {
      const response = await fetch(
        `/api/getNotes?clerkId=${currentUser.user?.id}&title=${encodeURIComponent(
          value
        )}`
      );
      const data = await response.json();
      if (thisRequest !== requestId.current) return;

      if (data.success) {
        setNotes(data.notes || []);
      } else {
        setNotes([]);
        console.error("Error searching notes:", data.error);
      }
    } catch (error) {
      if (thisRequest !== requestId.current) return;
      setNotes([]);
      console.error("Error searching notes:", error);
    } finally {
      if (thisRequest === requestId.current) setfetchingNotes(false);
    }
  };

  const openNote = (id: string) => {
    setshowOptions(false);
    router.push(`/dashboard/note/${id}`);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!showOptions || !notes?.length) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, notes.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      openNote(notes[active]._id);
    } else if (e.key === "Escape") {
      setshowOptions(false);
    }
  };

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setshowOptions(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Highlight the matching part of a title
  const highlight = (title: string) => {
    const index = title.toLowerCase().indexOf(query.toLowerCase());
    if (!query || index < 0) return title;

    return (
      <>
        {title.slice(0, index)}
        <mark className="bg-highlight text-inherit rounded-[3px]">
          {title.slice(index, index + query.length)}
        </mark>
        {title.slice(index + query.length)}
      </>
    );
  };

  return (
    <div ref={dropdownRef} className="relative">
      <label className="flex items-center gap-2.5 h-11 px-3.5 text-sm border border-line bg-ground focus-within:bg-surface focus-within:border-violet focus-within:ring-4 focus-within:ring-violet/15 rounded-xl text-ink3 transition-all">
        <FiSearch className="w-[18px] h-[18px] shrink-0" />
        <span className="sr-only">Search your notes</span>
        <input
          type="text"
          placeholder="Search your notes"
          value={query}
          className="bg-transparent outline-none flex-1 min-w-0 text-ink placeholder:text-ink3"
          onChange={(e) => fetchSearchedNotes(e.target.value)}
          onKeyDown={onKeyDown}
          onFocus={() => query && setshowOptions(true)}
        />
      </label>

      {showOptions && (
        <div
          role="listbox"
          className="absolute top-[calc(100%+8px)] left-0 w-full max-h-[320px] overflow-y-auto bg-surface border border-line rounded-[14px] z-40"
          style={{ boxShadow: "0 24px 50px -20px rgba(22,19,43,.35)" }}
        >
          {fetchingNotes ? (
            <div className="p-3 flex flex-col gap-2.5">
              <div className="skeleton h-9 w-full" />
              <div className="skeleton h-9 w-4/5" />
            </div>
          ) : Array.isArray(notes) && notes.length ? (
            <>
              <div className="px-3.5 py-2.5 font-mono text-[11px] uppercase tracking-[0.08em] text-ink3 border-b border-line">
                {notes.length} {notes.length === 1 ? "note" : "notes"}
              </div>
              {notes.map((note, index) => (
                <button
                  key={note._id}
                  role="option"
                  aria-selected={index === active}
                  className={`w-full text-left flex items-center gap-3 px-3.5 py-3 text-sm font-medium cursor-pointer ${
                    index === active ? "bg-violet-soft" : "hover:bg-ground"
                  }`}
                  onMouseEnter={() => setActive(index)}
                  onClick={() => openNote(note._id)}
                >
                  <NoteTypeTile type={note.type} />
                  <span className="min-w-0 flex-1 truncate">
                    {highlight(note.title)}
                  </span>
                  <small className="font-mono text-[11px] text-ink3">
                    {getNoteTypeMeta(note.type).label}
                  </small>
                </button>
              ))}
            </>
          ) : (
            <div className="w-full flex flex-col items-center p-5">
              <p className="text-ink3 text-sm">No results found</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default SearchBar;
