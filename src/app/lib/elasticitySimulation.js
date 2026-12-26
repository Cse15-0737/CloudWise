import { getRequiredInstances } from "./costCalculations";
import { getWorkloadInputErrors } from "./recommendations";
import { ABES_CLOUD_RATES } from "./costRates";

function getHourLabel(hour) {
  const hourOfDay = hour % ABES_CLOUD_RATES.system.simulationHours;
  const time = `${String(hourOfDay).padStart(2, "0")}:00`;

  return hour >= ABES_CLOUD_RATES.system.simulationHours
    ? `${time} (next day)`
    : time;
}

function isSafeMoneyAmount(amount) {
  return Number.isFinite(amount) && Number.isSafeInteger(Math.round(amount * 100));
}

export function simulateElasticity(workload) {
  const errors = getWorkloadInputErrors(workload);

  if (errors.length > 0) {
    return { errors };
  }

  const {
    minimumInstances,
    targetUtilisation,
    monthDays,
    monthlyBillingHours,
    simulationHours,
    scaleUpDelayHours,
    paasInstancesAddedPerHour,
  } = ABES_CLOUD_RATES.system;
  const { capacityRpsPerInstance, hourlyRatePerInstance } =
    ABES_CLOUD_RATES.paas;

  if (workload.hourlyTraffic.length !== simulationHours) {
    return {
      errors: [`Traffic must contain exactly ${simulationHours} hourly values.`],
    };
  }

  const traffic = workload.hourlyTraffic.map(Number);
  const requiredInstances = traffic.map((requestsPerSecond) =>
    getRequiredInstances(requestsPerSecond, capacityRpsPerInstance),
  );
  const peakTraffic = Math.max(...traffic);
  const peakRequiredInstances = Math.max(...requiredInstances);
  const fixedInstanceHours = peakRequiredInstances * simulationHours;
  const requiredInstanceHours = requiredInstances.reduce(
    (total, instances) => total + instances,
    0,
  );
  const wastePercentage =
    fixedInstanceHours === 0
      ? 0
      : ((fixedInstanceHours - requiredInstanceHours) / fixedInstanceHours) *
        100;

  const scheduledScaleUps = Array(
    simulationHours + scaleUpDelayHours,
  ).fill(0);
  const scheduledScaleDowns = Array(simulationHours + 1).fill(0);
  const hourlyResults = [];
  const scalingEvents = [];
  const breaches = [];
  let activeInstances = minimumInstances;
  let activeInstanceHours = 0;

  for (let hour = 0; hour < simulationHours; hour += 1) {
    activeInstances += scheduledScaleUps[hour] || 0;
    activeInstances -= scheduledScaleDowns[hour] || 0;
    activeInstances = Math.max(minimumInstances, activeInstances);

    const actualTraffic = traffic[hour];
    const required = requiredInstances[hour];
    const availableCapacity =
      activeInstances * capacityRpsPerInstance * targetUtilisation;
    const isBreach = actualTraffic > availableCapacity;

    const result = {
      hour,
      label: getHourLabel(hour),
      actualTraffic,
      requiredInstances: required,
      activeInstances,
      availableCapacity,
      isBreach,
      capacityShortfall: isBreach
        ? actualTraffic - availableCapacity
        : 0,
    };

    hourlyResults.push(result);
    activeInstanceHours += activeInstances;

    if (isBreach) {
      breaches.push({
        ...result,
        availableInstances: activeInstances,
      });
    }

    if (required > activeInstances) {
      const instancesToAdd = Math.min(
        paasInstancesAddedPerHour,
        required - activeInstances,
      );
      const effectiveHour = hour + scaleUpDelayHours;
      scheduledScaleUps[effectiveHour] =
        (scheduledScaleUps[effectiveHour] || 0) + instancesToAdd;
      scalingEvents.push({
        requestedAt: getHourLabel(hour),
        effectiveAt: getHourLabel(effectiveHour),
        action: "Scale up",
        instancesChanged: instancesToAdd,
        activeAfterAction: activeInstances + instancesToAdd,
        reason: `Demand requires ${required} instances; ${instancesToAdd} instance scheduled after the ${scaleUpDelayHours}-hour delay.`,
      });
    } else if (required < activeInstances) {
      const instancesToRemove = Math.min(
        1,
        activeInstances - required,
      );
      const effectiveHour = hour + 1;
      scheduledScaleDowns[effectiveHour] =
        (scheduledScaleDowns[effectiveHour] || 0) + instancesToRemove;
      scalingEvents.push({
        requestedAt: getHourLabel(hour),
        effectiveAt: getHourLabel(effectiveHour),
        action: "Scale down",
        instancesChanged: instancesToRemove,
        activeAfterAction: activeInstances - instancesToRemove,
        reason: `Demand requires ${required} instances; surplus capacity is removed one instance at a time.`,
      });
    }
  }

  const fixedMonthlyCost =
    peakRequiredInstances *
    hourlyRatePerInstance *
    monthlyBillingHours;
  const scaledMonthlyCost =
    activeInstanceHours * hourlyRatePerInstance * monthDays;
  const monthlySavings = fixedMonthlyCost - scaledMonthlyCost;
  const monthlySavingsPercentage =
    fixedMonthlyCost === 0 ? 0 : (monthlySavings / fixedMonthlyCost) * 100;
  const safeInstanceCounts = [
    peakRequiredInstances,
    fixedInstanceHours,
    requiredInstanceHours,
    activeInstanceHours,
    ...hourlyResults.map((hour) => hour.activeInstances),
    ...hourlyResults.map((hour) => hour.requiredInstances),
  ].every(Number.isSafeInteger);
  const safeMoney = [
    fixedMonthlyCost,
    scaledMonthlyCost,
    monthlySavings,
  ].every(isSafeMoneyAmount);

  if (!safeInstanceCounts || !safeMoney || !Number.isFinite(wastePercentage)) {
    return {
      errors: ["These workload values are too large to simulate safely."],
    };
  }

  return {
    errors: [],
    simulationHours,
    monthDays,
    monthlyBillingHours,
    targetUtilisation,
    scaleUpDelayHours,
    paasInstancesAddedPerHour,
    capacityRpsPerInstance,
    hourlyRatePerInstance,
    peakTraffic,
    peakRequiredInstances,
    fixedInstanceHours,
    requiredInstanceHours,
    activeInstanceHours,
    wastePercentage,
    breachHours: breaches.length,
    fixedMonthlyCost,
    scaledMonthlyCost,
    monthlySavings,
    monthlySavingsPercentage,
    hourlyResults,
    scalingEvents,
    breaches,
  };
}
