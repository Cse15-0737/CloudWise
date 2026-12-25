import WorkloadConfigurationForm from "../components/WorkloadConfigurationForm";

export default function WorkloadConfigurationPage() {
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="page-kicker">CloudWise / Workspace</p>
          <h1>Workload Configuration</h1>
          <p className="page-description">
            Describe expected demand and infrastructure constraints. These
            inputs guide recommendations and simulated cost estimates.
          </p>
        </div>
      </div>
      <WorkloadConfigurationForm />
    </>
  );
}
