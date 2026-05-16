import { BrowserRouter, Routes, Route, Link, useLocation } from "react-router-dom";
import { Home, Camera, BookOpen, Search } from "lucide-react";
import { cn } from "./lib/utils";

import DashboardScreen from "./pages/Dashboard";
import CaptureScreen from "./pages/Capture";
import ReviewScreen from "./pages/Review";
import DictionaryScreen from "./pages/Dictionary";

function Nav() {
  const location = useLocation();
  const links = [
    { href: "/", label: "Home", icon: Home },
    { href: "/capture", label: "Extract", icon: Camera },
    { href: "/review", label: "Review", icon: BookOpen },
    { href: "/dictionary", label: "Words", icon: Search },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-slate-200 safe-area-pb">
      <div className="flex justify-around items-center h-16 max-w-md mx-auto">
        {links.map((link) => (
          <Link
            key={link.href}
            to={link.href}
            className={cn(
              "flex flex-col items-center justify-center w-full h-full space-y-1 text-slate-500 hover:text-slate-900 transition-colors",
              location.pathname === link.href && "text-blue-600 hover:text-blue-700"
            )}
          >
            <link.icon className="w-5 h-5" />
            <span className="text-[10px] font-medium tracking-wide uppercase">{link.label}</span>
          </Link>
        ))}
      </div>
    </nav>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-slate-50 text-slate-900 pb-20 selection:bg-blue-100">
        <main className="max-w-md mx-auto pt-6 px-4">
          <Routes>
            <Route path="/" element={<DashboardScreen />} />
            <Route path="/capture" element={<CaptureScreen />} />
            <Route path="/review" element={<ReviewScreen />} />
            <Route path="/dictionary" element={<DictionaryScreen />} />
          </Routes>
        </main>
        <Nav />
      </div>
    </BrowserRouter>
  );
}
