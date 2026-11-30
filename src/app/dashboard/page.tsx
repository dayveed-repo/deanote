"use client";
import React, { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Toaster } from "react-hot-toast";
import NotesList from "../components/note/NotesList";
import CreateNoteButton from "../components/dashboard/CreateNoteButton";
import { noteTabs } from "../components/dashboard/Sidebar";

const validTypes = noteTabs.map((tab) => tab.type);

const DashboardContent = () => {
  const typeParam = useSearchParams().get("type") || "all";
  const currentTab = validTypes.includes(typeParam) ? typeParam : "all";

  return (
    <div className="w-full max-w-[1160px] px-5 md:px-10 pt-6 md:pt-9 pb-24 md:pb-12 flex flex-col gap-6">
      <Toaster />

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-3xl md:text-4xl tracking-[-0.03em] leading-tight">
            Notes
          </h1>
          <p className="text-[15px] text-ink2 mt-1.5">
            Pick up where you left off.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Filter by type"
          className="flex gap-1 bg-[#ece9f6] p-1 rounded-xl max-w-full overflow-x-auto"
        >
          {noteTabs.map((tab) => (
            <Link
              key={tab.type}
              role="tab"
              aria-selected={currentTab === tab.type}
              href={tab.type === "all" ? "/dashboard" : `/dashboard?type=${tab.type}`}
              className={`h-9 px-4 flex items-center rounded-[9px] text-sm whitespace-nowrap transition-colors ${
                currentTab === tab.type
                  ? "bg-surface text-ink font-semibold shadow-[0_1px_3px_rgba(22,19,43,.12)]"
                  : "text-ink2 font-medium hover:text-ink"
              }`}
            >
              {tab.short}
            </Link>
          ))}
        </div>
      </div>

      <NotesList currentTab={currentTab} />

      <CreateNoteButton variant="fab" />
    </div>
  );
};

const Dashboard = () => (
  <Suspense fallback={null}>
    <DashboardContent />
  </Suspense>
);

export default Dashboard;
