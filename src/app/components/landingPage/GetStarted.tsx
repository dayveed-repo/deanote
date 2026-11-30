"use client";
import React from "react";
import Link from "next/link";
import { SignedIn, SignedOut, SignUpButton } from "@clerk/nextjs";
import { FiArrowRight } from "react-icons/fi";

// "Get Started" opens sign-up for visitors and goes to the dashboard for signed-in users
const GetStarted = ({
  className = "button",
  withArrow = false,
  label = "Get Started",
}: {
  className?: string;
  withArrow?: boolean;
  label?: string;
}) => {
  const content = (
    <>
      {label}
      {withArrow && <FiArrowRight className="w-[18px] h-[18px]" />}
    </>
  );

  return (
    <>
      <SignedOut>
        <SignUpButton mode="modal">
          <button className={className}>{content}</button>
        </SignUpButton>
      </SignedOut>
      <SignedIn>
        <Link href="/dashboard" className={className}>
          {content}
        </Link>
      </SignedIn>
    </>
  );
};

export default GetStarted;
