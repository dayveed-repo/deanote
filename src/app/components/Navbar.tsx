import React from "react";
import Logo from "./Logo";
import { auth, currentUser } from "@clerk/nextjs/server";
import { SignInButton, SignUpButton, UserButton } from "@clerk/nextjs";
import Link from "next/link";
import UserSync from "./UserSync";

const Navbar = async () => {
  const user = await auth();
  const currentUserData = await currentUser();

  const updatePayload = {
    clerkId: currentUserData?.id,
    email: currentUserData?.primaryEmailAddress?.emailAddress,
    fullName: `${currentUserData?.firstName || ""} ${
      currentUserData?.lastName || ""
    }`.trim(),
    profileImage: currentUserData?.imageUrl || "",
    username: currentUserData?.username || "",
  };

  return (
    <header className="w-full px-4 md:px-8">
      <UserSync
        isAuthenticated={user.isAuthenticated}
        userData={updatePayload}
      />
      <div className="max-w-[1200px] mx-auto flex items-center justify-between h-[76px] gap-4">
        <Logo />

        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-8 text-[15px] font-medium text-ink2"
        >
          <a href="#features" className="hover:text-ink transition-colors">
            Features
          </a>
          <a href="#how" className="hover:text-ink transition-colors">
            How it works
          </a>
        </nav>

        {user?.isAuthenticated ? (
          <div className="flex items-center gap-3">
            <UserButton />

            <Link href="/dashboard" className="button">
              Dashboard
            </Link>
          </div>
        ) : (
          <div className="flex items-center gap-2.5">
            <SignInButton mode="modal">
              <button className="button-secondary">Login</button>
            </SignInButton>

            <SignUpButton mode="modal">
              <button className="button">Get Started</button>
            </SignUpButton>
          </div>
        )}
      </div>
    </header>
  );
};

export default Navbar;
