"use client";
import React, { useState } from "react";
import moment from "moment";
import { useRouter } from "next/navigation";
import { LuTrash2 } from "react-icons/lu";
import DeleteModal from "./DeleteModal";
import { NoteTypeBadge } from "./NoteTypeBadge";

const Note = ({
  title,
  type,
  lastUpdate,
  _id,
  onDeleted,
}: {
  title: string;
  type: string;
  lastUpdate: string;
  onDeleted: () => void;
  _id: string;
}) => {
  const router = useRouter();
  const [isDeleteOpen, setisDeleteOpen] = useState(false);

  const open = () => router.push(`/dashboard/note/${_id}`);

  return (
    <article className="group relative bg-surface border border-line hover:border-[#cfc4f3] hover:shadow-[0_14px_30px_-20px_rgba(106,66,222,.5)] rounded-[18px] p-5 min-h-[176px] flex flex-col gap-4 transition-all min-w-0">
      <div className="flex items-center justify-between gap-2">
        <NoteTypeBadge type={type} />

        <button
          aria-label={`Delete ${title}`}
          className="relative z-10 w-8 h-8 -mr-1.5 grid place-items-center rounded-lg text-ink3 hover:bg-danger-soft hover:text-danger transition-colors cursor-pointer"
          onClick={() => setisDeleteOpen(true)}
        >
          <LuTrash2 className="w-[17px] h-[17px]" />
        </button>
      </div>

      <h3 className="font-display font-bold text-[19px] leading-tight tracking-tight text-balance">
        {/* The whole card is the link target */}
        <a
          href={`/dashboard/note/${_id}`}
          onClick={(e) => {
            e.preventDefault();
            open();
          }}
          className="after:absolute after:inset-0 after:rounded-[18px] focus-visible:after:outline-3 focus-visible:after:outline-violet/40"
        >
          {title}
        </a>
      </h3>

      <p className="mt-auto flex items-center gap-2 text-[13px] text-ink3">
        Last updated
        <b className="font-medium text-ink2">
          {moment(lastUpdate).format("DD/MM/YYYY")}
        </b>
      </p>

      <DeleteModal
        isOpen={isDeleteOpen}
        noteId={_id}
        noteTitle={title}
        onClose={() => setisDeleteOpen(false)}
        onSuccess={onDeleted}
      />
    </article>
  );
};

export default Note;
