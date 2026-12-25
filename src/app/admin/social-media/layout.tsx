import React from "react";

export default function AdminSocialMediaLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="prizma-studio -m-4 md:-m-6 min-h-[calc(100vh-4rem)] bg-[#FFF8F6] text-[#241916]">
      <link
        href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&family=Manrope:wght@500;600;700&family=Playfair+Display:wght@600;700&display=swap"
        rel="stylesheet"
      />
      {children}
    </div>
  );
}
