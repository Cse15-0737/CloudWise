import { getWorkloadInputErrors } from "./recommendations";
import { ABES_CLOUD_RATES } from "./costRates";

const rupeeFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const numberFormatter = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 2,
});

export function formatRupees(amount) {
  return rupeeFormatter.format(amount);
}

export function formatNumber(value) {
  return numberFormatter.format(value);
}

export function getRequiredInstances(peakRequestsPerSecond, capacityRps) {
  const { minimumInstances, targetUtilisation } = ABES_CLOUD_RATES.system;
  const calculatedInstances = Math.ceil(
    peakRequestsPerSecond / (capacityRps * targetUtilisation),
  );

  return Math.max(minimumInstances, calculatedInstances);
}

function createCostOption({
  id,
  name,
  capacityLabel,
  instances,
  baseCostLabel,
  baseCost,
  baseCostFormula,
  storageGb,
  monthlyTransferGb,
  tierCosts,
}) {
  const storageCost =
    storageGb * ABES_CLOUD_RATES.shared.storagePerGbPerMonth;
  const transferCost =
    monthlyTransferGb * ABES_CLOUD_RATES.shared.dataTransferOutPerGb;
  const totalCost = baseCost + storageCost + transferCost;

  return {
    id,
    name,
    capacityLabel,
    instances,
    baseCostLabel,
    baseCost,
    storageCost,
    transferCost,
    totalCost,
    baseCostFormula,
    storageFormula: `${formatNumber(storageGb)} GB × ${formatRupees(
      ABES_CLOUD_RATES.shared.storagePerGbPerMonth,
    )}/GB/month`,
    transferFormula: `${formatNumber(monthlyTransferGb)} GB × ${formatRupees(
      ABES_CLOUD_RATES.shared.dataTransferOutPerGb,
    )}/GB`,
    tierCosts,
  };
}

function getIaasTierCosts(peakRequestsPerSecond) {
  const billingHours = ABES_CLOUD_RATES.system.monthlyBillingHours;

  return ABES_CLOUD_RATES.iaas.tiers.map((tier) => {
    const instances = getRequiredInstances(
      peakRequestsPerSecond,
      tier.capacityRps,
    );

    return {
      ...tier,
      instances,
      monthlyComputeCost: instances * tier.hourlyRate * billingHours,
    };
  });
}

function selectIaasTier(tierCosts) {
  return tierCosts.reduce((selected, candidate) => {
    if (candidate.monthlyComputeCost < selected.monthlyComputeCost) {
      return candidate;
    }

    if (
      candidate.monthlyComputeCost === selected.monthlyComputeCost &&
      candidate.instances < selected.instances
    ) {
      return candidate;
    }

    return selected;
  });
}

function isSafeCurrencyAmount(amount) {
  return Number.isFinite(amount) && Number.isSafeInteger(Math.round(amount * 100));
}

export function calculateMonthlyCosts(workload) {
  const errors = getWorkloadInputErrors(workload);

  if (errors.length > 0) {
    return { errors };
  }

  const expectedUsers = Number(workload.expectedUsers);
  const storageGb = Number(workload.storageGb);
  const monthlyTransferGb = Number(workload.monthlyTransferGb);
  const hourlyTraffic = workload.hourlyTraffic.map(Number);

  if (!Number.isSafeInteger(expectedUsers)) {
    return {
      errors: ["Expected users are too large to calculate safely."],
    };
  }

  const peakRequestsPerSecond = Math.max(...hourlyTraffic);
  const iaasTierCosts = getIaasTierCosts(peakRequestsPerSecond);
  const selectedIaasTier = selectIaasTier(iaasTierCosts);
  const billingHours = ABES_CLOUD_RATES.system.monthlyBillingHours;
  const reservedDiscount = ABES_CLOUD_RATES.iaas.reservedDiscount;
  const paasInstances = getRequiredInstances(
    peakRequestsPerSecond,
    ABES_CLOUD_RATES.paas.capacityRpsPerInstance,
  );
  const onPremiseServers = getRequiredInstances(
    peakRequestsPerSecond,
    ABES_CLOUD_RATES.onPremise.capacityRpsPerServer,
  );
  const onPremiseAmortisationPerServer =
    ABES_CLOUD_RATES.onPremise.purchaseCostPerServer /
    ABES_CLOUD_RATES.onPremise.amortisationMonths;
  const onPremiseMonthlyCostPerServer =
    onPremiseAmortisationPerServer +
    ABES_CLOUD_RATES.onPremise.monthlyUpkeepPerServer;
  const reservedComputeCost =
    selectedIaasTier.monthlyComputeCost * (1 - reservedDiscount);
  const paasComputeCost =
    paasInstances *
    ABES_CLOUD_RATES.paas.hourlyRatePerInstance *
    billingHours;
  const saasSubscriptionCost =
    expectedUsers * ABES_CLOUD_RATES.saas.monthlyRatePerUser;
  const onPremiseServerCost = onPremiseServers * onPremiseMonthlyCostPerServer;

  const options = [
    createCostOption({
      id: "on-demand-iaas",
      name: "On-demand IaaS",
      capacityLabel: `${selectedIaasTier.name} · ${formatNumber(
        selectedIaasTier.instances,
      )} instance${selectedIaasTier.instances === 1 ? "" : "s"}`,
      instances: selectedIaasTier.instances,
      baseCostLabel: "Compute cost",
      baseCost: selectedIaasTier.monthlyComputeCost,
      baseCostFormula: `${formatNumber(
        selectedIaasTier.instances,
      )} × ${formatRupees(selectedIaasTier.hourlyRate)}/hour × ${formatNumber(
        billingHours,
      )} hours`,
      storageGb,
      monthlyTransferGb,
      tierCosts: iaasTierCosts.map((tier) => ({
        ...tier,
        selected: tier.name === selectedIaasTier.name,
      })),
    }),
    createCostOption({
      id: "reserved-iaas",
      name: "Reserved IaaS",
      capacityLabel: `${selectedIaasTier.name} · ${formatNumber(
        selectedIaasTier.instances,
      )} instance${selectedIaasTier.instances === 1 ? "" : "s"}`,
      instances: selectedIaasTier.instances,
      baseCostLabel: "Reserved compute cost",
      baseCost: reservedComputeCost,
      baseCostFormula: `${formatRupees(
        selectedIaasTier.monthlyComputeCost,
      )}/month × (1 − ${formatNumber(
        reservedDiscount * 100,
      )}%), based on ${formatNumber(billingHours)} billed hours`,
      storageGb,
      monthlyTransferGb,
    }),
    createCostOption({
      id: "paas",
      name: "PaaS",
      capacityLabel: `${formatNumber(paasInstances)} instance${
        paasInstances === 1 ? "" : "s"
      }`,
      instances: paasInstances,
      baseCostLabel: "Compute cost",
      baseCost: paasComputeCost,
      baseCostFormula: `${formatNumber(
        paasInstances,
      )} × ${formatRupees(
        ABES_CLOUD_RATES.paas.hourlyRatePerInstance,
      )}/hour × ${formatNumber(billingHours)} hours`,
      storageGb,
      monthlyTransferGb,
    }),
    createCostOption({
      id: "saas",
      name: "SaaS",
      capacityLabel: `${ABES_CLOUD_RATES.saas.capacity} capacity`,
      instances: null,
      baseCostLabel: "Subscription cost",
      baseCost: saasSubscriptionCost,
      baseCostFormula: `${formatNumber(expectedUsers)} users × ${formatRupees(
        ABES_CLOUD_RATES.saas.monthlyRatePerUser,
      )}/user/month`,
      storageGb,
      monthlyTransferGb,
    }),
    createCostOption({
      id: "on-premise",
      name: "On-premise",
      capacityLabel: `${formatNumber(onPremiseServers)} server${
        onPremiseServers === 1 ? "" : "s"
      }`,
      instances: onPremiseServers,
      baseCostLabel: "Server cost",
      baseCost: onPremiseServerCost,
      baseCostFormula: `${formatNumber(
        onPremiseServers,
      )} × (${formatRupees(
        ABES_CLOUD_RATES.onPremise.purchaseCostPerServer,
      )} ÷ ${formatNumber(
        ABES_CLOUD_RATES.onPremise.amortisationMonths,
      )} months + ${formatRupees(
        ABES_CLOUD_RATES.onPremise.monthlyUpkeepPerServer,
      )}/month)`,
      storageGb,
      monthlyTransferGb,
    }),
  ];

  const hasUnsafeResult = options.some(
    (option) =>
      !Number.isSafeInteger(option.instances === null ? 0 : option.instances) ||
      ![
        option.baseCost,
        option.storageCost,
        option.transferCost,
        option.totalCost,
      ].every(isSafeCurrencyAmount),
  ) || iaasTierCosts.some(
    (tier) =>
      !Number.isSafeInteger(tier.instances) ||
      !isSafeCurrencyAmount(tier.monthlyComputeCost),
  );

  if (hasUnsafeResult) {
    return {
      errors: ["These workload values are too large to calculate safely."],
    };
  }

  const lowestTotalCost = Math.min(...options.map((option) => option.totalCost));
  const lowestCostIds = options
    .filter((option) => option.totalCost === lowestTotalCost)
    .map((option) => option.id);

  return {
    errors: [],
    peakRequestsPerSecond,
    storageGb,
    monthlyTransferGb,
    expectedUsers,
    monthDays: ABES_CLOUD_RATES.system.monthDays,
    billingHours,
    targetUtilisation: ABES_CLOUD_RATES.system.targetUtilisation,
    storageRate: ABES_CLOUD_RATES.shared.storagePerGbPerMonth,
    transferRate: ABES_CLOUD_RATES.shared.dataTransferOutPerGb,
    iaasTierCosts,
    lowestCostIds,
    options,
  };
}
