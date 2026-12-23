import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { errorMessage } from "./api";
import { createExercise } from "./practice";

/** Starts an exercise and opens it when it's ready. `busy` is the concept being written, or null. */
export function usePractice() {
  const navigate = useNavigate();
  const [state, setState] = useState({ busy: null, status: "", error: "" });
  const mounted = useRef(true);
  const running = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const start = useCallback(
    async (concept, language) => {
      if (running.current) return;
      running.current = true;
      const update = (patch) => mounted.current && setState((s) => ({ ...s, ...patch }));
      update({ busy: concept, status: "", error: "" });
      try {
        const id = await createExercise({ concept, language, onStatus: (status) => update({ status }) });
        // Don't pull them away if they've moved on; it's waiting on the Learned page.
        if (mounted.current) navigate(`/learn/practice/${id}`);
      } catch (err) {
        update({ error: errorMessage(err) });
      } finally {
        running.current = false;
        update({ busy: null, status: "" });
      }
    },
    [navigate]
  );

  return { ...state, start };
}
