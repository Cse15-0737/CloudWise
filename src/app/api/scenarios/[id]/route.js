import {
  deleteScenarioById,
  getDatabaseErrorResponse,
  getScenarioById,
  isValidScenarioId,
  logScenarioDatabaseError,
} from "../../../lib/scenarioDatabase";

export const runtime = "nodejs";

export async function GET(_request, context) {
  const { id } = await context.params;

  if (!isValidScenarioId(id)) {
    return Response.json({ error: "Invalid scenario ID." }, { status: 400 });
  }

  try {
    const scenario = await getScenarioById(id);
    if (!scenario) {
      return Response.json({ error: "Scenario not found." }, { status: 404 });
    }

    return Response.json({ scenario });
  } catch (error) {
    logScenarioDatabaseError("retrieve", error);
    const failure = getDatabaseErrorResponse(error);
    return Response.json(
      { error: failure.message },
      { status: failure.status },
    );
  }
}

export async function DELETE(_request, context) {
  const { id } = await context.params;

  if (!isValidScenarioId(id)) {
    return Response.json({ error: "Invalid scenario ID." }, { status: 400 });
  }

  try {
    const deleted = await deleteScenarioById(id);
    if (!deleted) {
      return Response.json({ error: "Scenario not found." }, { status: 404 });
    }

    return Response.json({ deleted: true });
  } catch (error) {
    logScenarioDatabaseError("delete", error);
    const failure = getDatabaseErrorResponse(error);
    return Response.json(
      { error: failure.message },
      { status: failure.status },
    );
  }
}
