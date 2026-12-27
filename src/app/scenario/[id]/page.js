import { notFound } from "next/navigation";
import ScenarioDetailView from "../../components/ScenarioDetailView";
import {
  getDatabaseErrorResponse,
  getScenarioById,
  isValidScenarioId,
  logScenarioDatabaseError,
} from "../../lib/scenarioDatabase";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function ScenarioPage({ params }) {
  const { id } = await params;

  if (!isValidScenarioId(id)) {
    notFound();
  }

  let scenario;
  try {
    scenario = await getScenarioById(id);
  } catch (error) {
    logScenarioDatabaseError("page retrieval", error);
    const failure = getDatabaseErrorResponse(error);

    return (
      <>
        <div className="page-heading">
          <div>
            <p className="page-kicker">CloudWise / Saved scenario</p>
            <h1>Scenario unavailable</h1>
          </div>
        </div>
        <section className="recommendation-message" role="alert">
          <h2>The saved scenario could not be loaded</h2>
          <p>{failure.message}</p>
        </section>
      </>
    );
  }

  if (!scenario) {
    notFound();
  }

  return <ScenarioDetailView scenario={scenario} />;
}
