import { checkDatabaseConnection } from "../lib/scenarioDatabase";

export const runtime = "nodejs";

const metadata = {
  "roll-no": "2500320100312",
  problem: "Problem No. 2 - CloudWise",
  commit:
    process.env.VERCEL_GIT_COMMIT_SHA ?? process.env.GITHUB_SHA ?? null,
};

export async function GET() {
  try {
    await checkDatabaseConnection();
    return Response.json({ status: "healthy", ...metadata });
  } catch {
    return Response.json({ status: "unhealthy", ...metadata }, { status: 503 });
  }
}
