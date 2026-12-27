import {
  getAllScenarios,
  getDatabaseErrorResponse,
  logScenarioDatabaseError,
  saveScenario,
  ScenarioValidationError,
} from "../../lib/scenarioDatabase";

export const runtime = "nodejs";

export async function GET() {
  try {
    const scenarios = await getAllScenarios();
    return Response.json({ scenarios });
  } catch (error) {
    logScenarioDatabaseError("list", error);
    const failure = getDatabaseErrorResponse(error);
    return Response.json(
      { error: failure.message },
      { status: failure.status },
    );
  }
}

export async function POST(request) {
  let payload;

  try {
    payload = await request.json();
  } catch {
    return Response.json(
      { error: "Request body must be valid JSON." },
      { status: 400 },
    );
  }

  try {
    const scenario = await saveScenario(payload?.name, payload?.workload);
    return Response.json({ scenario }, { status: 201 });
  } catch (error) {
    if (error instanceof ScenarioValidationError) {
      return Response.json({ error: error.message }, { status: 400 });
    }

    logScenarioDatabaseError("save", error);
    const failure = getDatabaseErrorResponse(error);
    return Response.json(
      { error: failure.message },
      { status: failure.status },
    );
  }
}
