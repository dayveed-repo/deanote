import React from "react";
import Logo from "../Logo";

const Footer: React.FC = () => {
  return (
    <footer className="w-full">
      <div className="max-w-[1200px] mx-auto px-4 md:px-8 py-10 flex flex-wrap items-center justify-between gap-4 text-sm text-ink2">
        <Logo size="sm" />
        <p>&copy; 2025 Deanote. All rights reserved.</p>
      </div>
    </footer>
  );
};

export default Footer;
