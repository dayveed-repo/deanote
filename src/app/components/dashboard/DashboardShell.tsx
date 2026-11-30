"use client";
import React, { Suspense } from "react";
import { usePathname } from "next/navigation";
import Sidebar from "./Sidebar";

// Note pages get a full-width workspace; every other dashboard page gets the sidebar shell
const DashboardShell = ({
  topbar,
  children,
}: {
  topbar: React.ReactNode;
  children: React.ReactNode;
}) => {
  const pathname = usePathname();

  if (pathname?.startsWith("/dashboard/note/")) {
    return <div className="w-full min-h-screen bg-ground">{children}</div>;
  }

  return (
    <div className="w-full min-h-screen flex bg-ground">
      <Suspense fallback={<div className="hidden md:block w-64 shrink-0" />}>
        <Sidebar />
      </Suspense>

      <div className="flex-1 min-w-0 flex flex-col">
        {topbar}
        <main className="flex-1">{children}</main>
      </div>
    </div>
  );
};

export default DashboardShell;
