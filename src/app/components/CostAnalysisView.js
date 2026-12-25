"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { calculateMonthlyCosts, formatNumber, formatRupees } from "../lib/costCalculations";
import { ABES_CLOUD_RATES } from "../lib/costRates";
import { WORKLOAD_STORAGE_KEY } from "../lib/recommendations";

function WorkloadInputs({ result }) {
  const metrics = [
    {
      label: "Peak traffic",
      value: `${formatNumber(result.peakRequestsPerSecond)} req/s`,
    },
    {
      label: "Expected users",
      value: formatNumber(result.expectedUsers),
    },
    {
      label: "Storage",
      value: `${formatNumber(result.storageGb)} GB`,
    },
    {
      label: "Monthly transfer out",
      value: `${formatNumber(result.monthlyTransferGb)} GB`,
    },
    {
      label: "Billing period",
      value: `${formatNumber(result.monthDays)} days · ${formatNumber(
        result.billingHours,
      )} hours`,
    },
  ];

  return (
    <section className="cost-input-panel" aria-labelledby="cost-inputs-title">
      <div className="cost-section-heading">
        <div>
          <p className="cost-section-kicker">Reviewed workload</p>
          <h2 id="cost-inputs-title">Inputs used in this estimate</h2>
        </div>
        <span>
          Target utilisation: {formatNumber(result.targetUtilisation * 100)}%
        </span>
      </div>
      <dl className="cost-input-grid">
        {metrics.map((metric) => (
          <div className="cost-input-item" key={metric.label}>
            <dt>{metric.label}</dt>
            <dd>{metric.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function CostComparison({ result }) {
  return (
    <section className="cost-section" aria-labelledby="cost-comparison-title">
      <div className="cost-section-heading">
        <div>
          <p className="cost-section-kicker">Monthly estimate</p>
          <h2 id="cost-comparison-title">Pricing model comparison</h2>
        </div>
        <span>All five options include shared storage and transfer costs</span>
      </div>
      <div className="table-wrap">
        <table className="data-table cost-comparison-table">
          <thead>
            <tr>
              <th scope="col">Pricing option</th>
              <th scope="col">Instances / servers / capacity</th>
              <th scope="col">Compute / server / subscription</th>
              <th scope="col">Storage</th>
              <th scope="col">Transfer out</th>
              <th scope="col">Total monthly cost</th>
            </tr>
          </thead>
          <tbody>
            {result.options.map((option) => {
              const isLowest = result.lowestCostIds.includes(option.id);

              return (
                <tr
                  className={isLowest ? "cost-option-lowest" : undefined}
                  key={option.id}
                >
                  <th scope="row">
                    {option.name}
                    {isLowest && (
                      <span className="lowest-cost-label">Lowest total</span>
                    )}
                  </th>
                  <td>{option.capacityLabel}</td>
                  <td>
                    <span>{formatRupees(option.baseCost)}</span>
                    <span className="cost-cell-note">
                      {option.baseCostLabel}
                    </span>
                  </td>
                  <td>{formatRupees(option.storageCost)}</td>
                  <td>{formatRupees(option.transferCost)}</td>
                  <td className="cost-total-cell">
                    {formatRupees(option.totalCost)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="table-note">
        On-demand IaaS selects the lowest monthly compute cost; equal-cost tiers
        use fewer instances. Any tied lowest total-cost options are highlighted.
      </p>
    </section>
  );
}

function CostBreakdown({ option }) {
  return (
    <section className="cost-breakdown" aria-labelledby={`${option.id}-title`}>
      <div className="cost-breakdown-heading">
        <div>
          <p className="cost-section-kicker">Cost details</p>
          <h3 id={`${option.id}-title`}>{option.name}</h3>
        </div>
        <strong>{formatRupees(option.totalCost)}</strong>
      </div>

      {option.tierCosts && (
        <div className="table-wrap cost-tier-wrap">
          <table className="data-table cost-tier-table">
            <caption>On-demand IaaS tier compute comparison</caption>
            <thead>
              <tr>
                <th scope="col">Tier</th>
                <th scope="col">Instances</th>
                <th scope="col">Rated capacity</th>
                <th scope="col">Monthly compute</th>
                <th scope="col">Selection</th>
              </tr>
            </thead>
            <tbody>
              {option.tierCosts.map((tier) => (
                <tr
                  className={tier.selected ? "cost-tier-selected" : undefined}
                  key={tier.name}
                >
                  <th scope="row">{tier.name}</th>
                  <td>{formatNumber(tier.instances)}</td>
                  <td>{formatNumber(tier.capacityRps)} req/s</td>
                  <td>{formatRupees(tier.monthlyComputeCost)}</td>
                  <td>{tier.selected ? "Selected" : "Considered"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ul className="cost-breakdown-list">
        <li>
          <span>{option.baseCostLabel}</span>
          <span>{option.baseCostFormula}</span>
          <strong>{formatRupees(option.baseCost)}</strong>
        </li>
        <li>
          <span>Storage</span>
          <span>{option.storageFormula}</span>
          <strong>{formatRupees(option.storageCost)}</strong>
        </li>
        <li>
          <span>Data transfer out</span>
          <span>{option.transferFormula}</span>
          <strong>{formatRupees(option.transferCost)}</strong>
        </li>
      </ul>
      <p className="cost-breakdown-total">
        <span>Total monthly cost</span>
        <strong>{formatRupees(option.totalCost)}</strong>
      </p>
    </section>
  );
}

function CostResults({ result }) {
  return (
    <div className="cost-results">
      <WorkloadInputs result={result} />
      <CostComparison result={result} />
      <section className="cost-details" aria-labelledby="cost-details-title">
        <div className="cost-section-heading">
          <div>
            <p className="cost-section-kicker">Calculation details</p>
            <h2 id="cost-details-title">Cost breakdown by option</h2>
          </div>
          <span>Amounts are estimates in Indian Rupees</span>
        </div>
        <div className="cost-breakdown-grid">
          {result.options.map((option) => (
            <CostBreakdown key={option.id} option={option} />
          ))}
        </div>
      </section>
    </div>
  );
}

export default function CostAnalysisView() {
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

  const result = status === "ready" ? calculateMonthlyCosts(workload) : null;

  return (
    <>
      <div className="page-heading">
        <div>
          <p className="page-kicker">CloudWise / Estimate output</p>
          <h1>Cost Analysis</h1>
          <p className="page-description">
            Compare monthly costs for five infrastructure options using the
            workload you reviewed.
          </p>
        </div>
      </div>

      <p className="demo-notice">
        Simulated estimates based on the fictional{" "}
        {ABES_CLOUD_RATES.rateCardName} rate card. These values are not live
        provider prices or a commercial quote.
      </p>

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
              ? "Submit a valid workload configuration before comparing monthly costs."
              : "Browser session data is unavailable or invalid. Review the workload again to create a fresh estimate input."}
          </p>
          <Link
            className="form-button form-button-primary"
            href="/workload-configuration"
          >
            Go to Workload Configuration
          </Link>
        </section>
      )}

      {status === "ready" && result?.errors.length > 0 && (
        <section className="recommendation-message" role="alert">
          <h2>Workload inputs need attention</h2>
          <p>Cost estimates are withheld until these values are corrected:</p>
          <ul>
            {result.errors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
          <Link
            className="form-button form-button-primary"
            href="/workload-configuration"
          >
            Edit Workload
          </Link>
        </section>
      )}

      {status === "ready" && result?.errors.length === 0 && (
        <CostResults result={result} />
      )}
    </>
  );
}
