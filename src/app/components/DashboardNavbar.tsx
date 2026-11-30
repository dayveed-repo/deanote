import { currentUser } from "@clerk/nextjs/server";
import React from "react";
import Logo from "./Logo";
import SearchBar from "./SearchBar";
import { UserButton } from "@clerk/nextjs";

const DashboardNavbar = async () => {
  let firstName = "";

  try {
    const user = await currentUser();
    firstName = user?.firstName || user?.username || "";
  } catch (error) {
    // Let Next's dynamic-rendering signal propagate instead of swallowing it.
    if (
      error instanceof Error &&
      (error as { digest?: string }).digest === "DYNAMIC_SERVER_USAGE"
    ) {
      throw error;
    }
    console.error("Error fetching user data:", error);
  }

  return (
    <header className="w-full bg-surface border-b border-line px-5 md:px-10 py-3.5">
      <div className="w-full flex items-center gap-4">
        <div className="md:hidden">
          <Logo size="sm" />
        </div>

        <div className="hidden md:block flex-1 max-w-[560px]">
          <SearchBar />
        </div>

        <div className="ml-auto flex items-center gap-3">
          {firstName && (
            <p className="hidden sm:block text-ink2 text-sm">
              Hello, {firstName}
            </p>
          )}
          <UserButton />
        </div>
      </div>

      <div className="md:hidden w-full mt-3">
        <SearchBar />
      </div>
    </header>
  );
};

export default DashboardNavbar;
