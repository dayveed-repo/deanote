import React from "react";
import Link from "next/link";

const Logo = ({ size = "md" }: { size?: "sm" | "md" }) => {
  const small = size === "sm";

  return (
    <Link
      href="/"
      className={`logo-text flex items-center gap-2.5 font-display font-bold text-ink ${
        small ? "text-xl" : "text-2xl"
      }`}
    >
      <span
        className={`grid place-items-center rounded-[9px] bg-violet ${
          small ? "w-6 h-6" : "w-7 h-7"
        }`}
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#fff"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M6 4h9l4 4v12H6z" />
          <path d="M10 13h6M10 17h4" />
        </svg>
      </span>
      Deanote
    </Link>
  );
};

export default Logo;
