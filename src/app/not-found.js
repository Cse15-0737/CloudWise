import Link from "next/link";

export default function NotFound() {
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="page-kicker">CloudWise / Not found</p>
          <h1>Scenario not found</h1>
          <p className="page-description">
            This scenario ID is invalid or the saved record no longer exists.
          </p>
        </div>
      </div>
      <Link
        className="form-button form-button-primary"
        href="/saved-scenarios"
      >
        Return to Saved Scenarios
      </Link>
    </>
  );
}
