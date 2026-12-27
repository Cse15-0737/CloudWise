"use client";

import { useState } from "react";

function getFileName(scenarioName) {
  const safeName = String(scenarioName || "scenario")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
  return `cloudwise-${safeName || "scenario"}-report.pdf`;
}

export default function DownloadScenarioReportButton({ scenario }) {
  const [status, setStatus] = useState("idle");

  async function downloadReport() {
    setStatus("generating");
    try {
      const { createScenarioReportPdf } = await import("../lib/scenarioPdfReport");
      const report = createScenarioReportPdf(scenario);
      report.save(getFileName(scenario?.name));
      setStatus("done");
    } catch {
      setStatus("error");
    }
  }

  return (
    <div className="scenario-report-action">
      <button
        className="form-button form-button-primary"
        type="button"
        onClick={downloadReport}
        disabled={status === "generating"}
      >
        {status === "generating" ? "Preparing PDF..." : "Download PDF Report"}
      </button>
      {status === "done" && (
        <p className="scenario-report-message" role="status">
          The scenario report has been downloaded.
        </p>
      )}
      {status === "error" && (
        <p className="scenario-report-message scenario-report-error" role="alert">
          The PDF could not be generated. Please try again.
        </p>
      )}
    </div>
  );
}
