import assert from "node:assert/strict";
import test from "node:test";
import { calculateBreakEven, getBreakEvenAnalysis } from "../src/app/lib/breakEvenAnalysis.js";
import { calculateMonthlyCosts } from "../src/app/lib/costCalculations.js";
import { simulateElasticity } from "../src/app/lib/elasticitySimulation.js";
import { calculateHybridInfrastructure, validateHybridAllocation } from "../src/app/lib/hybridInfrastructure.js";
import { getRecommendations } from "../src/app/lib/recommendations.js";
import { createScenarioReportPdf } from "../src/app/lib/scenarioPdfReport.js";

const workload = {
  expectedUsers: 250,
  hourlyTraffic: Array(24).fill(100),
  storageGb: 25,
  monthlyTransferGb: 60,
  osControl: "No",
  campusData: "No",
  softwareType: "custom-application",
  deploymentScope: "general-public",
  trafficTemplate: "custom",
};

function getCosts() {
  const costs = calculateMonthlyCosts(workload);
  assert.deepEqual(costs.errors, []);
  return costs;
}

function createSavedScenario() {
  const costs = getCosts();
  const recommendations = getRecommendations(workload);
  const simulation = simulateElasticity(workload);

  return {
    id: "scenario-test-1",
    name: "PDF Scenario Test",
    workloadData: workload,
    recommendationData: {
      service: recommendations.service,
      deployment: recommendations.deployment,
    },
    costData: costs,
    simulationData: simulation,
  };
}

test("break-even calculates positive savings and cumulative costs", () => {
  const result = calculateBreakEven({
    initialInvestment: 1200,
    monthlyCloudCost: 200,
    monthlyOnPremiseOperatingCost: 100,
    projectionMonths: 12,
  });

  assert.deepEqual(result.errors, []);
  assert.equal(result.monthlySavings, 100);
  assert.equal(result.breakEvenMonths, 12);
  assert.equal(result.breakEvenPossible, true);
  assert.deepEqual(result.cumulativeCosts[12], {
    month: 12,
    cloud: 2400,
    onPremise: 2400,
  });
});

test("break-even handles zero and negative monthly savings without a period", () => {
  const zeroSavings = calculateBreakEven({
    initialInvestment: 800,
    monthlyCloudCost: 100,
    monthlyOnPremiseOperatingCost: 100,
  });
  const negativeSavings = calculateBreakEven({
    initialInvestment: 800,
    monthlyCloudCost: 90,
    monthlyOnPremiseOperatingCost: 100,
  });

  assert.equal(zeroSavings.breakEvenPossible, false);
  assert.equal(zeroSavings.breakEvenMonths, null);
  assert.equal(negativeSavings.monthlySavings, -10);
  assert.equal(negativeSavings.breakEvenMonths, null);
});

test("break-even responds to investment and recurring maintenance assumptions", () => {
  const baseline = calculateBreakEven({
    initialInvestment: 1200,
    monthlyCloudCost: 300,
    monthlyOnPremiseOperatingCost: 100,
  });
  const higherInvestment = calculateBreakEven({
    initialInvestment: 2400,
    monthlyCloudCost: 300,
    monthlyOnPremiseOperatingCost: 100,
  });
  const higherMaintenance = calculateBreakEven({
    initialInvestment: 1200,
    monthlyCloudCost: 300,
    monthlyOnPremiseOperatingCost: 200,
  });

  assert.equal(higherInvestment.breakEvenMonths, 12);
  assert.equal(baseline.breakEvenMonths, 6);
  assert.equal(higherMaintenance.breakEvenMonths, 12);
});

test("saved cost results provide a separated on-premise investment analysis", () => {
  const costs = getCosts();
  const result = getBreakEvenAnalysis(costs, "on-demand-iaas", 24);
  const onPremise = costs.options.find((option) => option.id === "on-premise");

  assert.deepEqual(result.errors, []);
  assert.equal(result.initialInvestment, onPremise.instances * 240000);
  assert.equal(result.monthlyOnPremiseOperatingCost, 3350);
  assert.equal(result.projectionMonths, 24);
});

test("saved SaaS costs equal on-premise operating costs without negative zero", () => {
  const zeroWorkload = {
    ...workload,
    expectedUsers: 20,
    hourlyTraffic: Array(24).fill(0),
    storageGb: 0,
    monthlyTransferGb: 0,
  };
  const costs = calculateMonthlyCosts(zeroWorkload);
  const result = getBreakEvenAnalysis(costs, "saas");

  assert.deepEqual(result.errors, []);
  assert.equal(result.monthlySavings, 0);
  assert.equal(result.breakEvenPossible, false);
  assert.equal(result.breakEvenMonths, null);
});

test("hybrid allocations validate both bounds and a 100 percent total", () => {
  assert.equal(validateHybridAllocation(50, 50).isValid, true);
  assert.equal(validateHybridAllocation(0, 100).isValid, true);
  assert.equal(validateHybridAllocation(100, 0).isValid, true);
  assert.equal(validateHybridAllocation(70, 40).isValid, false);
  assert.equal(validateHybridAllocation(-1, 101).isValid, false);
});

test("zero and full reserved hybrid allocations match existing IaaS options", () => {
  const costs = getCosts();
  const onDemand = costs.options.find((option) => option.id === "on-demand-iaas");
  const reserved = costs.options.find((option) => option.id === "reserved-iaas");
  const allOnDemand = calculateHybridInfrastructure(costs, 0, 100);
  const allReserved = calculateHybridInfrastructure(costs, 100, 0);

  assert.deepEqual(allOnDemand.errors, []);
  assert.deepEqual(allReserved.errors, []);
  assert.ok(Math.abs(allOnDemand.totalCost - onDemand.totalCost) < 0.000001);
  assert.ok(Math.abs(allReserved.totalCost - reserved.totalCost) < 0.000001);
});

test("hybrid 50 and 70 percent allocations price reserved hours only at the discount", () => {
  const costs = getCosts();
  const half = calculateHybridInfrastructure(costs, 50, 50);
  const majorityReserved = calculateHybridInfrastructure(costs, 70, 30);
  const tier = costs.options
    .find((option) => option.id === "on-demand-iaas")
    .tierCosts.find((item) => item.selected);

  assert.deepEqual(half.errors, []);
  assert.deepEqual(majorityReserved.errors, []);
  assert.equal(half.reservedPercent, 50);
  assert.equal(majorityReserved.reservedPercent, 70);
  assert.ok(majorityReserved.reservedComputeCost > half.reservedComputeCost);
  assert.ok(majorityReserved.totalCost < half.totalCost);
  assert.ok(
    Math.abs(
      half.totalCost -
        (half.reservedInstanceHours * tier.hourlyRate * 0.6 +
          half.onDemandInstanceHours * tier.hourlyRate +
          half.storageCost +
          half.transferCost),
    ) < 0.000001,
  );
});

test("hybrid planner rejects invalid allocations and missing rates", () => {
  assert.match(
    calculateHybridInfrastructure(getCosts(), 60, 50).errors[0],
    /total 100%/,
  );
  assert.ok(calculateHybridInfrastructure(null, 50, 50).errors.length > 0);
});

test("scenario PDF includes saved workload, recommendations, costs, and elasticity", () => {
  const pdf = createScenarioReportPdf(
    createSavedScenario(),
    new Date("2026-01-02T00:00:00.000Z"),
  );
  const output = Buffer.from(pdf.output("arraybuffer")).toString("latin1");

  assert.ok(output.startsWith("%PDF-"));
  assert.ok(output.includes("%%EOF"));
  assert.ok(output.includes("PDF Scenario Test"));
  assert.ok(output.includes("Expected users"));
  assert.ok(output.includes("Storage requirement"));
  assert.ok(output.includes("Monthly data transfer"));
  assert.ok(output.includes("Service model"));
  assert.ok(output.includes("Deployment model"));
  assert.ok(output.includes("PaaS"));
  assert.ok(output.includes("SaaS"));
  assert.ok(output.includes("On-demand IaaS"));
  assert.ok(output.includes("Reserved IaaS"));
  assert.ok(output.includes("On-premise"));
  assert.ok(output.includes("Monthly savings"));
  assert.ok(output.includes("SLA breach hours"));
  assert.ok(output.includes("Hybrid saves"));
  assert.ok(output.includes("Hybrid costs"));
  assert.ok(output.includes("Fictional ABES Cloud"));
});

test("scenario PDF generation tolerates missing saved data", () => {
  const pdf = createScenarioReportPdf({ name: "Incomplete Scenario" });
  const output = Buffer.from(pdf.output("arraybuffer")).toString("latin1");

  assert.ok(output.startsWith("%PDF-"));
  assert.ok(output.includes("Incomplete Scenario"));
  assert.ok(output.includes("Unavailable"));
  assert.ok(output.includes("Missing data"));
});
