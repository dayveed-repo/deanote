import React, { useState } from "react";
import { createPortal } from "react-dom";
import toast from "react-hot-toast";
import { LuTrash2 } from "react-icons/lu";

interface DeleteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  noteTitle: string;
  noteId: string;
}

const DeleteModal: React.FC<DeleteModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  noteTitle,
  noteId,
}) => {
  const [isLoading, setisLoading] = useState(false);

  const deleteNote = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      setisLoading(true);

      const newNoteRes = await fetch(`/api/note/delete?noteId=${noteId}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
      });

      const deletedNote = await newNoteRes.json();

      if (deletedNote.success) {
        toast.success("Note deleted");
        setisLoading(false);
        if (onSuccess) {
          onSuccess();
        }
        onClose();
      } else {
        console.log("Error deleting note:", deletedNote?.error);
        setisLoading(false);
        toast.error(`Failed to delete note. ${deletedNote?.error || ""}`);
      }
    } catch (error) {
      setisLoading(false);
      toast.error("Failed to delete note. Please try again.");
      console.error("Error deleting note:", error);
    }
  };

  if (!isOpen) return null;

  // Portal to <body> so no parent stacking context can cover the dialog
  return createPortal(
    <div className="modal" onClick={onClose}>
      <div
        className="modal-body !max-w-[440px]"
        role="alertdialog"
        aria-labelledby="delete-title"
        onClick={(e) => e.stopPropagation()}
      >
        <form onSubmit={deleteNote} className="flex flex-col gap-4">
          <div className="w-11 h-11 rounded-xl bg-danger-soft grid place-items-center text-danger">
            <LuTrash2 className="w-[22px] h-[22px]" />
          </div>

          <h2 id="delete-title" className="modal-title !text-[22px]">
            {noteTitle ? `Delete “${noteTitle}”?` : "Delete this note?"}
          </h2>

          <p className="text-sm leading-relaxed text-ink2">
            This removes the note and its uploaded source file. This can&apos;t
            be undone.
          </p>

          <div className="w-full flex items-center justify-end gap-2.5 mt-2">
            <button
              type="button"
              className="button-secondary"
              onClick={() => {
                setisLoading(false);
                onClose();
              }}
              disabled={isLoading}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="button-danger"
              disabled={isLoading}
            >
              {isLoading ? "Deleting..." : "Delete Note"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};

export default DeleteModal;
