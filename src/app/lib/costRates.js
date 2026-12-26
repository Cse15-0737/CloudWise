export const ABES_CLOUD_RATES = {
  rateCardName: "ABES Cloud",
  iaas: {
    tiers: [
      { name: "Small", hourlyRate: 4, capacityRps: 100 },
      { name: "Medium", hourlyRate: 8, capacityRps: 200 },
      { name: "Large", hourlyRate: 16, capacityRps: 400 },
    ],
    reservedDiscount: 0.4,
  },
  paas: {
    hourlyRatePerInstance: 6,
    capacityRpsPerInstance: 150,
  },
  saas: {
    monthlyRatePerUser: 150,
    capacity: "Unlimited",
  },
  onPremise: {
    purchaseCostPerServer: 240000,
    amortisationMonths: 36,
    monthlyUpkeepPerServer: 3000,
    capacityRpsPerServer: 400,
  },
  shared: {
    storagePerGbPerMonth: 2,
    dataTransferOutPerGb: 5,
  },
  system: {
    targetUtilisation: 0.7,
    minimumInstances: 1,
    monthDays: 30,
    monthlyBillingHours: 720,
    simulationHours: 24,
    scaleUpDelayHours: 1,
    paasInstancesAddedPerHour: 1,
  },
};
