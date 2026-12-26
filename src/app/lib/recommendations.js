export const WORKLOAD_STORAGE_KEY = "cloudwise-reviewed-workload";
export const WORKLOAD_UPDATED_EVENT = "cloudwise-workload-updated";

const SERVICE_MODELS = {
  IaaS: {
    description:
      "Infrastructure as a Service provides control over virtual machines, operating systems, and infrastructure.",
    advantages: [
      "Direct control over the operating system and virtual machines.",
      "Infrastructure can be configured around specific software requirements.",
    ],
    consideration:
      "The organisation is responsible for managing operating systems and more of the infrastructure.",
  },
  PaaS: {
    description:
      "Platform as a Service lets a team develop and run a custom application while the provider manages infrastructure and runtime.",
    advantages: [
      "The provider manages servers, operating systems, and runtime.",
      "The team can focus on developing and running its custom application.",
    ],
    consideration:
      "The team has less control over the underlying operating system and runtime environment.",
  },
  SaaS: {
    description:
      "Software as a Service provides a complete, ready-made software product for use as a service.",
    advantages: [
      "The complete software product is provided and maintained as a service.",
      "The organisation does not need to develop and operate the application itself.",
    ],
    consideration:
      "The organisation has less control over the software's features and underlying environment.",
  },
};

const DEPLOYMENT_MODELS = {
  Public: {
    description:
      "Infrastructure is hosted on public cloud resources and is suitable for general-purpose workloads.",
    advantages: [
      "Uses provider-operated public cloud infrastructure.",
      "Suitable when no campus-only data restriction is specified.",
    ],
    consideration:
      "The workload and data are hosted on public cloud resources, so data location requirements must be checked.",
  },
  Private: {
    description:
      "Dedicated infrastructure is used by one organisation, including workloads with campus-only data requirements.",
    advantages: [
      "Infrastructure is dedicated to one organisation.",
      "Can align with requirements to keep application data within an organisation or campus.",
    ],
    consideration:
      "The organisation must arrange and manage dedicated infrastructure capacity.",
  },
  Hybrid: {
    description:
      "Public-facing services use public infrastructure while protected internal data is kept on private infrastructure.",
    advantages: [
      "Separates public-facing services from protected internal data.",
      "Allows public and private infrastructure to serve different workload parts.",
    ],
    consideration:
      "Public and private environments must be integrated and managed together.",
  },
  Community: {
    description:
      "Infrastructure is shared by multiple institutions or organisations with common requirements.",
    advantages: [
      "Infrastructure is shared among institutions with common requirements.",
      "Supports workloads that are intended to be used by multiple institutions.",
    ],
    consideration:
      "Participating institutions need agreement on shared governance, access, and requirements.",
  },
};

function isNonNegativeNumber(value) {
  if (value === null || value === undefined || String(value).trim() === "") {
    return false;
  }

  return Number.isFinite(Number(value)) && Number(value) >= 0;
}

export function getWorkloadInputErrors(workload) {
  const errors = [];

  if (!workload || typeof workload !== "object") {
    return ["No reviewed workload data was provided."];
  }

  if (
    !Number.isInteger(Number(workload.expectedUsers)) ||
    Number(workload.expectedUsers) <= 0
  ) {
    errors.push("Expected users must be a positive whole number.");
  }

  if (!isNonNegativeNumber(workload.storageGb)) {
    errors.push("Storage must be a non-negative number.");
  }

  if (!isNonNegativeNumber(workload.monthlyTransferGb)) {
    errors.push("Monthly data transfer must be a non-negative number.");
  }

  if (
    !Array.isArray(workload.hourlyTraffic) ||
    workload.hourlyTraffic.length !== 24 ||
    !workload.hourlyTraffic.every(isNonNegativeNumber)
  ) {
    errors.push("Traffic must contain 24 non-negative hourly values.");
  }

  if (!["Yes", "No"].includes(workload.osControl)) {
    errors.push("OS-level control must be answered Yes or No.");
  }

  if (!["Yes", "No"].includes(workload.campusData)) {
    errors.push("The campus data requirement must be answered Yes or No.");
  }

  if (!["custom-application", "ready-made-software"].includes(workload.softwareType)) {
    errors.push("Select a valid software type.");
  }

  if (
    ![
      "general-public",
      "dedicated-organisation",
      "public-and-protected",
      "shared-institutions",
    ].includes(workload.deploymentScope)
  ) {
    errors.push("Select a valid infrastructure scope.");
  }

  return errors;
}

function recommendServiceModel(workload) {
  let model;
  let reason;

  if (workload.osControl === "Yes") {
    model = "IaaS";
    reason =
      "OS-level control is required. The IaaS rule takes priority, so it is selected even if ready-made software was also chosen.";
  } else if (workload.softwareType === "ready-made-software") {
    model = "SaaS";
    reason =
      "Ready-made software was selected and OS-level control is not required, so a complete software service is the closest match.";
  } else {
    model = "PaaS";
    reason =
      "A custom application was selected and OS-level control is not required, so a managed application platform is the closest match.";
  }

  const alternatives = Object.keys(SERVICE_MODELS)
    .filter((alternative) => alternative !== model)
    .map((alternative) => {
      if (alternative === "IaaS") {
        return {
          model: alternative,
          description: SERVICE_MODELS[alternative].description,
          reason:
            "Not selected because OS-level control was not marked as required.",
        };
      }

      if (alternative === "PaaS") {
        return {
          model: alternative,
          description: SERVICE_MODELS[alternative].description,
          reason:
            model === "IaaS"
              ? "Not selected because the OS-level control rule takes priority."
              : workload.softwareType === "ready-made-software"
              ? "Not selected because the input specifies ready-made software rather than a custom application."
              : "Not selected because OS-level control is required; that requirement takes priority over PaaS.",
        };
      }

      return {
        model: alternative,
        description: SERVICE_MODELS[alternative].description,
        reason:
          model === "IaaS"
            ? "Not selected because the OS-level control rule takes priority."
            : workload.softwareType === "custom-application"
            ? "Not selected because the input specifies a custom application rather than a ready-made software product."
            : "Not selected because OS-level control is required; that requirement takes priority over SaaS.",
      };
    });

  return {
    model,
    reason,
    description: SERVICE_MODELS[model].description,
    advantages: SERVICE_MODELS[model].advantages,
    consideration: SERVICE_MODELS[model].consideration,
    inputs: [
      `Software type: ${
        workload.softwareType === "custom-application"
          ? "Develop a custom application"
          : "Use existing ready-made software"
      }`,
      `OS-level control required: ${workload.osControl}`,
    ],
    alternatives,
  };
}

function recommendDeploymentModel(workload) {
  let model;
  let reason;
  let warning = "";

  if (workload.deploymentScope === "shared-institutions") {
    model = "Community";
    reason =
      "The infrastructure is intended to be shared by multiple institutions, so Community is selected by the first deployment rule.";

    if (workload.campusData === "Yes") {
      warning =
        "Conflict: shared-institution use selects Community, but the campus-only data requirement would otherwise select Private. Confirm that a shared community environment can meet the campus data policy.";
    }
  } else if (workload.deploymentScope === "public-and-protected") {
    model = "Hybrid";
    reason =
      "The workload includes a public-facing application and protected internal data, so Hybrid separates those parts across public and private infrastructure.";
  } else if (
    workload.deploymentScope === "dedicated-organisation" ||
    workload.campusData === "Yes"
  ) {
    model = "Private";
    reason =
      workload.campusData === "Yes"
        ? "Application data must remain on campus, so Private is selected. This rule takes priority over general public access."
        : "The infrastructure is dedicated to one organisation, so Private is selected.";

    if (
      workload.deploymentScope === "general-public" &&
      workload.campusData === "Yes"
    ) {
      warning =
        "Conflict: general public access suggests Public, but the campus-only data requirement selects Private. Confirm that public access can be provided while keeping the data on campus.";
    }
  } else {
    model = "Public";
    reason =
      "The workload is for general public access and has no campus-only data restriction, so Public is selected.";
  }

  const alternatives = Object.keys(DEPLOYMENT_MODELS)
    .filter((alternative) => alternative !== model)
    .map((alternative) => {
      let alternativeReason;

      if (alternative === "Community") {
        alternativeReason =
          "Not selected because the workload is not marked as shared by multiple institutions.";
      } else if (alternative === "Hybrid") {
        alternativeReason =
          "Not selected because the workload is not marked as public-facing with protected internal data.";
      } else if (alternative === "Private") {
        alternativeReason =
          model === "Community" || model === "Hybrid"
            ? `Not selected because the ${model} scope rule has higher priority than the Private rule${
                workload.campusData === "Yes"
                  ? "; the campus-only requirement is noted in the warning."
                  : "."
              }`
            : "Not selected because dedicated organisational use and campus-only data were not selected.";
      } else {
        alternativeReason =
          workload.campusData === "Yes"
            ? "Not selected because the campus-only requirement selects Private, or a higher-priority scope rule applies."
            : "Not selected because a more specific deployment-scope rule matched first.";
      }

      return {
        model: alternative,
        description: DEPLOYMENT_MODELS[alternative].description,
        reason: alternativeReason,
      };
    });

  return {
    model,
    reason,
    description: DEPLOYMENT_MODELS[model].description,
    advantages: DEPLOYMENT_MODELS[model].advantages,
    consideration: DEPLOYMENT_MODELS[model].consideration,
    warning,
    inputs: [
      `Infrastructure use: ${getDeploymentScopeLabel(workload.deploymentScope)}`,
      `Data must remain on campus: ${workload.campusData}`,
    ],
    alternatives,
  };
}

function getDeploymentScopeLabel(scope) {
  const labels = {
    "general-public": "General public access",
    "dedicated-organisation": "Dedicated use by one organisation",
    "public-and-protected":
      "Public-facing application with protected internal data",
    "shared-institutions": "Shared by multiple institutions",
  };

  return labels[scope] || "Unspecified";
}

export function getRecommendations(workload) {
  const errors = getWorkloadInputErrors(workload);

  if (errors.length > 0) {
    return { errors };
  }

  return {
    errors: [],
    service: recommendServiceModel(workload),
    deployment: recommendDeploymentModel(workload),
    workload: {
      expectedUsers: workload.expectedUsers,
      storageGb: workload.storageGb,
      monthlyTransferGb: workload.monthlyTransferGb,
      softwareType: workload.softwareType,
      deploymentScope: workload.deploymentScope,
      osControl: workload.osControl,
      campusData: workload.campusData,
      hourlyTraffic: workload.hourlyTraffic,
      trafficTemplate: workload.trafficTemplate,
    },
  };
}
