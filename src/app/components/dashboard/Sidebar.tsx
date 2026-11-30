"use client";
import React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { LuFile, LuFileText, LuLayoutGrid, LuLink } from "react-icons/lu";
import Logo from "../Logo";
import CreateNoteButton from "./CreateNoteButton";

export const noteTabs = [
  { title: "All Notes", short: "All Notes", type: "all", Icon: LuLayoutGrid },
  { title: "Text Notes", short: "Text", type: "text", Icon: LuFileText },
  { title: "Documents", short: "Documents", type: "document", Icon: LuFile },
  { title: "Links", short: "Links", type: "link", Icon: LuLink },
];

const Sidebar = () => {
  const current = useSearchParams().get("type") || "all";

  return (
    <aside
      aria-label="Workspace"
      className="hidden md:flex flex-col gap-6 w-64 shrink-0 sticky top-0 h-screen bg-surface border-r border-line px-4 py-6"
    >
      <div className="px-2">
        <Logo size="sm" />
      </div>

      <CreateNoteButton />

      <nav aria-label="Note types" className="flex flex-col gap-1">
        <div className="px-3 pb-2 font-mono text-[11px] uppercase tracking-[0.08em] text-ink3">
          Library
        </div>

        {noteTabs.map(({ title, type, Icon }) => {
          const active = current === type;

          return (
            <Link
              key={type}
              href={type === "all" ? "/dashboard" : `/dashboard?type=${type}`}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-3 h-[42px] px-3 rounded-[10px] text-sm transition-colors ${
                active
                  ? "bg-violet-soft text-violet font-semibold"
                  : "text-ink2 font-medium hover:bg-ground"
              }`}
            >
              <Icon className="w-[18px] h-[18px]" />
              {title}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto border border-line rounded-[14px] p-3.5 text-xs text-ink2 flex flex-col gap-2">
        <b className="text-[13px] text-ink">Source files</b>
        <span>Each upload can be up to 10 MB: PDF, DOCX or TXT.</span>
      </div>
    </aside>
  );
};

export default Sidebar;
