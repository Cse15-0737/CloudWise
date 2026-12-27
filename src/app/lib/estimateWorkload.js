const MAX_EXPECTED_USERS = 10_000_000;
const MAX_TRAFFIC_RPS = 1_000_000;
const MAX_RESOURCE_GB = 10_000_000;

const SOFTWARE_TYPES = ["custom-application", "ready-made-software"];
const DEPLOYMENT_SCOPES = [
  "general-public",
  "dedicated-organisation",
  "public-and-protected",
  "shared-institutions",
];

function parseNumericInput(value) {
  if (
    (typeof value !== "number" && typeof value !== "string") ||
    (typeof value === "string" && value.trim() === "")
  ) {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function validateEstimateWorkload(workload) {
  const errors = [];

  if (!workload || typeof workload !== "object" || Array.isArray(workload)) {
    return {
      errors: ["workload must be a JSON object."],
    };
  }

  const expectedUsers = parseNumericInput(workload.expectedUsers);
  if (expectedUsers === null || !Number.isSafeInteger(expectedUsers) || expectedUsers <= 0) {
    errors.push("expectedUsers must be a positive whole number.");
  } else if (expectedUsers > MAX_EXPECTED_USERS) {
    errors.push(`expectedUsers must not exceed ${MAX_EXPECTED_USERS}.`);
  }

  const storageGb = parseNumericInput(workload.storageGb);
  if (storageGb === null || storageGb < 0) {
    errors.push("storageGb must be a non-negative number.");
  } else if (storageGb > MAX_RESOURCE_GB) {
    errors.push(`storageGb must not exceed ${MAX_RESOURCE_GB} GB.`);
  }

  const monthlyTransferGb = parseNumericInput(workload.monthlyTransferGb);
  if (monthlyTransferGb === null || monthlyTransferGb < 0) {
    errors.push("monthlyTransferGb must be a non-negative number.");
  } else if (monthlyTransferGb > MAX_RESOURCE_GB) {
    errors.push(`monthlyTransferGb must not exceed ${MAX_RESOURCE_GB} GB.`);
  }

  if (!Array.isArray(workload.hourlyTraffic)) {
    errors.push("hourlyTraffic must be an array of exactly 24 values.");
  } else {
    if (workload.hourlyTraffic.length !== 24) {
      errors.push("hourlyTraffic must contain exactly 24 values.");
    }

    workload.hourlyTraffic.forEach((value, index) => {
      const traffic = parseNumericInput(value);
      if (traffic === null || traffic < 0) {
        errors.push(`hourlyTraffic[${index}] must be a non-negative number.`);
      } else if (traffic > MAX_TRAFFIC_RPS) {
        errors.push(
          `hourlyTraffic[${index}] must not exceed ${MAX_TRAFFIC_RPS} requests per second.`,
        );
      }
    });
  }

  if (typeof workload.osControl !== "boolean") {
    errors.push("osControl must be a boolean.");
  }

  if (typeof workload.campusData !== "boolean") {
    errors.push("campusData must be a boolean.");
  }

  if (!SOFTWARE_TYPES.includes(workload.softwareType)) {
    errors.push(
      "softwareType must be custom-application or ready-made-software.",
    );
  }

  if (!DEPLOYMENT_SCOPES.includes(workload.deploymentScope)) {
    errors.push(
      "deploymentScope must be general-public, dedicated-organisation, public-and-protected, or shared-institutions.",
    );
  }

  if (errors.length > 0) {
    return { errors };
  }

  return {
    errors: [],
    workload: {
      expectedUsers,
      hourlyTraffic: workload.hourlyTraffic.map(Number),
      storageGb,
      monthlyTransferGb,
      osControl: workload.osControl ? "Yes" : "No",
      campusData: workload.campusData ? "Yes" : "No",
      softwareType: workload.softwareType,
      deploymentScope: workload.deploymentScope,
      trafficTemplate:
        typeof workload.trafficTemplate === "string"
          ? workload.trafficTemplate
          : "custom",
    },
  };
}
