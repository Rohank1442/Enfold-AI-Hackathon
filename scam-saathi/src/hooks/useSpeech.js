/* Bind browser speech to React with cleanup safe under StrictMode. */
import { useEffect, useRef, useState } from "react";
import { createSpeechController } from "../speech.js";

/** Expose explicit speech playback actions and their current status. */
export default function useSpeech() {
  const controller = useRef(null);
  const [state, setState] = useState({ status: "idle", error: null });

  // Each StrictMode setup owns a fresh controller after the previous cleanup.
  useEffect(() => {
    const instance = createSpeechController({
      synthesis: window.speechSynthesis,
      Utterance: window.SpeechSynthesisUtterance,
      onChange: setState,
    });
    controller.current = instance;
    /** Stop sound on page exit while allowing restoration from browser cache. */
    function stopOnPageHide() { instance.cancel(); }
    /** Do not continue speaking sensitive guidance when the app is backgrounded. */
    function visibilityChanged() { if (document.hidden) instance.cancel(); }
    window.addEventListener("pagehide", stopOnPageHide);
    document.addEventListener("visibilitychange", visibilityChanged);
    return () => {
      window.removeEventListener("pagehide", stopOnPageHide);
      document.removeEventListener("visibilitychange", visibilityChanged);
      instance.dispose();
      controller.current = null;
    };
  }, []);

  /** Speak using the current mounted controller. */
  function speak(text, language) { controller.current?.speak(text, language); }

  /** Stop playback and clear a prior speech error. */
  function cancel() { controller.current?.cancel(); }

  return { ...state, speak, cancel };
}
