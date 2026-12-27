"use client";

import Link from "next/link";
import { useState } from "react";
import { calculateMonthlyCosts, formatNumber, formatRupees } from "../lib/costCalculations";
import { getBreakEvenAnalysis } from "../lib/breakEvenAnalysis";
import { useReviewedWorkload } from "../hooks/useReviewedWorkload";

const CLOUD_OPTIONS = [
  { id: "on-demand-iaas", name: "On-demand IaaS" },
  { id: "reserved-iaas", name: "Reserved IaaS" },
  { id: "paas", name: "PaaS" },
  { id: "saas", name: "SaaS" },
];

const PROJECTION_OPTIONS = [12, 24, 36, 60, 120];

function getProjectionMonths(analysis) {
  const candidates = [0, 1, 3, 6, 12, 24, 36, 60, 84, 120, analysis.projectionMonths];
  return [...new Set(candidates)]
    .filter((month) => month <= analysis.projectionMonths)
    .sort((left, right) => left - right);
}

function CumulativeCostChart({ analysis }) {
  const width = 760;
  const height = 300;
  const left = 64;
  const right = 18;
  const top = 18;
  const bottom = 42;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const maxCost = Math.max(
    1,
    ...analysis.cumulativeCosts.map((point) =>
      Math.max(point.cloud, point.onPremise),
    ),
  );
  const pointFor = (point, key) => ({
    x: left + (point.month / analysis.projectionMonths) * plotWidth,
    y: top + plotHeight - (point[key] / maxCost) * plotHeight,
  });
  const cloudPoints = analysis.cumulativeCosts
    .map((point) => pointFor(point, "cloud"))
    .map((point) => `${point.x},${point.y}`)
    .join(" ");
  const onPremisePoints = analysis.cumulativeCosts
    .map((point) => pointFor(point, "onPremise"))
    .map((point) => `${point.x},${point.y}`)
    .join(" ");
  const breakEvenX =
    left + (analysis.breakEvenMonths / analysis.projectionMonths) * plotWidth;
  const gridLines = [0, 0.25, 0.5, 0.75, 1];

  return (
    <figure className="break-even-chart-figure">
      <div className="break-even-chart-wrap">
        <svg
          className="break-even-chart"
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-labelledby="break-even-chart-title break-even-chart-description"
        >
          <title id="break-even-chart-title">Cumulative cost comparison</title>
          <desc id="break-even-chart-description">
            Cloud cumulative expenditure compared with on-premise investment
            plus operating costs over {analysis.projectionMonths} months.
          </desc>
          {gridLines.map((fraction) => {
            const y = top + plotHeight * (1 - fraction);
            return (
              <g key={fraction}>
                <line
                  className="break-even-gridline"
                  x1={left}
                  x2={width - right}
                  y1={y}
                  y2={y}
                />
                <text
                  className="break-even-axis-label"
                  x={left - 8}
                  y={y + 4}
                  textAnchor="end"
                >
                  {formatRupees(maxCost * fraction)}
                </text>
              </g>
            );
          })}
          <line
            className="break-even-axis"
            x1={left}
            x2={width - right}
            y1={height - bottom}
            y2={height - bottom}
          />
          <polyline className="break-even-cloud-line" points={cloudPoints} />
          <polyline
            className="break-even-on-premise-line"
            points={onPremisePoints}
          />
          {analysis.breakEvenPossible &&
            analysis.breakEvenMonths <= analysis.projectionMonths && (
              <g>
                <line
                  className="break-even-marker"
                  x1={breakEvenX}
                  x2={breakEvenX}
                  y1={top}
                  y2={height - bottom}
                />
                <text
                  className="break-even-marker-label"
                  x={breakEvenX}
                  y={top + 10}
                  textAnchor="middle"
                >
                  Break-even
                </text>
              </g>
            )}
          <text
            className="break-even-axis-label"
            x={left}
            y={height - 13}
            textAnchor="middle"
          >
            0
          </text>
          <text
            className="break-even-axis-label"
            x={width - right}
            y={height - 13}
            textAnchor="end"
          >
            {analysis.projectionMonths} months
          </text>
        </svg>
      </div>
      <figcaption className="break-even-chart-legend">
        <span><i className="break-even-legend-cloud" /> Selected cloud option</span>
        <span><i className="break-even-legend-premise" /> On-premise investment + operating cost</span>
      </figcaption>
    </figure>
  );
}

function WorkloadUnavailable({ status, errors }) {
  if (status === "loading") {
    return <p className="analysis-message">Loading the reviewed workload...</p>;
  }

  if (status === "missing") {
    return (
      <div className="analysis-message">
        <p>Review a workload before running a break-even analysis.</p>
        <Link className="form-button form-button-secondary" href="/workload-configuration">
          Configure Workload
        </Link>
      </div>
    );
  }

  return (
    <div className="analysis-message analysis-message-error" role="alert">
      {errors.map((error) => <p key={error}>{error}</p>)}
      <Link className="form-button form-button-secondary" href="/workload-configuration">
        Review Workload
      </Link>
    </div>
  );
}

export default function BreakEvenAnalysisView() {
  const { status, workload, errors: workloadErrors } = useReviewedWorkload();
  const [cloudOptionId, setCloudOptionId] = useState("on-demand-iaas");
  const [projectionMonths, setProjectionMonths] = useState(36);

  if (status !== "ready") {
    return <WorkloadUnavailable status={status} errors={workloadErrors} />;
  }

  const costs = calculateMonthlyCosts(workload);

  if (costs.errors?.length) {
    return <WorkloadUnavailable status="invalid" errors={costs.errors} />;
  }

  const analysis = getBreakEvenAnalysis(
    costs,
    cloudOptionId,
    projectionMonths,
  );

  if (analysis.errors?.length) {
    return (
      <div className="analysis-message analysis-message-error" role="alert">
        {analysis.errors.map((error) => <p key={error}>{error}</p>)}
      </div>
    );
  }

  return (
    <div className="analysis-results">
      <p className="demo-notice">
        Break-even compares an existing ABES Cloud estimate with on-premise
        investment and monthly running costs. Prices are fictional; lower cost
        alone does not determine architectural suitability.
      </p>

      <section className="analysis-control-panel" aria-label="Break-even assumptions">
        <div className="analysis-control">
          <label htmlFor="break-even-cloud-option">Cloud cost to compare</label>
          <select
            className="form-control"
            id="break-even-cloud-option"
            value={cloudOptionId}
            onChange={(event) => setCloudOptionId(event.target.value)}
          >
            {CLOUD_OPTIONS.map((option) => (
              <option key={option.id} value={option.id}>{option.name}</option>
            ))}
          </select>
        </div>
        <div className="analysis-control">
          <label htmlFor="break-even-horizon">Cumulative cost display horizon</label>
          <select
            className="form-control"
            id="break-even-horizon"
            value={projectionMonths}
            onChange={(event) => setProjectionMonths(Number(event.target.value))}
          >
            {PROJECTION_OPTIONS.map((months) => (
              <option key={months} value={months}>{months} months</option>
            ))}
          </select>
        </div>
      </section>

      <section className="analysis-panel" aria-labelledby="break-even-summary-heading">
        <div className="analysis-panel-header">
          <div>
            <p className="analysis-kicker">Break-even result</p>
            <h2 id="break-even-summary-heading">{analysis.cloudOptionName} vs on-premise</h2>
          </div>
          <span>{formatNumber(analysis.serverCount)} server{analysis.serverCount === 1 ? "" : "s"}</span>
        </div>
        <dl className="analysis-metrics">
          <div>
            <dt>Initial on-premise investment</dt>
            <dd>{formatRupees(analysis.initialInvestment)}</dd>
          </div>
          <div>
            <dt>Monthly cloud expenditure</dt>
            <dd>{formatRupees(analysis.monthlyCloudCost)}</dd>
          </div>
          <div>
            <dt>On-premise monthly operating cost</dt>
            <dd>{formatRupees(analysis.monthlyOnPremiseOperatingCost)}</dd>
          </div>
          <div>
            <dt>Monthly savings vs on-premise</dt>
            <dd>{formatRupees(analysis.monthlySavings)}</dd>
          </div>
          <div className="analysis-metric-highlight">
            <dt>Break-even period</dt>
            <dd>
              {analysis.breakEvenPossible
                ? `${formatNumber(analysis.breakEvenMonths)} months`
                : "Not possible"}
            </dd>
          </div>
        </dl>
        <p className="analysis-explanation">
          On-premise monthly operating cost includes server upkeep plus the
          existing storage and transfer estimate. Initial hardware investment
          is shown separately. The break-even period is only calculated when
          cloud expenditure exceeds monthly on-premise operating cost. The
          projection assumes one initial purchase and no hardware replacement
          during the selected horizon.
        </p>
      </section>

      {analysis.breakEvenPossible &&
        analysis.breakEvenMonths > analysis.projectionMonths && (
          <p className="analysis-warning" role="status">
            Break-even is estimated at {formatNumber(analysis.breakEvenMonths)}{" "}
            months, beyond the displayed horizon. Increase the display horizon
            to view the crossing point if it is within the available 120-month
            range.
          </p>
        )}

      {!analysis.breakEvenPossible && (
        <p className="analysis-warning" role="status">
          Monthly savings are zero or negative, so the initial on-premise
          investment is not recovered under these assumptions.
        </p>
      )}

      <section className="analysis-panel" aria-labelledby="break-even-chart-heading">
        <div className="analysis-panel-header">
          <div>
            <p className="analysis-kicker">Cumulative expenditure</p>
            <h2 id="break-even-chart-heading">Cost over time</h2>
          </div>
          <span>Display horizon: {analysis.projectionMonths} months</span>
        </div>
        <CumulativeCostChart analysis={analysis} />
        <div className="table-wrap">
          <table className="data-table analysis-table">
            <thead>
              <tr>
                <th scope="col">Month</th>
                <th scope="col">Cloud cumulative cost</th>
                <th scope="col">On-premise cumulative cost</th>
              </tr>
            </thead>
            <tbody>
              {getProjectionMonths(analysis).map((month) => {
                const point = analysis.cumulativeCosts[month];
                return (
                  <tr key={month}>
                    <th scope="row">{month}</th>
                    <td>{formatRupees(point.cloud)}</td>
                    <td>{formatRupees(point.onPremise)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
