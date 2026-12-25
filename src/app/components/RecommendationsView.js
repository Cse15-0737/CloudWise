"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getRecommendations, WORKLOAD_STORAGE_KEY } from "../lib/recommendations";

function ModelPanel({ heading, recommendation }) {
  const headingId = `${heading.replace(/\s+/g, "-")}-title`;

  return (
    <section className="recommendation-panel" aria-labelledby={headingId}>
      <div className="recommendation-panel-header">
        <div>
          <p className="recommendation-kicker">Recommended {heading}</p>
          <h2 id={headingId}>{recommendation.model}</h2>
        </div>
        <span className="recommendation-status">Rule-based result</span>
      </div>

      <div className="recommendation-panel-content">
        <p className="recommendation-description">{recommendation.description}</p>

        {recommendation.warning && (
          <p className="recommendation-warning" role="status">
            {recommendation.warning}
          </p>
        )}

        <div className="recommendation-detail-grid">
          <div>
            <h3>Why this was selected</h3>
            <p>{recommendation.reason}</p>
          </div>
          <div>
            <h3>Inputs used</h3>
            <ul className="recommendation-inputs">
              {recommendation.inputs.map((input) => (
                <li key={input}>{input}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3>Advantages</h3>
            <ul>
              {recommendation.advantages.map((advantage) => (
                <li key={advantage}>{advantage}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3>Consideration</h3>
            <p>{recommendation.consideration}</p>
          </div>
        </div>

        <div className="alternatives-section">
          <h3>Other models considered</h3>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Alternative</th>
                  <th scope="col">Model description</th>
                  <th scope="col">Why it was not selected</th>
                </tr>
              </thead>
              <tbody>
                {recommendation.alternatives.map((alternative) => (
                  <tr key={alternative.model}>
                    <td>{alternative.model}</td>
                    <td>{alternative.description}</td>
                    <td>{alternative.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}

function WorkloadFacts({ workload }) {
  const softwareType =
    workload.softwareType === "custom-application"
      ? "Develop a custom application"
      : "Use existing ready-made software";
  const scopes = {
    "general-public": "General public access",
    "dedicated-organisation": "Dedicated use by one organisation",
    "public-and-protected":
      "Public-facing application with protected internal data",
    "shared-institutions": "Shared by multiple institutions",
  };

  return (
    <section className="workload-facts" aria-labelledby="inputs-title">
      <div className="recommendation-panel-header">
        <div>
          <p className="recommendation-kicker">Reviewed input</p>
          <h2 id="inputs-title">Workload details</h2>
        </div>
        <Link className="inline-link" href="/workload-configuration">
          Edit workload
        </Link>
      </div>
      <dl className="workload-facts-grid">
        <div>
          <dt>Expected users</dt>
          <dd>{workload.expectedUsers}</dd>
        </div>
        <div>
          <dt>Software type</dt>
          <dd>{softwareType}</dd>
        </div>
        <div>
          <dt>Infrastructure use</dt>
          <dd>{scopes[workload.deploymentScope]}</dd>
        </div>
        <div>
          <dt>OS-level control</dt>
          <dd>{workload.osControl}</dd>
        </div>
        <div>
          <dt>Campus-only data</dt>
          <dd>{workload.campusData}</dd>
        </div>
        <div>
          <dt>Required storage</dt>
          <dd>{workload.storageGb} GB</dd>
        </div>
        <div>
          <dt>Monthly outgoing transfer</dt>
          <dd>{workload.monthlyTransferGb} GB</dd>
        </div>
        <div>
          <dt>Traffic profile</dt>
          <dd>
            {workload.trafficTemplate === "custom"
              ? "Custom Workload"
              : workload.trafficTemplate === "college-erp"
                ? "College ERP sample"
                : "Food Delivery sample"}
          </dd>
        </div>
      </dl>
    </section>
  );
}

export default function RecommendationsView() {
  const [workload, setWorkload] = useState(null);
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const savedWorkload = window.sessionStorage.getItem(
          WORKLOAD_STORAGE_KEY,
        );
        if (!savedWorkload) {
          setStatus("missing");
          return;
        }

        setWorkload(JSON.parse(savedWorkload));
        setStatus("ready");
      } catch {
        setStatus("invalid");
      }
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  const result = status === "ready" ? getRecommendations(workload) : null;

  return (
    <>
      <div className="page-heading">
        <div>
          <p className="page-kicker">CloudWise / Decision output</p>
          <h1>Recommendations</h1>
          <p className="page-description">
            Recommendations follow explicit rules from the reviewed workload.
            No performance scores or cost savings are estimated.
          </p>
        </div>
      </div>

      {status === "loading" && (
        <p className="recommendation-message" role="status">
          Loading the reviewed workload…
        </p>
      )}

      {(status === "missing" || status === "invalid") && (
        <section className="recommendation-message" role="status">
          <h2>
            {status === "missing"
              ? "Review a workload first"
              : "The reviewed workload could not be read"}
          </h2>
          <p>
            {status === "missing"
              ? "Submit a valid workload configuration to see recommendations based on your inputs."
              : "Browser session data is unavailable or invalid. Review the workload again to create a fresh recommendation input."}
          </p>
          <Link className="form-button form-button-primary" href="/workload-configuration">
            Go to Workload Configuration
          </Link>
        </section>
      )}

      {status === "ready" && result?.errors.length > 0 && (
        <section className="recommendation-message" role="alert">
          <h2>Workload inputs need attention</h2>
          <p>Recommendations are withheld until these values are corrected:</p>
          <ul>
            {result.errors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
          <Link className="form-button form-button-primary" href="/workload-configuration">
            Edit Workload
          </Link>
        </section>
      )}

      {status === "ready" && result?.errors.length === 0 && (
        <div className="recommendations-content">
          <p className="recommendation-method-note">
            Recommendations use only the selected software type, OS control,
            infrastructure-use scope, and campus data restriction. Other
            workload inputs are shown for context and are not used in these
            model-selection rules.
          </p>

          <WorkloadFacts workload={result.workload} />
          <ModelPanel heading="service model" recommendation={result.service} />
          <ModelPanel
            heading="deployment model"
            recommendation={result.deployment}
          />
          <p className="method-link-note">
            The decision order and examples are documented in{" "}
            <Link href="/how-we-decide">How We Decide</Link>.
          </p>
        </div>
      )}
    </>
  );
}
