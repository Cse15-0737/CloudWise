import { ABES_CLOUD_RATES } from "./costRates";

const ALLOCATION_TOLERANCE = 0.000001;

export function validateHybridAllocation(reservedPercent, onDemandPercent) {
  const reserved = Number(reservedPercent);
  const onDemand = Number(onDemandPercent);
  const errors = [];

  if (!Number.isFinite(reserved) || reserved < 0 || reserved > 100) {
    errors.push("Reserved capacity must be between 0% and 100%.");
  }

  if (!Number.isFinite(onDemand) || onDemand < 0 || onDemand > 100) {
    errors.push("On-demand capacity must be between 0% and 100%.");
  }

  if (
    errors.length === 0 &&
    Math.abs(reserved + onDemand - 100) > ALLOCATION_TOLERANCE
  ) {
    errors.push("Reserved and on-demand allocations must total 100%.");
  }

  return { isValid: errors.length === 0, errors };
}

function differenceFromAlternative(alternativeCost, hybridCost) {
  const difference = alternativeCost - hybridCost;

  return {
    amount: difference,
    percentage:
      alternativeCost > 0 ? (difference / alternativeCost) * 100 : null,
    hybridIsCheaper: difference > 0,
    equalCost: Math.abs(difference) < 0.000001,
  };
}

export function calculateHybridInfrastructure(
  costs,
  reservedPercent,
  onDemandPercent = 100 - Number(reservedPercent),
) {
  const allocation = validateHybridAllocation(
    reservedPercent,
    onDemandPercent,
  );

  if (!allocation.isValid) {
    return { errors: allocation.errors };
  }

  if (costs?.errors?.length || !Array.isArray(costs?.options)) {
    return { errors: ["Complete IaaS cost calculation data is not available."] };
  }

  const onDemandOption = costs.options.find(
    (option) => option.id === "on-demand-iaas",
  );
  const reservedOption = costs.options.find(
    (option) => option.id === "reserved-iaas",
  );
  const selectedTier =
    onDemandOption?.tierCosts?.find((tier) => tier.selected) ||
    costs.iaasTierCosts?.find((tier) => tier.selected);
  const instances = Number(selectedTier?.instances ?? onDemandOption?.instances);
  const billingHours = Number(costs.billingHours);
  const hourlyRate = Number(selectedTier?.hourlyRate);

  if (
    !onDemandOption ||
    !reservedOption ||
    !Number.isSafeInteger(instances) ||
    instances < 1 ||
    !Number.isFinite(billingHours) ||
    billingHours <= 0 ||
    !Number.isFinite(hourlyRate) ||
    hourlyRate < 0 ||
    !Number.isFinite(Number(onDemandOption.storageCost)) ||
    !Number.isFinite(Number(onDemandOption.transferCost))
  ) {
    return { errors: ["Selected IaaS tier details are unavailable."] };
  }

  const reservedShare = Number(reservedPercent) / 100;
  const onDemandShare = Number(onDemandPercent) / 100;
  const totalInstanceHours = instances * billingHours;
  const reservedInstanceHours = totalInstanceHours * reservedShare;
  const onDemandInstanceHours = totalInstanceHours * onDemandShare;
  const reservedComputeCost =
    reservedInstanceHours *
    hourlyRate *
    (1 - ABES_CLOUD_RATES.iaas.reservedDiscount);
  const onDemandComputeCost = onDemandInstanceHours * hourlyRate;
  const storageCost = Number(onDemandOption.storageCost);
  const transferCost = Number(onDemandOption.transferCost);
  const totalCost =
    reservedComputeCost + onDemandComputeCost + storageCost + transferCost;

  return {
    errors: [],
    selectedTierName: selectedTier?.name || "Selected IaaS tier",
    instances,
    billingHours,
    reservedPercent: Number(reservedPercent),
    onDemandPercent: Number(onDemandPercent),
    totalInstanceHours,
    reservedInstanceHours,
    onDemandInstanceHours,
    reservedComputeCost,
    onDemandComputeCost,
    computeCost: reservedComputeCost + onDemandComputeCost,
    storageCost,
    transferCost,
    totalCost,
    reservedDiscount: ABES_CLOUD_RATES.iaas.reservedDiscount,
    alternatives: {
      onDemand: {
        name: onDemandOption.name,
        totalCost: Number(onDemandOption.totalCost),
        difference: differenceFromAlternative(
          Number(onDemandOption.totalCost),
          totalCost,
        ),
      },
      reserved: {
        name: reservedOption.name,
        totalCost: Number(reservedOption.totalCost),
        difference: differenceFromAlternative(
          Number(reservedOption.totalCost),
          totalCost,
        ),
      },
    },
  };
}
