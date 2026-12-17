/* Bind the consent-bound audio stream controller to React lifecycle cleanup. */
import { useEffect, useRef, useState } from "react";
import { prepareMicrophone } from "../audio/capture.js";
import { createAudioStream } from "../audio/stream.js";

/** Expose streaming state without storing recordings or restarting capture automatically. */
export default function useAudioStream() {
  const controller = useRef(null);
  const [state, setState] = useState({ status: "consent", segments: [], error: null, metrics: null });
  useEffect(() => {
    const instance = createAudioStream({ prepareAudio: prepareMicrophone, WebSocketClass: window.WebSocket, location: window.location, onChange: setState });
    controller.current = instance;
    /** Stop transmission on navigation/backgrounding, including a phone screen lock. */
    function stopOnExit() { instance.cancel(); }
    /** Backgrounded recording must require a new deliberate user action. */
    function visibilityChanged() { if (document.hidden) stopOnExit(); }
    window.addEventListener("pagehide", stopOnExit);
    document.addEventListener("visibilitychange", visibilityChanged);
    return () => {
      window.removeEventListener("pagehide", stopOnExit);
      document.removeEventListener("visibilitychange", visibilityChanged);
      instance.dispose();
      controller.current = null;
    };
  }, []);

  /** Start only after the user agrees to provider processing. */
  function start(language) { controller.current?.start(language, true, true); }
  /** Stop capture and drain the final provider transcript. */
  function finish() { controller.current?.finish(); }
  /** Withdraw consent immediately and release resources. */
  function cancel() { controller.current?.cancel(); }

  return { ...state, start, finish, cancel };
}
