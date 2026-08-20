"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Navbar() {
  const pathname = usePathname();

  const isActive = (path: string) => {
    return pathname === path ? "text-primary border-b-2 border-primary font-semibold" : "text-gray-600 hover:text-primary font-medium";
  };

  return (
    <nav className="fixed top-0 w-full z-50 bg-white border-b border-gray-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          <div className="flex-shrink-0">
            <Link href="/" className="flex items-center">
              <img 
                src="https://www.uide.edu.ec/wp-content/uploads/2022/06/UIDE-R-web.png" 
                alt="UIDE Logo" 
                className="h-10 w-auto"
              />
            </Link>
          </div>
          
          <div className="hidden md:block">
            <div className="ml-10 flex items-center h-full space-x-8">
              <Link
                href="/"
                className={`py-2 transition-colors ${isActive("/")}`}
              >
                Elecciones
              </Link>
              {/* Admin route removed for voters */}
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}
