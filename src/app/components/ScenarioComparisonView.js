"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatNumber, formatRupees } from "../lib/costCalculations";
import { compareScenarios } from "../lib/scenarioComparison";

async function readJsonResponse(response) {
  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error("The server returned an unreadable response.");
  }

  if (!response.ok) {
    throw new Error(result.error || "The requested scenario could not be loaded.");
  }

  return result;
}

function displayNumber(value) {
  return value === null ? "Unavailable" : formatNumber(value);
}

function displayCurrency(value) {
  return value === null ? "Unavailable" : formatRupees(value);
}

function displayDifference(value, currency = false, unit = "") {
  if (value === null) {
    return "Unavailable";
  }

  const formatted = currency ? formatRupees(Math.abs(value)) : formatNumber(Math.abs(value));
  if (value === 0) {
    return currency ? formatted : `0${unit}`;
  }

  return `${value > 0 ? "+" : "−"}${formatted}${currency ? "" : unit}`;
}

function getLowestOptionName(costs, scenarioKey) {
  const available = costs
    .map((option) => ({
      name: option.name,
      total: option[scenarioKey].total,
    }))
    .filter((option) => option.total !== null);

  if (available.length === 0) {
    return "Unavailable";
  }

  const lowest = Math.min(...available.map((option) => option.total));
  return available
    .filter((option) => option.total === lowest)
    .map((option) => option.name)
    .join(" / ");
}

function WorkloadComparison({ rows }) {
  return (
    <section className="comparison-panel" aria-labelledby="comparison-workload-title">
      <div className="scenario-panel-header">
        <div>
          <p className="scenario-section-kicker">Input comparison</p>
          <h2 id="comparison-workload-title">Workload</h2>
        </div>
      </div>
      <div className="table-wrap">
        <table className="data-table comparison-table">
          <thead>
            <tr>
              <th scope="col">Measure</th>
              <th scope="col">Scenario A</th>
              <th scope="col">Scenario B</th>
              <th scope="col">Difference (B − A)</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const isNumeric = typeof row.a === "number" || typeof row.b === "number";
              const formatter = isNumeric ? displayNumber : (value) => value ?? "Unavailable";

              return (
                <tr key={row.label}>
                  <th scope="row">{row.label}</th>
                  <td>{formatter(row.a)}</td>
                  <td>{formatter(row.b)}</td>
                  <td>
                    {row.difference === undefined
                      ? "—"
                      : displayDifference(row.difference, false, row.unit)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function RecommendationComparison({ rows }) {
  return (
    <section className="comparison-panel" aria-labelledby="comparison-recommendations-title">
      <div className="scenario-panel-header">
        <div>
          <p className="scenario-section-kicker">Rule-based result</p>
          <h2 id="comparison-recommendations-title">Recommendations</h2>
        </div>
      </div>
      <div className="table-wrap">
        <table className="data-table comparison-table comparison-recommendation-table">
          <thead>
            <tr>
              <th scope="col">Model</th>
              <th scope="col">Scenario A</th>
              <th scope="col">Scenario B</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label}>
                <th scope="row">{row.label}</th>
                <td>
                  <strong>{row.a.model}</strong>
                  <p>{row.a.reason}</p>
                </td>
                <td>
                  <strong>{row.b.model}</strong>
                  <p>{row.b.reason}</p>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="table-note">
        Recommendations are based on workload fit and constraints, not just
        price.
      </p>
    </section>
  );
}

function CostComparison({ rows }) {
  return (
    <section className="comparison-panel" aria-labelledby="comparison-costs-title">
      <div className="scenario-panel-header">
        <div>
          <p className="scenario-section-kicker">Fictional ABES Cloud rate card</p>
          <h2 id="comparison-costs-title">Monthly cost by option</h2>
        </div>
        <span>INR · totals include storage and data transfer</span>
      </div>
      <div className="table-wrap">
        <table className="data-table comparison-cost-table">
          <thead>
            <tr>
              <th scope="col">Option</th>
              <th scope="col" colSpan="4">Scenario A</th>
              <th scope="col" colSpan="4">Scenario B</th>
              <th scope="col">Lower total</th>
              <th scope="col">Difference (B − A)</th>
            </tr>
            <tr>
              <th scope="col"></th>
              <th scope="col">Compute</th>
              <th scope="col">Storage</th>
              <th scope="col">Transfer</th>
              <th scope="col">Total</th>
              <th scope="col">Compute</th>
              <th scope="col">Storage</th>
              <th scope="col">Transfer</th>
              <th scope="col">Total</th>
              <th scope="col"></th>
              <th scope="col"></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <th scope="row">{row.name}</th>
                <td>{displayCurrency(row.a.compute)}</td>
                <td>{displayCurrency(row.a.storage)}</td>
                <td>{displayCurrency(row.a.transfer)}</td>
                <td className="comparison-cost-total">{displayCurrency(row.a.total)}</td>
                <td>{displayCurrency(row.b.compute)}</td>
                <td>{displayCurrency(row.b.storage)}</td>
                <td>{displayCurrency(row.b.transfer)}</td>
                <td className="comparison-cost-total">{displayCurrency(row.b.total)}</td>
                <td>{row.cheaper}</td>
                <td>{displayDifference(row.difference, true)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="table-note">
        Lower modeled cost is a price comparison, not a judgment that one
        architecture is more suitable.
      </p>
    </section>
  );
}

function ElasticityComparison({ rows }) {
  return (
    <section className="comparison-panel" aria-labelledby="comparison-elasticity-title">
      <div className="scenario-panel-header">
        <div>
          <p className="scenario-section-kicker">24-hour simulation</p>
          <h2 id="comparison-elasticity-title">Elasticity</h2>
        </div>
      </div>
      <div className="table-wrap">
        <table className="data-table comparison-table">
          <thead>
            <tr>
              <th scope="col">Measure</th>
              <th scope="col">Scenario A</th>
              <th scope="col">Scenario B</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label}>
                <th scope="row">{row.label}</th>
                <td>
                  {row.currency
                    ? displayCurrency(row.a)
                    : `${displayNumber(row.a)}${row.unit || ""}`}
                </td>
                <td>
                  {row.currency
                    ? displayCurrency(row.b)
                    : `${displayNumber(row.b)}${row.unit || ""}`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function ComparisonResults({ scenarioA, scenarioB }) {
  const comparison = compareScenarios(scenarioA, scenarioB);
  const costDifference = comparison.lowestMonthlyCost.difference;
  let costSummary = "Unavailable";
  if (costDifference !== null) {
    costSummary =
      costDifference === 0
        ? "Equal lowest modeled total"
        : `${comparison.lowestMonthlyCost.cheaper} is lower by ${formatRupees(
            Math.abs(costDifference),
          )}`;
  }

  return (
    <div className="comparison-results">
      <section className="comparison-summary" aria-labelledby="comparison-summary-title">
        <div>
          <p className="scenario-section-kicker">Summary · B minus A</p>
          <h2 id="comparison-summary-title">Cost and workload differences</h2>
        </div>
        <dl className="comparison-summary-grid">
          <div>
            <dt>Scenario A lowest total</dt>
            <dd>{displayCurrency(comparison.lowestMonthlyCost.a)}</dd>
            <span>{getLowestOptionName(comparison.costs, "a")}</span>
          </div>
          <div>
            <dt>Scenario B lowest total</dt>
            <dd>{displayCurrency(comparison.lowestMonthlyCost.b)}</dd>
            <span>{getLowestOptionName(comparison.costs, "b")}</span>
          </div>
          <div>
            <dt>Lower modeled total</dt>
            <dd>{costSummary}</dd>
            <span>Price alone does not determine suitability.</span>
          </div>
          {comparison.workload
            .filter((row) => row.difference !== undefined)
            .map((row) => (
              <div key={row.label}>
                <dt>{row.label} difference</dt>
                <dd>{displayDifference(row.difference, false)}</dd>
                <span>Scenario B minus Scenario A</span>
              </div>
            ))}
        </dl>
        <p className="comparison-suitability-note">
          Use the recommendation reasons and workload constraints to assess
          suitability. A lower estimate does not automatically make an
          architecture the better choice.
        </p>
      </section>

      <WorkloadComparison rows={comparison.workload} />
      <RecommendationComparison rows={comparison.recommendations} />
      <CostComparison rows={comparison.costs} />
      <ElasticityComparison rows={comparison.elasticity} />
    </div>
  );
}

export default function ScenarioComparisonView() {
  const [scenarios, setScenarios] = useState([]);
  const [scenarioAId, setScenarioAId] = useState("");
  const [scenarioBId, setScenarioBId] = useState("");
  const [comparison, setComparison] = useState(null);
  const [status, setStatus] = useState("loading");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;

    async function loadScenarios() {
      try {
        const response = await fetch("/api/scenarios", { cache: "no-store" });
        const result = await readJsonResponse(response);
        if (active) {
          setScenarios(result.scenarios);
          setStatus("ready");
        }
      } catch (error) {
        if (active) {
          setMessage(
            error instanceof Error
              ? error.message
              : "Saved scenarios could not be loaded.",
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

  async function handleCompare(event) {
    event.preventDefault();
    setComparison(null);

    if (!scenarioAId || !scenarioBId) {
      setMessage("Select two saved scenarios to compare.");
      return;
    }
    if (scenarioAId === scenarioBId) {
      setMessage("Choose two different saved scenarios.");
      return;
    }

    setMessage("");
    setStatus("comparing");

    try {
      const [responseA, responseB] = await Promise.all([
        fetch(`/api/scenarios/${encodeURIComponent(scenarioAId)}`, {
          cache: "no-store",
        }),
        fetch(`/api/scenarios/${encodeURIComponent(scenarioBId)}`, {
          cache: "no-store",
        }),
      ]);
      const [resultA, resultB] = await Promise.all([
        readJsonResponse(responseA),
        readJsonResponse(responseB),
      ]);

      setComparison([resultA.scenario, resultB.scenario]);
      setStatus("ready");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "The selected scenarios could not be compared.",
      );
      setStatus("ready");
    }
  }

  function changeScenarioA(event) {
    const nextId = event.target.value;
    setScenarioAId(nextId);
    setComparison(null);
    setMessage("");
    if (nextId && nextId === scenarioBId) {
      setScenarioBId("");
    }
  }

  function changeScenarioB(event) {
    const nextId = event.target.value;
    setScenarioBId(nextId);
    setComparison(null);
    setMessage("");
    if (nextId && nextId === scenarioAId) {
      setScenarioAId("");
    }
  }

  const isComparing = status === "comparing";

  return (
    <>
      <div className="page-heading">
        <div>
          <p className="page-kicker">CloudWise / Decision support</p>
          <h1>Scenario Comparison</h1>
          <p className="page-description">
            Compare saved workload snapshots, their recommendations, five
            estimated cost options, and elasticity results.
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
          <p>{message}</p>
        </section>
      )}

      {status !== "loading" && status !== "error" && (
        <>
          {scenarios.length < 2 ? (
            <section className="comparison-empty-state" role="status">
              <h2>Two saved scenarios are needed</h2>
              <p>
                {scenarios.length === 0
                  ? "There are no saved scenarios to compare yet."
                  : "Only one scenario is saved. Save another distinct workload before comparing."}
              </p>
              <Link className="form-button form-button-primary" href="/saved-scenarios">
                Open Saved Scenarios
              </Link>
            </section>
          ) : (
            <section className="comparison-selector-panel" aria-labelledby="comparison-selector-title">
              <div className="scenario-panel-header">
                <div>
                  <p className="scenario-section-kicker">Select database records</p>
                  <h2 id="comparison-selector-title">Choose two scenarios</h2>
                </div>
                <span>{scenarios.length} saved</span>
              </div>
              <form className="comparison-selector-form" onSubmit={handleCompare}>
                <div className="comparison-select-field">
                  <label htmlFor="scenario-a">Scenario A</label>
                  <select
                    className="form-control"
                    id="scenario-a"
                    value={scenarioAId}
                    onChange={changeScenarioA}
                    disabled={isComparing}
                    required
                  >
                    <option value="">Select a saved scenario</option>
                    {scenarios.map((scenario) => (
                      <option
                        key={scenario.id}
                        value={scenario.id}
                        disabled={scenario.id === scenarioBId}
                      >
                        {scenario.name} · {scenario.id.slice(0, 8)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="comparison-select-field">
                  <label htmlFor="scenario-b">Scenario B</label>
                  <select
                    className="form-control"
                    id="scenario-b"
                    value={scenarioBId}
                    onChange={changeScenarioB}
                    disabled={isComparing}
                    required
                  >
                    <option value="">Select another scenario</option>
                    {scenarios.map((scenario) => (
                      <option
                        key={scenario.id}
                        value={scenario.id}
                        disabled={scenario.id === scenarioAId}
                      >
                        {scenario.name} · {scenario.id.slice(0, 8)}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  className="form-button form-button-primary"
                  type="submit"
                  disabled={isComparing || !scenarioAId || !scenarioBId}
                >
                  {isComparing ? "Loading comparison…" : "Compare"}
                </button>
              </form>
              {message && (
                <p className="scenario-feedback scenario-feedback-error" role="alert">
                  {message}
                </p>
              )}
            </section>
          )}

          {comparison && (
            <>
              <div className="comparison-scenario-headings">
                <p><strong>Scenario A:</strong> {comparison[0].name}</p>
                <p><strong>Scenario B:</strong> {comparison[1].name}</p>
              </div>
              <ComparisonResults
                scenarioA={comparison[0]}
                scenarioB={comparison[1]}
              />
            </>
          )}
        </>
      )}
    </>
  );
}
