import assert from "node:assert/strict";
import test from "node:test";
import { compareScenarios } from "../src/app/lib/scenarioComparison.js";

function scenario(name, overrides = {}) {
  const optionIds = [
    "on-demand-iaas",
    "reserved-iaas",
    "paas",
    "saas",
    "on-premise",
  ];

  return {
    name,
    workloadData: {
      expectedUsers: "100",
      hourlyTraffic: Array(24).fill("10"),
      storageGb: "20",
      monthlyTransferGb: "30",
      osControl: "No",
      campusData: "No",
    },
    recommendationData: {
      service: { model: "PaaS", reason: "Custom application." },
      deployment: { model: "Public", reason: "General access." },
    },
    costData: {
      options: optionIds.map((id, index) => ({
        id,
        baseCost: 100 + index,
        storageCost: 40,
        transferCost: 150,
        totalCost: 290 + index,
      })),
    },
    simulationData: {
      peakRequiredInstances: 2,
      breachHours: 1,
      wastePercentage: 25,
      monthlySavings: 500,
    },
    ...overrides,
  };
}

test("comparison includes all five costs and calculates B minus A", () => {
  const scenarioA = scenario("A");
  const scenarioB = scenario("B", {
    workloadData: {
      ...scenario("B").workloadData,
      expectedUsers: "200",
      hourlyTraffic: Array(24).fill("20"),
    },
    recommendationData: {
      service: { model: "IaaS", reason: "OS control." },
      deployment: { model: "Private", reason: "Dedicated use." },
    },
    costData: {
      options: scenario("B").costData.options.map((option) => ({
        ...option,
        totalCost: option.totalCost + 100,
      })),
    },
  });
  const result = compareScenarios(scenarioA, scenarioB);

  assert.equal(result.costs.length, 5);
  assert.equal(result.costs[0].difference, 100);
  assert.equal(result.costs[0].cheaper, "Scenario A");
  assert.equal(result.workload[0].difference, 100);
  assert.equal(result.workload[1].difference, 10);
  assert.equal(result.recommendations[0].a.model, "PaaS");
  assert.equal(result.recommendations[0].b.model, "IaaS");
  assert.equal(result.lowestMonthlyCost.difference, 100);
});

test("missing comparison data is marked unavailable without throwing", () => {
  const result = compareScenarios(
    { name: "Incomplete A" },
    { name: "Incomplete B" },
  );

  assert.equal(result.workload[0].a, null);
  assert.equal(result.costs[0].a.total, null);
  assert.equal(result.costs[0].cheaper, "Unavailable");
  assert.equal(result.recommendations[0].a.model, "Unavailable");
  assert.equal(result.elasticity[0].b, null);
  assert.equal(result.lowestMonthlyCost.difference, null);
});
