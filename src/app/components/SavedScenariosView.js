"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatRupees } from "../lib/costCalculations";

function formatCreatedAt(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Unknown"
    : new Intl.DateTimeFormat("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(date);
}

export default function SavedScenariosView() {
  const [scenarios, setScenarios] = useState([]);
  const [status, setStatus] = useState("loading");
  const [errorMessage, setErrorMessage] = useState("");
  const [notice, setNotice] = useState("");
  const [deletingId, setDeletingId] = useState("");

  useEffect(() => {
    let active = true;

    async function loadScenarios() {
      try {
        const response = await fetch("/api/scenarios", {
          cache: "no-store",
        });
        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error || "Scenarios could not be loaded.");
        }

        if (active) {
          setScenarios(result.scenarios);
          setStatus("ready");
        }
      } catch (error) {
        if (active) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Scenarios could not be loaded.",
          );
          setStatus("error");
        }
      }
    }

    const timer = window.setTimeout(loadScenarios, 0);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, []);

  async function handleDelete(scenario) {
    const confirmed = window.confirm(
      `Delete "${scenario.name}"? This saved scenario cannot be recovered.`,
    );
    if (!confirmed) {
      return;
    }

    setDeletingId(scenario.id);
    setErrorMessage("");
    setNotice("");

    try {
      const response = await fetch(
        `/api/scenarios/${encodeURIComponent(scenario.id)}`,
        { method: "DELETE" },
      );
      const result = await response.json();

      if (!response.ok) {
        setErrorMessage(result.error || "The scenario could not be deleted.");
        return;
      }

      setScenarios((currentScenarios) =>
        currentScenarios.filter((item) => item.id !== scenario.id),
      );
      setNotice(`Scenario "${scenario.name}" deleted.`);
    } catch {
      setErrorMessage(
        "The scenario could not be deleted. Check the server connection and try again.",
      );
    } finally {
      setDeletingId("");
    }
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <p className="page-kicker">CloudWise / Stored records</p>
          <h1>Saved Scenarios</h1>
          <p className="page-description">
            Open or remove workload snapshots stored in the CloudWise Neon
            database.
          </p>
        </div>
      </div>

      {status === "loading" && (
        <p className="recommendation-message" role="status">
          Loading saved scenarios…
        </p>
      )}

      {status === "error" && (
        <section className="recommendation-message" role="alert">
          <h2>Saved scenarios are unavailable</h2>
          <p>{errorMessage}</p>
          <p>
            Confirm DATABASE_URL in the local environment and run{" "}
            <code>database/schema.sql</code> in the Neon SQL Editor.
          </p>
        </section>
      )}

      {status === "ready" && (
        <section
          className="scenario-list-panel"
          aria-labelledby="scenario-list-title"
        >
          <div className="scenario-panel-header">
            <div>
              <p className="scenario-section-kicker">Database records</p>
              <h2 id="scenario-list-title">Scenario library</h2>
            </div>
            <span>{scenarios.length} saved</span>
          </div>

          {errorMessage && (
            <p className="scenario-feedback scenario-feedback-error" role="alert">
              {errorMessage}
            </p>
          )}
          {notice && (
            <p className="scenario-feedback" role="status">
              {notice}
            </p>
          )}

          {scenarios.length === 0 ? (
            <div className="scenario-empty-state">
              <h3>No saved scenarios yet</h3>
              <p>
                Review a workload, then use Save Scenario to store its inputs
                and calculated results.
              </p>
              <Link
                className="form-button form-button-primary"
                href="/workload-configuration"
              >
                Configure a Workload
              </Link>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="data-table saved-scenario-table">
                <thead>
                  <tr>
                    <th scope="col">Scenario</th>
                    <th scope="col">Scenario ID</th>
                    <th scope="col">Created</th>
                    <th scope="col">Service model</th>
                    <th scope="col">Deployment model</th>
                    <th scope="col">Lowest estimated monthly cost</th>
                    <th scope="col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {scenarios.map((scenario) => (
                    <tr key={scenario.id}>
                      <th scope="row">{scenario.name}</th>
                      <td className="scenario-id-cell">{scenario.id}</td>
                      <td>{formatCreatedAt(scenario.createdAt)}</td>
                      <td>{scenario.serviceModel}</td>
                      <td>{scenario.deploymentModel}</td>
                      <td>
                        {scenario.estimatedMonthlyCost === null
                          ? "Unavailable"
                          : formatRupees(scenario.estimatedMonthlyCost)}
                      </td>
                      <td>
                        <div className="scenario-actions">
                          <Link
                            className="form-button form-button-secondary"
                            href={`/scenario/${scenario.id}`}
                          >
                            Open
                          </Link>
                          <button
                            className="form-button scenario-delete-button"
                            type="button"
                            onClick={() => handleDelete(scenario)}
                            disabled={deletingId === scenario.id}
                          >
                            {deletingId === scenario.id
                              ? "Deleting…"
                              : "Delete"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </>
  );
}
