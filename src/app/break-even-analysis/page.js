import BreakEvenAnalysisView from "../components/BreakEvenAnalysisView";

export default function BreakEvenAnalysisPage() {
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="page-kicker">CloudWise / Cost planning</p>
          <h1>On-Premise Break-Even</h1>
          <p className="page-description">
            Compare upfront hardware investment and monthly running costs with
            an existing cloud estimate over a clear projection horizon.
          </p>
        </div>
      </div>
      <BreakEvenAnalysisView />
    </>
  );
}
