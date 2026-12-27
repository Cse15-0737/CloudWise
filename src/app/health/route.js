import { checkDatabaseConnection } from "../lib/scenarioDatabase";

export const runtime = "nodejs";

export async function GET() {
  try {
    await checkDatabaseConnection();
    return Response.json({ status: "healthy" });
  } catch {
    return Response.json({ status: "unhealthy" }, { status: 503 });
  }
}
