import "server-only";
import { neon } from "@neondatabase/serverless";
import { calculateMonthlyCosts } from "./costCalculations";
import { simulateElasticity } from "./elasticitySimulation";
import {
  getRecommendations,
  getWorkloadInputErrors,
} from "./recommendations";

const SCENARIO_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_SCENARIO_NAME_LENGTH = 100;

let sqlClient;

export class ScenarioValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = "ScenarioValidationError";
  }
}

export class DatabaseConfigurationError extends Error {
  constructor() {
    super("DATABASE_URL is not configured.");
    this.name = "DatabaseConfigurationError";
  }
}

export function isValidScenarioId(id) {
  return typeof id === "string" && SCENARIO_ID_PATTERN.test(id);
}

export function validateScenarioName(name) {
  if (typeof name !== "string") {
    throw new ScenarioValidationError("Enter a scenario name.");
  }

  const trimmedName = name.trim();
  if (!trimmedName) {
    throw new ScenarioValidationError("Enter a scenario name.");
  }

  if (trimmedName.length > MAX_SCENARIO_NAME_LENGTH) {
    throw new ScenarioValidationError(
      `Scenario names must be ${MAX_SCENARIO_NAME_LENGTH} characters or fewer.`,
    );
  }

  return trimmedName;
}

function getSqlClient() {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    throw new DatabaseConfigurationError();
  }

  if (!sqlClient) {
    sqlClient = neon(databaseUrl);
  }

  return sqlClient;
}

export async function checkDatabaseConnection() {
  const sql = getSqlClient();
  await sql`SELECT 1`;
}

function normalizeWorkload(workload) {
  return {
    expectedUsers: String(workload.expectedUsers),
    hourlyTraffic: workload.hourlyTraffic.map(String),
    storageGb: String(workload.storageGb),
    monthlyTransferGb: String(workload.monthlyTransferGb),
    osControl: workload.osControl,
    campusData: workload.campusData,
    softwareType: workload.softwareType,
    deploymentScope: workload.deploymentScope,
    trafficTemplate: workload.trafficTemplate,
  };
}

function parseJsonValue(value) {
  if (typeof value !== "string") {
    return value;
  }

  return JSON.parse(value);
}

function toIsoString(value) {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function mapScenario(row) {
  return {
    id: row.id,
    name: row.name,
    workloadData: parseJsonValue(row.workload_data),
    recommendationData: parseJsonValue(row.recommendation_data),
    costData: parseJsonValue(row.cost_data),
    simulationData: parseJsonValue(row.simulation_data),
    createdAt: toIsoString(row.created_at),
    updatedAt: toIsoString(row.updated_at),
  };
}

function getLowestMonthlyCost(costData) {
  const options = costData?.options;
  if (!Array.isArray(options)) {
    return null;
  }

  const totals = options
    .map((option) => Number(option.totalCost))
    .filter(Number.isFinite);

  return totals.length > 0 ? Math.min(...totals) : null;
}

export async function saveScenario(name, workloadInput) {
  const scenarioName = validateScenarioName(name);
  const workloadErrors = getWorkloadInputErrors(workloadInput);

  if (workloadErrors.length > 0) {
    throw new ScenarioValidationError(workloadErrors.join(" "));
  }

  const workloadData = normalizeWorkload(workloadInput);
  const recommendations = getRecommendations(workloadData);
  const costs = calculateMonthlyCosts(workloadData);
  const simulation = simulateElasticity(workloadData);
  const calculationErrors = [
    ...recommendations.errors,
    ...costs.errors,
    ...simulation.errors,
  ];

  if (calculationErrors.length > 0) {
    throw new ScenarioValidationError(calculationErrors.join(" "));
  }

  const recommendationData = {
    service: recommendations.service,
    deployment: recommendations.deployment,
  };
  const sql = getSqlClient();
  const rows = await sql`
    INSERT INTO scenarios (
      name,
      workload_data,
      recommendation_data,
      cost_data,
      simulation_data
    )
    VALUES (
      ${scenarioName},
      ${JSON.stringify(workloadData)}::jsonb,
      ${JSON.stringify(recommendationData)}::jsonb,
      ${JSON.stringify(costs)}::jsonb,
      ${JSON.stringify(simulation)}::jsonb
    )
    RETURNING id, name, created_at, updated_at
  `;

  return {
    id: rows[0].id,
    name: rows[0].name,
    createdAt: toIsoString(rows[0].created_at),
    updatedAt: toIsoString(rows[0].updated_at),
  };
}

export async function getAllScenarios() {
  const sql = getSqlClient();
  const rows = await sql`
    SELECT id, name, recommendation_data, cost_data, created_at, updated_at
    FROM scenarios
    ORDER BY created_at DESC, id
  `;

  return rows.map((row) => {
    const recommendationData = parseJsonValue(row.recommendation_data);
    const costData = parseJsonValue(row.cost_data);

    return {
      id: row.id,
      name: row.name,
      serviceModel: recommendationData?.service?.model || "—",
      deploymentModel: recommendationData?.deployment?.model || "—",
      estimatedMonthlyCost: getLowestMonthlyCost(costData),
      createdAt: toIsoString(row.created_at),
      updatedAt: toIsoString(row.updated_at),
    };
  });
}

export async function getScenarioById(id) {
  if (!isValidScenarioId(id)) {
    return null;
  }

  const sql = getSqlClient();
  const rows = await sql`
    SELECT
      id,
      name,
      workload_data,
      recommendation_data,
      cost_data,
      simulation_data,
      created_at,
      updated_at
    FROM scenarios
    WHERE id = ${id}::uuid
    LIMIT 1
  `;

  return rows.length > 0 ? mapScenario(rows[0]) : null;
}

export async function deleteScenarioById(id) {
  if (!isValidScenarioId(id)) {
    return false;
  }

  const sql = getSqlClient();
  const rows = await sql`
    DELETE FROM scenarios
    WHERE id = ${id}::uuid
    RETURNING id
  `;

  return rows.length > 0;
}

export function getDatabaseErrorResponse(error) {
  if (error instanceof DatabaseConfigurationError) {
    return {
      status: 503,
      message:
        "Database is not configured. Set DATABASE_URL in the local environment.",
    };
  }

  return {
    status: 503,
    message:
      "The scenario database is unavailable. Check the connection and run database/schema.sql.",
  };
}

export function logScenarioDatabaseError(operation, error) {
  const code =
    error && typeof error === "object" && "code" in error
      ? String(error.code)
      : "UNKNOWN";
  console.error(`Scenario database ${operation} failed.`, { code });
}

