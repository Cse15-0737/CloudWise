export const COMPARISON_COST_OPTIONS = [
  { id: "on-demand-iaas", name: "On-demand IaaS" },
  { id: "reserved-iaas", name: "Reserved IaaS" },
  { id: "paas", name: "PaaS" },
  { id: "saas", name: "SaaS" },
  { id: "on-premise", name: "On-premise" },
];

function finiteNumber(value) {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function getPeakTraffic(workload) {
  if (!Array.isArray(workload?.hourlyTraffic) || workload.hourlyTraffic.length === 0) {
    return null;
  }

  const traffic = workload.hourlyTraffic.map(finiteNumber);
  if (traffic.some((value) => value === null)) {
    return null;
  }

  return Math.max(...traffic);
}

function getCostOption(scenario, id) {
  const options = scenario?.costData?.options;
  return Array.isArray(options)
    ? options.find((option) => option?.id === id) || null
    : null;
}

function getCostValues(scenario, id) {
  const option = getCostOption(scenario, id);
  if (!option) {
    return {
      compute: null,
      storage: null,
      transfer: null,
      total: null,
    };
  }

  return {
    compute: finiteNumber(option.baseCost),
    storage: finiteNumber(option.storageCost),
    transfer: finiteNumber(option.transferCost),
    total: finiteNumber(option.totalCost),
  };
}

function compareNumbers(valueA, valueB) {
  if (valueA === null || valueB === null) {
    return null;
  }

  return valueB - valueA;
}

function getCostWinner(totalA, totalB) {
  if (totalA === null || totalB === null) {
    return "Unavailable";
  }

  if (totalA === totalB) {
    return "Equal";
  }

  return totalA < totalB ? "Scenario A" : "Scenario B";
}

function getLowestMonthlyTotal(scenario) {
  const totals = COMPARISON_COST_OPTIONS.map(({ id }) =>
    getCostValues(scenario, id).total,
  ).filter((value) => value !== null);

  return totals.length > 0 ? Math.min(...totals) : null;
}

function getRecommendation(scenario, type) {
  const recommendation = scenario?.recommendationData?.[type];
  return {
    model: recommendation?.model || "Unavailable",
    reason: recommendation?.reason || "Recommendation data is unavailable.",
  };
}

export function compareScenarios(scenarioA, scenarioB) {
  const workloadA = scenarioA?.workloadData || {};
  const workloadB = scenarioB?.workloadData || {};
  const lowestMonthlyCostA = getLowestMonthlyTotal(scenarioA);
  const lowestMonthlyCostB = getLowestMonthlyTotal(scenarioB);

  return {
    workload: [
      {
        label: "Expected users",
        a: finiteNumber(workloadA.expectedUsers),
        b: finiteNumber(workloadB.expectedUsers),
        unit: "",
        difference: compareNumbers(
          finiteNumber(workloadA.expectedUsers),
          finiteNumber(workloadB.expectedUsers),
        ),
      },
      {
        label: "Peak traffic (req/s)",
        a: getPeakTraffic(workloadA),
        b: getPeakTraffic(workloadB),
        unit: " req/s",
        difference: compareNumbers(
          getPeakTraffic(workloadA),
          getPeakTraffic(workloadB),
        ),
      },
      {
        label: "Required storage (GB)",
        a: finiteNumber(workloadA.storageGb),
        b: finiteNumber(workloadB.storageGb),
      },
      {
        label: "Monthly data transfer (GB)",
        a: finiteNumber(workloadA.monthlyTransferGb),
        b: finiteNumber(workloadB.monthlyTransferGb),
      },
      {
        label: "OS-level control required",
        a: workloadA.osControl ?? null,
        b: workloadB.osControl ?? null,
      },
      {
        label: "Campus-only data required",
        a: workloadA.campusData ?? null,
        b: workloadB.campusData ?? null,
      },
    ],
    recommendations: [
      {
        label: "Service model",
        a: getRecommendation(scenarioA, "service"),
        b: getRecommendation(scenarioB, "service"),
      },
      {
        label: "Deployment model",
        a: getRecommendation(scenarioA, "deployment"),
        b: getRecommendation(scenarioB, "deployment"),
      },
    ],
    costs: COMPARISON_COST_OPTIONS.map(({ id, name }) => {
      const a = getCostValues(scenarioA, id);
      const b = getCostValues(scenarioB, id);

      return {
        id,
        name,
        a,
        b,
        difference: compareNumbers(a.total, b.total),
        cheaper: getCostWinner(a.total, b.total),
      };
    }),
    elasticity: [
      {
        label: "Peak required instances",
        a: finiteNumber(scenarioA?.simulationData?.peakRequiredInstances),
        b: finiteNumber(scenarioB?.simulationData?.peakRequiredInstances),
      },
      {
        label: "SLA breach hours",
        a: finiteNumber(scenarioA?.simulationData?.breachHours),
        b: finiteNumber(scenarioB?.simulationData?.breachHours),
      },
      {
        label: "Over-provisioning",
        a: finiteNumber(scenarioA?.simulationData?.wastePercentage),
        b: finiteNumber(scenarioB?.simulationData?.wastePercentage),
        unit: "%",
      },
      {
        label: "Estimated monthly scaling savings",
        a: finiteNumber(scenarioA?.simulationData?.monthlySavings),
        b: finiteNumber(scenarioB?.simulationData?.monthlySavings),
        currency: true,
      },
    ],
    lowestMonthlyCost: {
      a: lowestMonthlyCostA,
      b: lowestMonthlyCostB,
      difference: compareNumbers(lowestMonthlyCostA, lowestMonthlyCostB),
      cheaper: getCostWinner(lowestMonthlyCostA, lowestMonthlyCostB),
    },
  };
}
