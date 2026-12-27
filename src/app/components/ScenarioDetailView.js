import Link from "next/link";
import { formatNumber, formatRupees } from "../lib/costCalculations";
import DownloadScenarioReportButton from "./DownloadScenarioReportButton";

function formatCreatedAt(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Unknown"
    : new Intl.DateTimeFormat("en-IN", {
        dateStyle: "long",
        timeStyle: "short",
      }).format(date);
}

function WorkloadDetails({ workload }) {
  const values = [
    ["Expected users", formatNumber(Number(workload?.expectedUsers))],
    [
      "Traffic template",
      workload?.trafficTemplate === "college-erp"
        ? "College ERP"
        : workload?.trafficTemplate === "food-delivery"
          ? "Food Delivery"
          : "Custom Workload",
    ],
    [
      "Software type",
      workload?.softwareType === "ready-made-software"
        ? "Use existing ready-made software"
        : "Develop a custom application",
    ],
    ["Infrastructure use", workload?.deploymentScope || "Unavailable"],
    ["OS-level control", workload?.osControl || "Unavailable"],
    ["Campus-only data", workload?.campusData || "Unavailable"],
    [
      "Required storage",
      `${formatNumber(Number(workload?.storageGb))} GB`,
    ],
    [
      "Monthly outgoing transfer",
      `${formatNumber(Number(workload?.monthlyTransferGb))} GB`,
    ],
  ];
  const traffic = Array.isArray(workload?.hourlyTraffic)
    ? workload.hourlyTraffic
    : [];

  return (
    <>
      <section className="scenario-panel" aria-labelledby="scenario-workload-title">
        <div className="scenario-panel-header">
          <div>
            <p className="scenario-section-kicker">Saved input snapshot</p>
            <h2 id="scenario-workload-title">Workload configuration</h2>
          </div>
          <span>{traffic.length} traffic values</span>
        </div>
        <dl className="scenario-facts">
          {values.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <div className="scenario-subsection-heading">
          <h3>Hourly traffic</h3>
          <span>Requests per second · 00:00–23:00</span>
        </div>
        {traffic.length === 24 ? (
          <div className="table-wrap">
            <table className="data-table scenario-traffic-table">
              <thead>
                <tr>
                  <th scope="col">Hour</th>
                  <th scope="col">Requests per second</th>
                </tr>
              </thead>
              <tbody>
                {traffic.map((value, hour) => (
                  <tr key={hour}>
                    <th scope="row">{`${String(hour).padStart(2, "0")}:00`}</th>
                    <td>{formatNumber(Number(value))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="scenario-empty-note">
            Complete hourly traffic data is not present in this saved record.
          </p>
        )}
      </section>
    </>
  );
}

function RecommendationDetails({ recommendations }) {
  const models = [
    ["Service model", recommendations?.service],
    ["Deployment model", recommendations?.deployment],
  ];

  return (
    <section className="scenario-panel" aria-labelledby="scenario-recommendations-title">
      <div className="scenario-panel-header">
        <div>
          <p className="scenario-section-kicker">Saved decision output</p>
          <h2 id="scenario-recommendations-title">Original recommendations</h2>
        </div>
      </div>
      {models.some(([, recommendation]) => recommendation) ? (
        <div className="scenario-model-grid">
          {models.map(([label, recommendation]) =>
            recommendation ? (
              <article className="scenario-model" key={label}>
                <p className="scenario-section-kicker">{label}</p>
                <h3>{recommendation.model}</h3>
                <p>{recommendation.description}</p>
                <div className="scenario-model-detail">
                  <h4>Reason</h4>
                  <p>{recommendation.reason}</p>
                </div>
                {recommendation.warning && (
                  <p className="scenario-warning">{recommendation.warning}</p>
                )}
                <div className="scenario-model-columns">
                  <div>
                    <h4>Advantages</h4>
                    <ul>
                      {(recommendation.advantages || []).map((advantage) => (
                        <li key={advantage}>{advantage}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h4>Consideration</h4>
                    <p>{recommendation.consideration || "Unavailable"}</p>
                  </div>
                </div>
                {recommendation.inputs?.length > 0 && (
                  <div className="scenario-model-detail">
                    <h4>Inputs used</h4>
                    <ul>
                      {recommendation.inputs.map((input) => (
                        <li key={input}>{input}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {recommendation.alternatives?.length > 0 && (
                  <div className="table-wrap scenario-alternatives">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th scope="col">Alternative</th>
                          <th scope="col">Reason not selected</th>
                        </tr>
                      </thead>
                      <tbody>
                        {recommendation.alternatives.map((alternative) => (
                          <tr key={alternative.model}>
                            <th scope="row">{alternative.model}</th>
                            <td>{alternative.reason}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </article>
            ) : null,
          )}
        </div>
      ) : (
        <p className="scenario-empty-note">
          Recommendation data is not present in this saved record.
        </p>
      )}
    </section>
  );
}

function CostDetails({ costs }) {
  const options = Array.isArray(costs?.options) ? costs.options : [];

  return (
    <section className="scenario-panel" aria-labelledby="scenario-costs-title">
      <div className="scenario-panel-header">
        <div>
          <p className="scenario-section-kicker">Saved estimate snapshot</p>
          <h2 id="scenario-costs-title">Cost breakdown</h2>
        </div>
        <span>Fictional ABES Cloud rate card</span>
      </div>
      {options.length > 0 ? (
        <div className="table-wrap">
          <table className="data-table scenario-cost-table">
            <thead>
              <tr>
                <th scope="col">Pricing option</th>
                <th scope="col">Instances / capacity</th>
                <th scope="col">Compute / subscription</th>
                <th scope="col">Storage</th>
                <th scope="col">Transfer</th>
                <th scope="col">Total monthly cost</th>
              </tr>
            </thead>
            <tbody>
              {options.map((option) => (
                <tr key={option.id}>
                  <th scope="row">{option.name}</th>
                  <td>{option.capacityLabel || "Unlimited capacity"}</td>
                  <td>{formatRupees(Number(option.baseCost))}</td>
                  <td>{formatRupees(Number(option.storageCost))}</td>
                  <td>{formatRupees(Number(option.transferCost))}</td>
                  <td>{formatRupees(Number(option.totalCost))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="scenario-empty-note">
          Cost estimate data is not present in this saved record.
        </p>
      )}
      {options.map((option) => (
        <div className="scenario-cost-breakdown" key={`${option.id}-detail`}>
          <h3>{option.name}</h3>
          <ul>
            <li>
              <span>{option.baseCostLabel || "Compute / subscription"}</span>
              <span>{option.baseCostFormula || "Formula unavailable"}</span>
              <strong>{formatRupees(Number(option.baseCost))}</strong>
            </li>
            <li>
              <span>Storage</span>
              <span>{option.storageFormula || "Formula unavailable"}</span>
              <strong>{formatRupees(Number(option.storageCost))}</strong>
            </li>
            <li>
              <span>Data transfer out</span>
              <span>{option.transferFormula || "Formula unavailable"}</span>
              <strong>{formatRupees(Number(option.transferCost))}</strong>
            </li>
          </ul>
          {option.tierCosts?.length > 0 && (
            <p>
              IaaS tiers:{" "}
              {option.tierCosts
                .map(
                  (tier) =>
                    `${tier.name} (${formatNumber(tier.instances)} instance${
                      tier.instances === 1 ? "" : "s"
                    }): ${formatRupees(tier.monthlyComputeCost)}${
                      tier.selected ? " · selected" : ""
                    }`,
                )
                .join("; ")}
            </p>
          )}
        </div>
      ))}
    </section>
  );
}

function SimulationDetails({ simulation }) {
  const hours = Array.isArray(simulation?.hourlyResults)
    ? simulation.hourlyResults
    : [];
  const events = Array.isArray(simulation?.scalingEvents)
    ? simulation.scalingEvents
    : [];
  const breaches = Array.isArray(simulation?.breaches)
    ? simulation.breaches
    : [];
  const metrics = [
    ["Peak traffic", `${formatNumber(Number(simulation?.peakTraffic))} req/s`],
    [
      "Peak required instances",
      formatNumber(Number(simulation?.peakRequiredInstances)),
    ],
    ["SLA breach hours", formatNumber(Number(simulation?.breachHours))],
    [
      "Over-provisioning waste",
      `${formatNumber(Number(simulation?.wastePercentage))}%`,
    ],
    [
      "Fixed monthly cost",
      formatRupees(Number(simulation?.fixedMonthlyCost)),
    ],
    [
      "Scaled monthly cost",
      formatRupees(Number(simulation?.scaledMonthlyCost)),
    ],
    ["Monthly savings", formatRupees(Number(simulation?.monthlySavings))],
  ];

  return (
    <section className="scenario-panel" aria-labelledby="scenario-simulation-title">
      <div className="scenario-panel-header">
        <div>
          <p className="scenario-section-kicker">Saved simulation snapshot</p>
          <h2 id="scenario-simulation-title">24-hour elasticity results</h2>
        </div>
        <span>Actual reviewed traffic pattern</span>
      </div>
      {hours.length > 0 ? (
        <>
          <dl className="scenario-simulation-metrics">
            {metrics.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <p className="table-note">
            Daily traffic is repeated over {formatNumber(Number(simulation.monthDays))}{" "}
            days for the monthly cost estimate. Fixed billing uses{" "}
            {formatNumber(Number(simulation.monthlyBillingHours))} hours.
          </p>
          <div className="table-wrap">
            <table className="data-table scenario-hourly-table">
              <thead>
                <tr>
                  <th scope="col">Hour</th>
                  <th scope="col">Traffic (req/s)</th>
                  <th scope="col">Required instances</th>
                  <th scope="col">Active instances</th>
                  <th scope="col">Available capacity</th>
                  <th scope="col">SLA breach</th>
                  <th scope="col">Shortfall (req/s)</th>
                </tr>
              </thead>
              <tbody>
                {hours.map((hour) => (
                  <tr
                    className={hour.isBreach ? "scenario-breach-row" : undefined}
                    key={hour.hour}
                  >
                    <th scope="row">{hour.label}</th>
                    <td>{formatNumber(Number(hour.actualTraffic))}</td>
                    <td>{formatNumber(Number(hour.requiredInstances))}</td>
                    <td>{formatNumber(Number(hour.activeInstances))}</td>
                    <td>{formatNumber(Number(hour.availableCapacity))}</td>
                    <td>{hour.isBreach ? "Yes" : "No"}</td>
                    <td>{formatNumber(Number(hour.capacityShortfall))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="scenario-subsection-heading">
            <h3>Scaling events</h3>
            <span>{events.length} scheduled actions</span>
          </div>
          {events.length > 0 ? (
            <div className="table-wrap">
              <table className="data-table scenario-event-table">
                <thead>
                  <tr>
                    <th scope="col">Requested</th>
                    <th scope="col">Action</th>
                    <th scope="col">Instances</th>
                    <th scope="col">Effective</th>
                    <th scope="col">Reason</th>
                  </tr>
                </thead>
                <tbody>
                  {events.map((event, index) => (
                    <tr key={`${event.requestedAt}-${event.action}-${index}`}>
                      <th scope="row">{event.requestedAt}</th>
                      <td>{event.action}</td>
                      <td>{formatNumber(Number(event.instancesChanged))}</td>
                      <td>{event.effectiveAt}</td>
                      <td>{event.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="scenario-empty-note">
              No scaling actions were needed.
            </p>
          )}

          <div className="scenario-subsection-heading">
            <h3>Individual SLA breach hours</h3>
            <span>{breaches.length} breach hours</span>
          </div>
          {breaches.length > 0 ? (
            <div className="table-wrap">
              <table className="data-table scenario-breach-table">
                <thead>
                  <tr>
                    <th scope="col">Hour</th>
                    <th scope="col">Traffic</th>
                    <th scope="col">Available instances</th>
                    <th scope="col">Required instances</th>
                    <th scope="col">Available capacity</th>
                    <th scope="col">Shortfall</th>
                  </tr>
                </thead>
                <tbody>
                  {breaches.map((breach) => (
                    <tr className="scenario-breach-row" key={breach.hour}>
                      <th scope="row">{breach.label}</th>
                      <td>{formatNumber(Number(breach.actualTraffic))} req/s</td>
                      <td>{formatNumber(Number(breach.availableInstances))}</td>
                      <td>{formatNumber(Number(breach.requiredInstances))}</td>
                      <td>
                        {formatNumber(Number(breach.availableCapacity))} req/s
                      </td>
                      <td>
                        {formatNumber(Number(breach.capacityShortfall))} req/s
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="scenario-empty-note">
              No SLA breach hours occurred in this simulation.
            </p>
          )}
        </>
      ) : (
        <p className="scenario-empty-note">
          Simulation data is not present in this saved record.
        </p>
      )}
    </section>
  );
}

export default function ScenarioDetailView({ scenario }) {
  return (
    <>
      <div className="page-heading scenario-page-heading">
        <div>
          <p className="page-kicker">CloudWise / Saved scenario</p>
          <h1>{scenario.name}</h1>
          <p className="page-description">
            Scenario ID: <code>{scenario.id}</code>
            <br />
            Created {formatCreatedAt(scenario.createdAt)}
          </p>
        </div>
        <div className="scenario-page-actions">
          <DownloadScenarioReportButton scenario={scenario} />
          <Link
            className="form-button form-button-secondary"
            href="/saved-scenarios"
          >
            All Saved Scenarios
          </Link>
        </div>
      </div>
      <p className="demo-notice">
        This page displays the original saved input and computed results.
        Changing the current workload does not modify this scenario.
      </p>
      <div className="scenario-detail-sections">
        <WorkloadDetails workload={scenario.workloadData} />
        <RecommendationDetails recommendations={scenario.recommendationData} />
        <CostDetails costs={scenario.costData} />
        <SimulationDetails simulation={scenario.simulationData} />
      </div>
    </>
  );
}
