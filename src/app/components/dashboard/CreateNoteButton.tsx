"use client";
import React, { useState } from "react";
import { FiPlus } from "react-icons/fi";
import Modal from "../Modal";

export const NOTES_REFRESH_EVENT = "deanote:notes-refresh";

// Opens the Create Note modal and tells the notes list to reload when done
const CreateNoteButton = ({
  variant = "sidebar",
}: {
  variant?: "sidebar" | "fab";
}) => {
  const [open, setOpen] = useState(false);

  const refresh = () => window.dispatchEvent(new Event(NOTES_REFRESH_EVENT));

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className={
          variant === "fab"
            ? "button !h-[52px] !px-5 !rounded-2xl fixed right-5 bottom-5 z-30 md:hidden"
            : "button w-full !h-[46px]"
        }
      >
        <FiPlus className="w-[18px] h-[18px]" /> Create Note
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        setRefreshList={refresh}
      />
    </>
  );
};

export default CreateNoteButton;
