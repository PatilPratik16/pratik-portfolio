import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import Navbar from "./components/layout/Navbar";
import Footer from "./components/layout/Footer";
import Starfield from "./components/layout/Starfield";
import CursorGlow from "./components/layout/CursorGlow";
import ScrollProgress from "./components/layout/ScrollProgress";
import ScrollRail from "./components/layout/ScrollRail";
import { ToastProvider } from "./components/ui/Toast";
import Home from "./pages/Home";
import useSmoothScroll from "./hooks/useSmoothScroll";

const NotFound = lazy(() => import("./pages/NotFound"));
const Inbox = lazy(() => import("./pages/Inbox"));

export default function App() {
  return (
    <ToastProvider>
      <Routes>
        {/* Private and deliberately not linked from anywhere; it has none of the portfolio's chrome */}
        <Route
          path="/inbox"
          element={
            <Suspense fallback={<div className="min-h-screen" />}>
              <Inbox />
            </Suspense>
          }
        />
        <Route path="*" element={<Site />} />
      </Routes>
    </ToastProvider>
  );
}

function Site() {
  useSmoothScroll();

  return (
    <>
      <Starfield />
      <CursorGlow />
      <ScrollProgress />
      <ScrollRail />
      <Navbar />

      <main id="main" className="relative">
        <Suspense fallback={<div className="min-h-screen" />}>
          <Routes>
            <Route path="/" element={<Home />} />
            {/* Old multi-page URLs redirect to the matching section */}
            <Route path="/about" element={<Navigate to="/#about" replace />} />
            <Route path="/project" element={<Navigate to="/#projects" replace />} />
            <Route path="/experience" element={<Navigate to="/#experience" replace />} />
            <Route path="/hire" element={<Navigate to="/#contact" replace />} />
            <Route path="/work/*" element={<Navigate to="/#work" replace />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>

      <Footer />
    </>
  );
}
