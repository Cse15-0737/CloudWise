"use client";

import Link from "next/link";
import { useState } from "react";

export default function SaveScenarioForm({ workload }) {
  const [name, setName] = useState("");
  const [status, setStatus] = useState("idle");
  const [message, setMessage] = useState("");
  const [scenarioId, setScenarioId] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setStatus("saving");
    setMessage("");
    setScenarioId("");

    try {
      const response = await fetch("/api/scenarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, workload }),
      });
      const result = await response.json();

      if (!response.ok) {
        setStatus("error");
        setMessage(result.error || "The scenario could not be saved.");
        return;
      }

      setName("");
      setScenarioId(result.scenario.id);
      setStatus("saved");
      setMessage(`Scenario "${result.scenario.name}" saved.`);
    } catch {
      setStatus("error");
      setMessage("The scenario could not be saved. Check the server connection and try again.");
    }
  }

  return (
    <section className="save-scenario-panel" aria-labelledby="save-scenario-title">
      <div>
        <p className="scenario-section-kicker">Scenario snapshot</p>
        <h3 id="save-scenario-title">Save this workload and its results</h3>
        <p>
          Recommendations, all five cost estimates, and the 24-hour simulation
          are recalculated and saved with this workload.
        </p>
      </div>
      <form className="save-scenario-form" onSubmit={handleSubmit}>
        <label htmlFor="scenario-name">Scenario name</label>
        <div className="save-scenario-controls">
          <input
            className="form-control"
            id="scenario-name"
            name="name"
            type="text"
            maxLength="100"
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="e.g. ERP term start"
            disabled={status === "saving"}
          />
          <button
            className="form-button form-button-primary"
            type="submit"
            disabled={status === "saving"}
          >
            {status === "saving" ? "Saving…" : "Save Scenario"}
          </button>
        </div>
        {message && (
          <p
            className={
              status === "error"
                ? "save-scenario-message save-scenario-error"
                : "save-scenario-message"
            }
            role={status === "error" ? "alert" : "status"}
          >
            {message}
            {status === "saved" && scenarioId && (
              <>
                {" "}
                <Link href={`/scenario/${scenarioId}`}>Open scenario</Link>
              </>
            )}
          </p>
        )}
      </form>
    </section>
  );
}
