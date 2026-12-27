"use client";

import { useEffect, useState } from "react";
import {
  getWorkloadInputErrors,
  WORKLOAD_STORAGE_KEY,
  WORKLOAD_UPDATED_EVENT,
} from "../lib/recommendations";

export function useReviewedWorkload() {
  const [result, setResult] = useState({
    status: "loading",
    workload: null,
    errors: [],
  });

  useEffect(() => {
    function loadWorkload() {
      try {
        const savedWorkload = window.sessionStorage.getItem(
          WORKLOAD_STORAGE_KEY,
        );

        if (!savedWorkload) {
          setResult({ status: "missing", workload: null, errors: [] });
          return;
        }

        const workload = JSON.parse(savedWorkload);
        const errors = getWorkloadInputErrors(workload);

        setResult({
          status: errors.length > 0 ? "invalid" : "ready",
          workload,
          errors,
        });
      } catch {
        setResult({
          status: "unavailable",
          workload: null,
          errors: ["Reviewed workload data could not be read from this browser session."],
        });
      }
    }

    const timer = window.setTimeout(loadWorkload, 0);
    window.addEventListener(WORKLOAD_UPDATED_EVENT, loadWorkload);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(WORKLOAD_UPDATED_EVENT, loadWorkload);
    };
  }, []);

  return result;
}
