import React from "react";
import { LuFile, LuFileText, LuLink } from "react-icons/lu";

export const noteTypeMeta: Record<
  string,
  { label: string; badge: string; tile: string; Icon: React.ElementType }
> = {
  text: {
    label: "Text",
    badge: "bg-text-note-soft text-text-note",
    tile: "bg-text-note-soft text-text-note",
    Icon: LuFileText,
  },
  document: {
    label: "Document",
    badge: "bg-doc-soft text-doc",
    tile: "bg-doc-soft text-doc",
    Icon: LuFile,
  },
  link: {
    label: "Link",
    badge: "bg-link-soft text-link",
    tile: "bg-link-soft text-link",
    Icon: LuLink,
  },
};

export const getNoteTypeMeta = (type: string) =>
  noteTypeMeta[type] || noteTypeMeta.text;

export const NoteTypeBadge = ({ type }: { type: string }) => {
  const { label, badge, Icon } = getNoteTypeMeta(type);

  return (
    <span
      className={`inline-flex items-center gap-1.5 h-7 px-2.5 rounded-lg text-xs font-semibold ${badge}`}
    >
      <Icon className="w-3.5 h-3.5" />
      {label}
    </span>
  );
};

export const NoteTypeTile = ({ type }: { type: string }) => {
  const { tile, Icon } = getNoteTypeMeta(type);

  return (
    <span
      className={`w-[30px] h-[30px] rounded-lg grid place-items-center shrink-0 ${tile}`}
    >
      <Icon className="w-4 h-4" />
    </span>
  );
};
