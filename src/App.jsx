import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { applyAccent, readStoredAccent } from "./lib/accent";
import { supports3d } from "./three/capabilities";
import { SceneBackdrop } from "./components/SceneBackdrop";
import { TopBar } from "./components/TopBar";
import { Hero } from "./components/Hero";
import { About } from "./components/About";
import { Experience } from "./components/Experience";
import { Projects } from "./components/Projects";
import { Skills } from "./components/Skills";
import { Contact } from "./components/Contact";
import { Footer } from "./components/Footer";
import { ResumeDialog } from "./components/ResumeDialog";

// The chatbot is opt-in through REACT_APP_CHATBOT_ENABLED. When it is off, its
// chunk is never requested.
const ChatWidget = __CHATBOT_ENABLED__ ? lazy(() => import("./chat/ChatWidget")) : null;

export default function App() {
  const [accent, setAccent] = useState(readStoredAccent);
  const [resumeOpen, setResumeOpen] = useState(false);
  // Decided once: if false, three.js is never downloaded.
  const [enable3d] = useState(supports3d);

  useEffect(() => {
    applyAccent(accent);
  }, [accent]);

  const openResume = useCallback(() => setResumeOpen(true), []);
  const closeResume = useCallback(() => setResumeOpen(false), []);

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <SceneBackdrop enable3d={enable3d} accent={accent} />
      <TopBar accent={accent} onAccentChange={setAccent} onResumeOpen={openResume} />

      <div className="page">
        <main id="main">
          <Hero onResumeOpen={openResume} />
          <About />
          <Experience />
          <Projects />
          <Skills />
          <Contact />
        </main>
        <Footer />
      </div>

      <ResumeDialog open={resumeOpen} onClose={closeResume} />

      {ChatWidget && (
        <Suspense fallback={null}>
          <ChatWidget />
        </Suspense>
      )}
    </>
  );
}
