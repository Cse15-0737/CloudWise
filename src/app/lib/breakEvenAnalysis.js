import { ABES_CLOUD_RATES } from "./costRates";

const MAX_PROJECTION_MONTHS = 120;

function isNonNegativeFinite(value) {
  return Number.isFinite(Number(value)) && Number(value) >= 0;
}

function roundCurrency(value) {
  const rounded = Math.round(value * 100) / 100;
  return rounded === 0 ? 0 : rounded;
}

export function calculateBreakEven({
  initialInvestment,
  monthlyCloudCost,
  monthlyOnPremiseOperatingCost,
  projectionMonths = 36,
}) {
  const investment = Number(initialInvestment);
  const cloudCost = Number(monthlyCloudCost);
  const onPremiseOperatingCost = Number(monthlyOnPremiseOperatingCost);
  const horizon = Number(projectionMonths);

  if (
    !isNonNegativeFinite(investment) ||
    !isNonNegativeFinite(cloudCost) ||
    !isNonNegativeFinite(onPremiseOperatingCost)
  ) {
    return { errors: ["Investment and monthly costs must be non-negative numbers."] };
  }

  if (
    !Number.isInteger(horizon) ||
    horizon < 1 ||
    horizon > MAX_PROJECTION_MONTHS
  ) {
    return {
      errors: [`Projection months must be a whole number from 1 to ${MAX_PROJECTION_MONTHS}.`],
    };
  }

  const monthlySavings = cloudCost - onPremiseOperatingCost;
  const breakEvenPossible = monthlySavings > 0;
  const cumulativeCosts = [];

  for (let month = 0; month <= horizon; month += 1) {
    cumulativeCosts.push({
      month,
      cloud: roundCurrency(cloudCost * month),
      onPremise: roundCurrency(investment + onPremiseOperatingCost * month),
    });
  }

  return {
    errors: [],
    initialInvestment: roundCurrency(investment),
    monthlyCloudCost: roundCurrency(cloudCost),
    monthlyOnPremiseOperatingCost: roundCurrency(onPremiseOperatingCost),
    monthlySavings: roundCurrency(monthlySavings),
    breakEvenPossible,
    breakEvenMonths: breakEvenPossible
      ? roundCurrency(investment / monthlySavings)
      : null,
    projectionMonths: horizon,
    cumulativeCosts,
  };
}

export function getBreakEvenAnalysis(
  costs,
  cloudOptionId,
  projectionMonths = 36,
) {
  if (costs?.errors?.length || !Array.isArray(costs?.options)) {
    return { errors: ["Complete cost calculation data is not available."] };
  }

  const onPremise = costs.options.find((option) => option.id === "on-premise");
  const cloudOption = costs.options.find(
    (option) => option.id === cloudOptionId,
  );
  const serverCount = Number(onPremise?.instances);

  if (
    !onPremise ||
    !cloudOption ||
    !Number.isSafeInteger(serverCount) ||
    serverCount < 1 ||
    !isNonNegativeFinite(onPremise.baseCost) ||
    !isNonNegativeFinite(onPremise.storageCost) ||
    !isNonNegativeFinite(onPremise.transferCost) ||
    !isNonNegativeFinite(cloudOption.totalCost)
  ) {
    return { errors: ["Required on-premise or cloud cost details are unavailable."] };
  }

  const initialInvestment =
    serverCount * ABES_CLOUD_RATES.onPremise.purchaseCostPerServer;
  const monthlyCapitalAmortisation =
    initialInvestment / ABES_CLOUD_RATES.onPremise.amortisationMonths;
  const monthlyOnPremiseOperatingCost =
    onPremise.baseCost -
    monthlyCapitalAmortisation +
    onPremise.storageCost +
    onPremise.transferCost;
  const result = calculateBreakEven({
    initialInvestment,
    monthlyCloudCost: cloudOption.totalCost,
    monthlyOnPremiseOperatingCost,
    projectionMonths,
  });

  return {
    ...result,
    cloudOptionId,
    cloudOptionName: cloudOption.name,
    serverCount,
    purchaseCostPerServer: ABES_CLOUD_RATES.onPremise.purchaseCostPerServer,
    monthlyUpkeepPerServer: ABES_CLOUD_RATES.onPremise.monthlyUpkeepPerServer,
    amortisationMonths: ABES_CLOUD_RATES.onPremise.amortisationMonths,
  };
}
