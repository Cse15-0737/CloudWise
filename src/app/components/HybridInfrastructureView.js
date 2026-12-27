"use client";

import Link from "next/link";
import { useState } from "react";
import { calculateMonthlyCosts, formatNumber, formatRupees } from "../lib/costCalculations";
import { calculateHybridInfrastructure } from "../lib/hybridInfrastructure";
import { useReviewedWorkload } from "../hooks/useReviewedWorkload";

function WorkloadUnavailable({ status, errors }) {
  if (status === "loading") {
    return <p className="analysis-message">Loading the reviewed workload...</p>;
  }

  if (status === "missing") {
    return (
      <div className="analysis-message">
        <p>Review a workload before planning a hybrid IaaS allocation.</p>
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

function SavingsLabel({ difference }) {
  if (difference.equalCost) {
    return <span>Same cost as this alternative</span>;
  }

  if (difference.hybridIsCheaper) {
    return (
      <span>
        Hybrid saves {formatRupees(difference.amount)}
        {difference.percentage === null
          ? ""
          : ` (${formatNumber(difference.percentage)}%)`}
      </span>
    );
  }

  return (
    <span>
      Hybrid costs {formatRupees(Math.abs(difference.amount))} more
      {difference.percentage === null
        ? ""
        : ` (${formatNumber(Math.abs(difference.percentage))}%)`}
    </span>
  );
}

export default function HybridInfrastructureView() {
  const { status, workload, errors: workloadErrors } = useReviewedWorkload();
  const [reservedPercent, setReservedPercent] = useState(50);

  if (status !== "ready") {
    return <WorkloadUnavailable status={status} errors={workloadErrors} />;
  }

  const costs = calculateMonthlyCosts(workload);

  if (costs.errors?.length) {
    return <WorkloadUnavailable status="invalid" errors={costs.errors} />;
  }

  const onDemandPercent = 100 - reservedPercent;
  const allocationTotal = reservedPercent + onDemandPercent;
  const hybrid = calculateHybridInfrastructure(
    costs,
    reservedPercent,
    onDemandPercent,
  );

  if (hybrid.errors?.length) {
    return (
      <div className="analysis-message analysis-message-error" role="alert">
        {hybrid.errors.map((error) => <p key={error}>{error}</p>)}
      </div>
    );
  }

  return (
    <div className="analysis-results">
      <p className="demo-notice">
        This planner splits the selected IaaS tier&apos;s existing monthly
        instance-hours. Only the reserved share receives the ABES reserved
        discount. Compare the resulting estimate rather than assuming reserved
        capacity is always cheaper.
      </p>

      <section className="analysis-control-panel hybrid-control-panel">
        <div className="analysis-control">
          <label htmlFor="hybrid-reserved-percent">
            Reserved capacity allocation: {reservedPercent}%
          </label>
          <input
            className="form-control"
            id="hybrid-reserved-percent"
            type="range"
            min="0"
            max="100"
            step="1"
            value={reservedPercent}
            onChange={(event) => setReservedPercent(Number(event.target.value))}
          />
          <div className="hybrid-range-labels">
            <span>0% reserved</span>
            <span>100% reserved</span>
          </div>
        </div>
        <dl className="hybrid-allocation-summary">
          <div>
            <dt>Reserved instance-hours</dt>
            <dd>{formatNumber(hybrid.reservedInstanceHours)}</dd>
          </div>
          <div>
            <dt>On-demand instance-hours</dt>
            <dd>{formatNumber(hybrid.onDemandInstanceHours)}</dd>
          </div>
          <div>
            <dt>Allocation check</dt>
            <dd>{allocationTotal}% / 100%</dd>
          </div>
        </dl>
        <p className="analysis-explanation">
          {hybrid.instances} {hybrid.selectedTierName} instance
          {hybrid.instances === 1 ? "" : "s"} × {formatNumber(hybrid.billingHours)}{" "}
          hours = {formatNumber(hybrid.totalInstanceHours)} total instance-hours.
          Storage and transfer are included once in each option.
        </p>
      </section>

      <section className="analysis-panel" aria-labelledby="hybrid-cost-heading">
        <div className="analysis-panel-header">
          <div>
            <p className="analysis-kicker">Monthly IaaS comparison</p>
            <h2 id="hybrid-cost-heading">Mixed reserved + on-demand cost</h2>
          </div>
          <span>{reservedPercent}% reserved / {onDemandPercent}% on-demand</span>
        </div>
        <div className="table-wrap">
          <table className="data-table analysis-table hybrid-cost-table">
            <thead>
              <tr>
                <th scope="col">Option</th>
                <th scope="col">Compute</th>
                <th scope="col">Storage</th>
                <th scope="col">Transfer</th>
                <th scope="col">Total monthly cost</th>
                <th scope="col">Difference vs hybrid</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Fully on-demand</th>
                <td>{formatRupees(costs.options.find((item) => item.id === "on-demand-iaas").baseCost)}</td>
                <td>{formatRupees(costs.options.find((item) => item.id === "on-demand-iaas").storageCost)}</td>
                <td>{formatRupees(costs.options.find((item) => item.id === "on-demand-iaas").transferCost)}</td>
                <td>{formatRupees(hybrid.alternatives.onDemand.totalCost)}</td>
                <td><SavingsLabel difference={hybrid.alternatives.onDemand.difference} /></td>
              </tr>
              <tr>
                <th scope="row">Fully reserved</th>
                <td>{formatRupees(costs.options.find((item) => item.id === "reserved-iaas").baseCost)}</td>
                <td>{formatRupees(costs.options.find((item) => item.id === "reserved-iaas").storageCost)}</td>
                <td>{formatRupees(costs.options.find((item) => item.id === "reserved-iaas").transferCost)}</td>
                <td>{formatRupees(hybrid.alternatives.reserved.totalCost)}</td>
                <td><SavingsLabel difference={hybrid.alternatives.reserved.difference} /></td>
              </tr>
              <tr className="hybrid-result-row">
                <th scope="row">Hybrid ({reservedPercent}% / {onDemandPercent}%)</th>
                <td>{formatRupees(hybrid.computeCost)}</td>
                <td>{formatRupees(hybrid.storageCost)}</td>
                <td>{formatRupees(hybrid.transferCost)}</td>
                <td>{formatRupees(hybrid.totalCost)}</td>
                <td>Selected allocation</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="analysis-explanation">
          Reserved pricing applies a {formatNumber(hybrid.reservedDiscount * 100)}%
          {" "}discount to reserved instance-hours only. The estimates use the
          selected tier and existing rate card; they do not model contractual
          commitment terms or workload changes during the month.
        </p>
      </section>
    </div>
  );
}
