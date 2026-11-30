import { useState } from "react";
import { createPortal } from "react-dom";
import { MdClose } from "react-icons/md";
import { LuCheck, LuFile, LuFileText, LuLink, LuUpload } from "react-icons/lu";
import { useUser } from "@clerk/nextjs";
import toast from "react-hot-toast";
import { bytesToMB, convertFileTypes, fileToBase64 } from "../helper";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  setRefreshList: (value?: number) => void;
}

const MAX_FILE_MB = 10;

const noteKinds = [
  {
    value: "text",
    title: "Text",
    desc: "Simple notes for regular note taking.",
    Icon: LuFileText,
    tile: "bg-text-note-soft text-text-note",
  },
  {
    value: "document",
    title: "Document Based",
    desc: "Take notes and get insights from an uploaded PDF, DOC or TXT.",
    Icon: LuFile,
    tile: "bg-doc-soft text-doc",
  },
  {
    value: "link",
    title: "Link Based",
    desc: "Take notes and get insights from a link you provide.",
    Icon: LuLink,
    tile: "bg-link-soft text-link",
  },
];

const emptyForm = { filename: "", type: "text", linkUrl: "" };

const Modal: React.FC<ModalProps> = ({ open, onClose, setRefreshList }) => {
  const [form, setForm] = useState(emptyForm);
  const [file, setFile] = useState<File | null>(null);
  const [base64, setBase64] = useState<string>("");
  const currentUser = useUser();
  const [isLoading, setisLoading] = useState(false);
  // 0 = idle, 1 = extracting source, 2 = processing for AI
  const [step, setStep] = useState(0);

  const reset = () => {
    setForm(emptyForm);
    setFile(null);
    setBase64("");
    setStep(0);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      if (bytesToMB(selectedFile.size) > MAX_FILE_MB) {
        toast.error(`File is too large. The limit is ${MAX_FILE_MB} MB.`);
        return;
      }
      setFile(selectedFile);
      const bas64 = await fileToBase64(selectedFile);
      setBase64(bas64);
    }
  };

  const finish = () => {
    reset();
    toast.success("Note created successfully!");
    setisLoading(false);
    setRefreshList(Math.random());
    onClose();
  };

  const createNote = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const payload = {
        title: form.filename,
        type: form.type,
        link: form.type === "link" ? form.linkUrl : "",
        fileBase64: form.type === "document" ? base64 : "",
        clerkUserId: currentUser.user?.id || "",
      };

      setisLoading(true);
      setStep(form.type === "text" ? 0 : 1);

      const newNoteRes = await fetch("/api/note/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const newNoteJson = await newNoteRes.json();

      if (!newNoteJson?.success || !newNoteJson?.note) {
        console.log("Error creating note:", newNoteJson.error);
        setisLoading(false);
        setStep(0);
        toast.error(`Failed to create note. ${newNoteJson.error || ""}`);
        return;
      }

      if (form.type !== "link" && form.type !== "document") {
        finish();
        return;
      }

      setStep(2);

      const savedEmbeddingsRes = await fetch("/api/transform-file", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          fileUrl: newNoteJson.note.fileUrl,
          type: newNoteJson.note.type,
          fileType: convertFileTypes(newNoteJson.note.fileType || ""),
          noteId: newNoteJson.note._id,
          userId: newNoteJson.note.user,
          clerkUserId: currentUser.user?.id,
        }),
      });

      const embeddingJson = await savedEmbeddingsRes.json();

      if (embeddingJson.success) {
        finish();
      } else {
        console.log("Error creating note:", embeddingJson?.error);
        setisLoading(false);
        setStep(0);
        toast.error(`Failed to create note. ${embeddingJson?.error || ""}`);
      }
    } catch (error) {
      setStep(0);
      setisLoading(false);
      toast.error("Failed to create note. Please try again.");
      console.error("Error creating note:", error);
    }
  };

  if (!open) return null;

  const sourceLabel = form.type === "link" ? "link" : "document";

  // Render under <body>: the sidebar is sticky and forms its own stacking
  // context, so a modal inside it would paint under the note cards.
  return createPortal(
    <div className="modal" onClick={isLoading ? undefined : onClose}>
      <div
        className="modal-body"
        role="dialog"
        aria-labelledby="create-note-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h2 id="create-note-title" className="modal-title">
              Create New Note
            </h2>
            <p className="text-sm text-ink2 mt-1.5">
              Start from a blank page, or bring a source to ask questions
              about.
            </p>
          </div>

          <button
            className="modal-close"
            onClick={() => {
              reset();
              onClose();
            }}
            disabled={isLoading}
            aria-label="Close"
          >
            <MdClose />
          </button>
        </div>

        {isLoading && step > 0 ? (
          <div className="flex flex-col gap-4 py-2" aria-live="polite">
            <h3 className="font-display font-bold text-xl tracking-tight">
              Preparing your note
            </h3>

            {[
              `Extracting ${sourceLabel} information and data`,
              "Processing extracted information",
            ].map((label, index) => {
              const done = step > index + 1;
              const running = step === index + 1;

              return (
                <div
                  key={label}
                  className={`flex items-center gap-3 text-sm font-medium ${
                    done || running ? "text-ink" : "text-ink3"
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-full grid place-items-center shrink-0 border-2 ${
                      done
                        ? "bg-ok border-ok text-white"
                        : running
                        ? "border-violet border-t-transparent animate-spin"
                        : "border-line"
                    }`}
                  >
                    {done && <LuCheck className="w-3.5 h-3.5" />}
                  </span>
                  {label}
                </div>
              );
            })}

            <div className="h-1.5 rounded-full bg-[#ece9f6] overflow-hidden">
              <div
                className="h-full bg-violet rounded-full transition-all duration-500"
                style={{ width: step === 1 ? "35%" : "75%" }}
              />
            </div>
            <p className="text-[13px] text-ink3">
              Step {step} of 2. Keep this window open.
            </p>
          </div>
        ) : (
          <form onSubmit={createNote} className="flex flex-col gap-5">
            <div>
              <label className="form-label" htmlFor="note-title">
                Title
              </label>
              <input
                id="note-title"
                type="text"
                name="filename"
                value={form.filename}
                placeholder="Give your note a name"
                onChange={(e) =>
                  setForm((f) => ({ ...f, filename: e.target.value }))
                }
                className="form-input"
              />
            </div>

            <fieldset>
              <legend className="form-label">Type</legend>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {noteKinds.map(({ value, title, desc, Icon, tile }) => {
                  const selected = form.type === value;

                  return (
                    <label
                      key={value}
                      className={`flex flex-col gap-2.5 p-3.5 rounded-[14px] border-[1.5px] cursor-pointer transition-colors has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-violet/40 ${
                        selected
                          ? "border-violet bg-violet-soft shadow-[0_0_0_3px_rgba(106,66,222,.15)]"
                          : "border-line bg-surface hover:border-[#cfc4f3]"
                      }`}
                    >
                      <input
                        type="radio"
                        name="type"
                        value={value}
                        checked={selected}
                        className="sr-only"
                        onChange={() => {
                          setForm((f) => ({ ...f, type: value, linkUrl: "" }));
                          setBase64("");
                          setFile(null);
                        }}
                      />
                      <span
                        className={`w-[34px] h-[34px] rounded-[10px] grid place-items-center ${tile}`}
                      >
                        <Icon className="w-[18px] h-[18px]" />
                      </span>
                      <b className="text-sm">{title}</b>
                      <span className="text-xs leading-snug text-ink3">
                        {desc}
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            {form.type === "document" && (
              <div>
                <span className="form-label">Source file</span>

                <label
                  htmlFor="file-upload"
                  className="flex items-center gap-4 p-5 border-[1.5px] border-dashed border-[#bfb0f2] bg-[#faf8fe] hover:bg-violet-soft rounded-2xl cursor-pointer transition-colors has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-violet/40"
                >
                  <span className="w-11 h-11 rounded-xl bg-doc-soft text-doc grid place-items-center shrink-0">
                    {file ? (
                      <LuFile className="w-[22px] h-[22px]" />
                    ) : (
                      <LuUpload className="w-[22px] h-[22px]" />
                    )}
                  </span>

                  <span className="min-w-0 flex-1 flex flex-col gap-0.5">
                    <b className="text-sm truncate">
                      {file ? file.name : "Click to upload a file"}
                    </b>
                    <span className="font-mono text-xs text-ink3">
                      {file
                        ? `${bytesToMB(file.size).toFixed(1)} MB · ready to upload`
                        : "PDF, DOCX or TXT, up to 10 MB"}
                    </span>
                  </span>

                  {file && (
                    <span className="text-sm font-semibold text-violet">
                      Replace
                    </span>
                  )}

                  <input
                    id="file-upload"
                    type="file"
                    accept=".pdf,.docx,.txt"
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                </label>
              </div>
            )}

            {form.type === "link" && (
              <div>
                <label className="form-label" htmlFor="note-link">
                  Link URL
                </label>
                <input
                  id="note-link"
                  type="text"
                  name="linkUrl"
                  value={form.linkUrl}
                  placeholder="https://example.com"
                  onChange={(e) =>
                    setForm((f) => ({ ...f, linkUrl: e.target.value }))
                  }
                  className="form-input"
                />
              </div>
            )}

            <div className="w-full flex items-center justify-between gap-3 pt-1.5">
              <p className="hidden sm:block text-xs leading-snug text-ink3 max-w-[260px]">
                {form.type === "text"
                  ? "A plain note you can write in right away."
                  : "We read your source so you can ask it questions."}
              </p>

              <div className="flex gap-2.5 ml-auto">
                <button
                  type="button"
                  className="button-secondary"
                  onClick={() => {
                    reset();
                    setisLoading(false);
                    onClose();
                  }}
                  disabled={isLoading}
                >
                  Cancel
                </button>

                <button type="submit" className="button" disabled={isLoading}>
                  {isLoading ? "Creating..." : "Create Note"}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>,
    document.body
  );
};

export default Modal;
