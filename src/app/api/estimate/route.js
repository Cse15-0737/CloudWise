import { calculateMonthlyCosts } from "../../lib/costCalculations";
import { ABES_CLOUD_RATES } from "../../lib/costRates";
import { validateEstimateWorkload } from "../../lib/estimateWorkload";
import { getRecommendations } from "../../lib/recommendations";
import { simulateElasticity } from "../../lib/elasticitySimulation";

export const runtime = "nodejs";

function invalidRequest(message, errors) {
  return Response.json(
    { success: false, error: message, errors },
    { status: 400 },
  );
}

export async function POST(request) {
  let payload;

  try {
    const body = await request.text();
    if (!body.trim()) {
      return invalidRequest("Request body is required.");
    }

    try {
      payload = JSON.parse(body);
    } catch {
      return invalidRequest("Request body must be valid JSON.");
    }
  } catch {
    return invalidRequest("Request body could not be read.");
  }

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return invalidRequest("Request body must be a JSON object.");
  }

  const { workload, errors } = validateEstimateWorkload(payload.workload);
  if (errors.length > 0) {
    return invalidRequest("Workload validation failed.", errors);
  }

  try {
    const recommendations = getRecommendations(workload);
    const costs = calculateMonthlyCosts(workload);
    const elasticity = simulateElasticity(workload);
    const calculationErrors = [
      ...recommendations.errors,
      ...costs.errors,
      ...elasticity.errors,
    ];

    if (calculationErrors.length > 0) {
      return invalidRequest("Workload could not be calculated.", calculationErrors);
    }

    return Response.json({
      success: true,
      recommendations: {
        service: {
          model: recommendations.service.model,
          reason: recommendations.service.reason,
          description: recommendations.service.description,
        },
        deployment: {
          model: recommendations.deployment.model,
          reason: recommendations.deployment.reason,
          description: recommendations.deployment.description,
          warning: recommendations.deployment.warning,
        },
      },
      costs: {
        options: costs.options.map((option) => ({
          id: option.id,
          name: option.name,
          capacityLabel: option.capacityLabel,
          computeCost: option.baseCost,
          computeCostLabel: option.baseCostLabel,
          storageCost: option.storageCost,
          transferCost: option.transferCost,
          totalMonthlyCost: option.totalCost,
          computeFormula: option.baseCostFormula,
          storageFormula: option.storageFormula,
          transferFormula: option.transferFormula,
        })),
      },
      elasticity: {
        peakTraffic: elasticity.peakTraffic,
        peakRequiredInstances: elasticity.peakRequiredInstances,
        breachHours: elasticity.breachHours,
        wastePercentage: elasticity.wastePercentage,
        fixedMonthlyCost: elasticity.fixedMonthlyCost,
        scaledMonthlyCost: elasticity.scaledMonthlyCost,
        monthlySavings: elasticity.monthlySavings,
        monthlySavingsPercentage: elasticity.monthlySavingsPercentage,
      },
      assumptions: {
        rateCard: "Fictional ABES Cloud",
        currency: "INR",
        monthDays: costs.monthDays,
        monthlyBillingHours: costs.billingHours,
        targetUtilisation: costs.targetUtilisation,
        storageRatePerGbPerMonth: costs.storageRate,
        dataTransferOutRatePerGb: costs.transferRate,
        reservedIaasDiscount: ABES_CLOUD_RATES.iaas.reservedDiscount,
        iaasTiers: ABES_CLOUD_RATES.iaas.tiers,
        paas: ABES_CLOUD_RATES.paas,
        saas: ABES_CLOUD_RATES.saas,
        onPremise: ABES_CLOUD_RATES.onPremise,
        elasticitySimulationHours: elasticity.simulationHours,
        scaleUpDelayHours: elasticity.scaleUpDelayHours,
        paasInstancesAddedPerHour: elasticity.paasInstancesAddedPerHour,
      },
    });
  } catch (error) {
    console.error("Estimate API calculation failed.", error);
    return Response.json(
      { success: false, error: "The estimate could not be calculated." },
      { status: 500 },
    );
  }
}
