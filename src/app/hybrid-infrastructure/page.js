import HybridInfrastructureView from "../components/HybridInfrastructureView";

export default function HybridInfrastructurePage() {
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="page-kicker">CloudWise / Cost planning</p>
          <h1>Hybrid Infrastructure Planner</h1>
          <p className="page-description">
            Split the existing IaaS instance-hours between reserved and
            on-demand pricing, then compare the mixed estimate with both
            alternatives.
          </p>
        </div>
      </div>
      <HybridInfrastructureView />
    </>
  );
}
