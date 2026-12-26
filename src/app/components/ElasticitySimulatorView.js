"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatNumber, formatRupees } from "../lib/costCalculations";
import { simulateElasticity } from "../lib/elasticitySimulation";
import {
  WORKLOAD_STORAGE_KEY,
  WORKLOAD_UPDATED_EVENT,
} from "../lib/recommendations";

const CHART = {
  width: 760,
  height: 300,
  left: 62,
  right: 18,
  top: 20,
  bottom: 48,
};

function getChartPoints(values, maximum) {
  const plotWidth = CHART.width - CHART.left - CHART.right;
  const plotHeight = CHART.height - CHART.top - CHART.bottom;

  return values.map((value, index) => ({
    x: CHART.left + (index * plotWidth) / (values.length - 1),
    y:
      CHART.top +
      plotHeight -
      (value / maximum) * plotHeight,
    value,
    index,
  }));
}

function getTimeLabel(hour) {
  return `${String(hour).padStart(2, "0")}:00`;
}

function ChartAxes({ maximum, label }) {
  const plotWidth = CHART.width - CHART.left - CHART.right;
  const plotHeight = CHART.height - CHART.top - CHART.bottom;
  const yTicks = [0, maximum / 2, maximum];
  const xTicks = [0, 6, 12, 18, 23];

  return (
    <>
      {yTicks.map((tick) => {
        const y = CHART.top + plotHeight - (tick / maximum) * plotHeight;

        return (
          <g key={tick}>
            <line
              x1={CHART.left}
              x2={CHART.width - CHART.right}
              y1={y}
              y2={y}
              className="sim-chart-gridline"
            />
            <text
              x={CHART.left - 9}
              y={y + 4}
              className="sim-chart-tick"
              textAnchor="end"
            >
              {formatNumber(tick)}
            </text>
          </g>
        );
      })}
      <line
        x1={CHART.left}
        x2={CHART.left}
        y1={CHART.top}
        y2={CHART.top + plotHeight}
        className="sim-chart-axis"
      />
      <line
        x1={CHART.left}
        x2={CHART.width - CHART.right}
        y1={CHART.top + plotHeight}
        y2={CHART.top + plotHeight}
        className="sim-chart-axis"
      />
      {xTicks.map((hour) => {
        const x = CHART.left + (hour * plotWidth) / 23;

        return (
          <text
            key={hour}
            x={x}
            y={CHART.height - 22}
            className="sim-chart-tick"
            textAnchor="middle"
          >
            {getTimeLabel(hour)}
          </text>
        );
      })}
      <text
        x={CHART.width / 2}
        y={CHART.height - 3}
        className="sim-chart-axis-label"
        textAnchor="middle"
      >
        Hour of day
      </text>
      <text
        transform={`translate(16 ${CHART.height / 2}) rotate(-90)`}
        className="sim-chart-axis-label"
        textAnchor="middle"
      >
        {label}
      </text>
    </>
  );
}

function TrafficChart({ result }) {
  const traffic = result.hourlyResults.map((hour) => hour.actualTraffic);
  const maximum = Math.max(...traffic, 1);
  const points = getChartPoints(traffic, maximum);

  return (
    <figure className="sim-chart-figure">
      <figcaption className="sim-chart-caption">
        Actual reviewed requests per second, by hour
      </figcaption>
      <div className="sim-chart-wrap">
        <svg
          className="sim-chart"
          viewBox={`0 0 ${CHART.width} ${CHART.height}`}
          role="img"
          aria-label="Traffic chart showing actual requests per second from midnight to 23:00"
        >
          <ChartAxes maximum={maximum} label="Requests per second" />
          <polyline
            points={points.map((point) => `${point.x},${point.y}`).join(" ")}
            className="sim-chart-line sim-chart-traffic-line"
          />
          {points.map((point) => (
            <circle
              key={point.index}
              cx={point.x}
              cy={point.y}
              r="3.5"
              className="sim-chart-traffic-point"
            >
              <title>
                {getTimeLabel(point.index)} ·{" "}
                {formatNumber(point.value)} requests/second
              </title>
            </circle>
          ))}
        </svg>
      </div>
      <div className="sim-chart-legend">
        <span>
          <i className="sim-legend-swatch sim-legend-traffic" />
          Actual traffic
        </span>
      </div>
    </figure>
  );
}

function InstanceChart({ result }) {
  const required = result.hourlyResults.map((hour) => hour.requiredInstances);
  const active = result.hourlyResults.map((hour) => hour.activeInstances);
  const maximum = Math.max(
    ...required,
    ...active,
    result.peakRequiredInstances,
    1,
  );
  const requiredPoints = getChartPoints(required, maximum);
  const activePoints = getChartPoints(active, maximum);
  const plotHeight = CHART.height - CHART.top - CHART.bottom;
  const fixedY =
    CHART.top +
    plotHeight -
    (result.peakRequiredInstances / maximum) * plotHeight;

  return (
    <figure className="sim-chart-figure">
      <figcaption className="sim-chart-caption">
        Required capacity compared with simulated active instances
      </figcaption>
      <div className="sim-chart-wrap">
        <svg
          className="sim-chart"
          viewBox={`0 0 ${CHART.width} ${CHART.height}`}
          role="img"
          aria-label="Instance chart showing required and active PaaS instances with a fixed peak reference"
        >
          <ChartAxes maximum={maximum} label="Instance count" />
          <line
            x1={CHART.left}
            x2={CHART.width - CHART.right}
            y1={fixedY}
            y2={fixedY}
            className="sim-chart-fixed-line"
          >
            <title>
              Fixed provisioning: {result.peakRequiredInstances} instances
            </title>
          </line>
          <polyline
            points={requiredPoints
              .map((point) => `${point.x},${point.y}`)
              .join(" ")}
            className="sim-chart-line sim-chart-required-line"
          />
          <polyline
            points={activePoints
              .map((point) => `${point.x},${point.y}`)
              .join(" ")}
            className="sim-chart-line sim-chart-active-line"
          />
          {requiredPoints.map((point) => (
            <circle
              key={`required-${point.index}`}
              cx={point.x}
              cy={point.y}
              r="3"
              className="sim-chart-required-point"
            >
              <title>
                {getTimeLabel(point.index)} ·{" "}
                {formatNumber(point.value)} required instances
              </title>
            </circle>
          ))}
          {activePoints.map((point) => (
            <circle
              key={`active-${point.index}`}
              cx={point.x}
              cy={point.y}
              r="3"
              className="sim-chart-active-point"
            >
              <title>
                {getTimeLabel(point.index)} · {formatNumber(point.value)} active
                instances
              </title>
            </circle>
          ))}
        </svg>
      </div>
      <div className="sim-chart-legend">
        <span>
          <i className="sim-legend-swatch sim-legend-required" />
          Required instances
        </span>
        <span>
          <i className="sim-legend-swatch sim-legend-active" />
          Active instances
        </span>
        <span>
          <i className="sim-legend-swatch sim-legend-fixed" />
          Fixed peak provisioning
        </span>
      </div>
    </figure>
  );
}

function SummaryMetrics({ result }) {
  const metrics = [
    {
      label: "Peak traffic",
      value: `${formatNumber(result.peakTraffic)} req/s`,
      note: "Actual 24-hour workload",
    },
    {
      label: "Maximum required instances",
      value: formatNumber(result.peakRequiredInstances),
      note: "Peak fixed provision",
    },
    {
      label: "SLA breach hours",
      value: formatNumber(result.breachHours),
      note: `Of ${result.simulationHours} hours`,
    },
    {
      label: "Over-provisioning waste",
      value: `${formatNumber(result.wastePercentage)}%`,
      note: `${formatNumber(result.requiredInstanceHours)} required / ${formatNumber(result.fixedInstanceHours)} fixed instance-hours`,
    },
    {
      label: "Fixed monthly cost",
      value: formatRupees(result.fixedMonthlyCost),
      note: "Estimate · peak instances × 720 hours",
    },
    {
      label: "Scaled monthly cost",
      value: formatRupees(result.scaledMonthlyCost),
      note: "Estimate · daily active hours × 30 days",
    },
    {
      label: "Monthly money saved",
      value: formatRupees(result.monthlySavings),
      note: `${formatNumber(result.monthlySavingsPercentage)}% vs fixed estimate`,
    },
  ];

  return (
    <section className="simulator-metrics" aria-label="Simulation summary">
      {metrics.map((metric) => (
        <article className="simulator-metric" key={metric.label}>
          <span className="metric-label">{metric.label}</span>
          <strong className="metric-value">{metric.value}</strong>
          <span className="metric-note">{metric.note}</span>
        </article>
      ))}
    </section>
  );
}

function SimulationTable({ result }) {
  return (
    <section className="simulator-panel" aria-labelledby="hourly-table-title">
      <div className="simulator-panel-header">
        <div>
          <p className="simulator-section-kicker">Actual simulation</p>
          <h2 id="hourly-table-title">Hourly capacity and demand</h2>
        </div>
        <span>Capacity assumes 70% target utilisation</span>
      </div>
      <div className="table-wrap">
        <table className="data-table simulator-hourly-table">
          <thead>
            <tr>
              <th scope="col">Hour</th>
              <th scope="col">Traffic (req/s)</th>
              <th scope="col">Required</th>
              <th scope="col">Active at start</th>
              <th scope="col">Available capacity (req/s)</th>
              <th scope="col">SLA breach</th>
              <th scope="col">Shortfall (req/s)</th>
            </tr>
          </thead>
          <tbody>
            {result.hourlyResults.map((hour) => (
              <tr
                className={hour.isBreach ? "simulator-breach-row" : undefined}
                key={hour.hour}
              >
                <th scope="row">{hour.label}</th>
                <td>{formatNumber(hour.actualTraffic)}</td>
                <td>{formatNumber(hour.requiredInstances)}</td>
                <td>{formatNumber(hour.activeInstances)}</td>
                <td>{formatNumber(hour.availableCapacity)}</td>
                <td>{hour.isBreach ? "Yes" : "No"}</td>
                <td>{formatNumber(hour.capacityShortfall)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="table-note">
        Active instances are recorded at the beginning of each hour, before any
        scaling action requested during that hour takes effect.
      </p>
    </section>
  );
}

function ScalingEventLog({ events }) {
  return (
    <section className="simulator-panel" aria-labelledby="scaling-events-title">
      <div className="simulator-panel-header">
        <div>
          <p className="simulator-section-kicker">Scheduled actions</p>
          <h2 id="scaling-events-title">Scaling event log</h2>
        </div>
        <span>{formatNumber(events.length)} events</span>
      </div>
      {events.length === 0 ? (
        <p className="simulator-empty-note">
          No scaling actions were needed for this traffic pattern.
        </p>
      ) : (
        <div className="table-wrap">
          <table className="data-table simulator-event-table">
            <thead>
              <tr>
                <th scope="col">Requested at</th>
                <th scope="col">Action</th>
                <th scope="col">Instances changed</th>
                <th scope="col">Effective at</th>
                <th scope="col">Active after action</th>
                <th scope="col">Reason</th>
              </tr>
            </thead>
            <tbody>
              {events.map((event, index) => (
                <tr key={`${event.requestedAt}-${event.action}-${index}`}>
                  <th scope="row">{event.requestedAt}</th>
                  <td>{event.action}</td>
                  <td>{formatNumber(event.instancesChanged)}</td>
                  <td>{event.effectiveAt}</td>
                  <td>{formatNumber(event.activeAfterAction)}</td>
                  <td>{event.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function SlaBreachDetails({ breaches }) {
  return (
    <section className="simulator-panel" aria-labelledby="breach-details-title">
      <div className="simulator-panel-header">
        <div>
          <p className="simulator-section-kicker">Capacity shortfall</p>
          <h2 id="breach-details-title">Individual SLA breach hours</h2>
        </div>
        <span>{formatNumber(breaches.length)} breach hours</span>
      </div>
      {breaches.length === 0 ? (
        <p className="simulator-empty-note">
          No SLA breach hours occurred in this simulation.
        </p>
      ) : (
        <div className="table-wrap">
          <table className="data-table simulator-breach-table">
            <thead>
              <tr>
                <th scope="col">Hour</th>
                <th scope="col">Actual traffic (req/s)</th>
                <th scope="col">Available instances</th>
                <th scope="col">Required instances</th>
                <th scope="col">Available capacity at 70% (req/s)</th>
                <th scope="col">Capacity shortfall (req/s)</th>
              </tr>
            </thead>
            <tbody>
              {breaches.map((breach) => (
                <tr className="simulator-breach-row" key={breach.hour}>
                  <th scope="row">{breach.label}</th>
                  <td>{formatNumber(breach.actualTraffic)}</td>
                  <td>{formatNumber(breach.availableInstances)}</td>
                  <td>{formatNumber(breach.requiredInstances)}</td>
                  <td>{formatNumber(breach.availableCapacity)}</td>
                  <td>{formatNumber(breach.capacityShortfall)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function MonthlyCostComparison({ result }) {
  return (
    <section className="simulator-panel" aria-labelledby="monthly-cost-title">
      <div className="simulator-panel-header">
        <div>
          <p className="simulator-section-kicker">ABES Cloud rate card</p>
          <h2 id="monthly-cost-title">Fixed vs scaled monthly cost</h2>
        </div>
        <span>
          {formatRupees(result.hourlyRatePerInstance)} per instance-hour
        </span>
      </div>
      <div className="table-wrap">
        <table className="data-table simulator-cost-table">
          <thead>
            <tr>
              <th scope="col">Provisioning method</th>
              <th scope="col">Instance-hours per day</th>
              <th scope="col">Monthly formula</th>
              <th scope="col">Estimated monthly cost</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">Fixed peak</th>
              <td>{formatNumber(result.fixedInstanceHours)}</td>
              <td>
                {formatNumber(result.peakRequiredInstances)} ×{" "}
                {formatRupees(result.hourlyRatePerInstance)}/hour ×{" "}
                {formatNumber(result.monthlyBillingHours)} hours
              </td>
              <td>{formatRupees(result.fixedMonthlyCost)}</td>
            </tr>
            <tr>
              <th scope="row">Simulated scaled</th>
              <td>{formatNumber(result.activeInstanceHours)}</td>
              <td>
                {formatNumber(result.activeInstanceHours)} daily instance-hours
                × {formatNumber(result.monthDays)} days ×{" "}
                {formatRupees(result.hourlyRatePerInstance)}/hour
              </td>
              <td>{formatRupees(result.scaledMonthlyCost)}</td>
            </tr>
            <tr className="simulator-savings-row">
              <th scope="row">Estimated monthly savings</th>
              <td colSpan="2">
                Fixed monthly cost − simulated scaled monthly cost
              </td>
              <td>{formatRupees(result.monthlySavings)}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="table-note">
        The entered 24-hour traffic pattern is assumed to repeat on each of{" "}
        {formatNumber(result.monthDays)} days. Fixed billing uses{" "}
        {formatNumber(result.monthlyBillingHours)} hours per month. Cost figures
        are estimates using the fictional ABES Cloud PaaS rate.
      </p>
    </section>
  );
}

function SimulationResults({ result }) {
  return (
    <div className="simulator-results">
      <p className="demo-notice simulator-result-note">
        Hourly capacity and breach results are deterministic simulations of the
        reviewed traffic. Monthly costs and savings are estimates using the
        fictional ABES Cloud rate card; they are not live provider prices.
      </p>
      <SummaryMetrics result={result} />

      <div className="simulator-chart-grid">
        <section
          className="simulator-panel simulator-chart-panel"
          aria-labelledby="traffic-chart-title"
        >
          <div className="simulator-panel-header">
            <div>
              <p className="simulator-section-kicker">Workload input</p>
              <h2 id="traffic-chart-title">24-hour traffic</h2>
            </div>
            <span>Requests / second</span>
          </div>
          <TrafficChart result={result} />
        </section>

        <section
          className="simulator-panel simulator-chart-panel"
          aria-labelledby="instance-chart-title"
        >
          <div className="simulator-panel-header">
            <div>
              <p className="simulator-section-kicker">Capacity response</p>
              <h2 id="instance-chart-title">Instance levels</h2>
            </div>
            <span>{formatNumber(result.peakRequiredInstances)} fixed peak</span>
          </div>
          <InstanceChart result={result} />
        </section>
      </div>

      <MonthlyCostComparison result={result} />
      <SimulationTable result={result} />
      <ScalingEventLog events={result.scalingEvents} />
      <SlaBreachDetails breaches={result.breaches} />
    </div>
  );
}

export default function ElasticitySimulatorView() {
  const [workload, setWorkload] = useState(null);
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    function loadWorkload() {
      try {
        const savedWorkload = window.sessionStorage.getItem(
          WORKLOAD_STORAGE_KEY,
        );
        if (!savedWorkload) {
          setWorkload(null);
          setStatus("missing");
          return;
        }

        setWorkload(JSON.parse(savedWorkload));
        setStatus("ready");
      } catch {
        setWorkload(null);
        setStatus("invalid");
      }
    }

    const timer = window.setTimeout(loadWorkload, 0);
    window.addEventListener(WORKLOAD_UPDATED_EVENT, loadWorkload);
    window.addEventListener("storage", loadWorkload);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(WORKLOAD_UPDATED_EVENT, loadWorkload);
      window.removeEventListener("storage", loadWorkload);
    };
  }, []);

  const result = status === "ready" ? simulateElasticity(workload) : null;

  return (
    <>
      <div className="page-heading">
        <div>
          <p className="page-kicker">CloudWise / Capacity simulation</p>
          <h1>Elasticity Simulator</h1>
          <p className="page-description">
            Replay the reviewed 24-hour traffic pattern against PaaS capacity,
            one-hour scale-up delay, and gradual one-instance scale-down.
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
              ? "Configure a workload first"
              : "The reviewed workload could not be read"}
          </h2>
          <p>
            {status === "missing"
              ? "Enter the 24 hourly traffic values and review the workload before running the elasticity simulation."
              : "Browser session data is unavailable or invalid. Review the workload again to create a fresh simulation input."}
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
          <p>The simulation is withheld until these values are corrected:</p>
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
        <SimulationResults result={result} />
      )}
    </>
  );
}
