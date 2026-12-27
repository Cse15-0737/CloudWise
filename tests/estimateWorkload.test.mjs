import assert from "node:assert/strict";
import test from "node:test";
import { validateEstimateWorkload } from "../src/app/lib/estimateWorkload.js";

function validWorkload(overrides = {}) {
  return {
    expectedUsers: 250,
    hourlyTraffic: Array(24).fill(10),
    storageGb: 25,
    monthlyTransferGb: 60,
    osControl: false,
    campusData: false,
    softwareType: "custom-application",
    deploymentScope: "general-public",
    ...overrides,
  };
}

test("valid workload is normalized for the existing recommendation and cost functions", () => {
  const result = validateEstimateWorkload(validWorkload());

  assert.deepEqual(result.errors, []);
  assert.equal(result.workload.expectedUsers, 250);
  assert.equal(result.workload.osControl, "No");
  assert.equal(result.workload.campusData, "No");
  assert.equal(result.workload.hourlyTraffic.length, 24);
});

test("numeric strings from the existing workload form remain accepted", () => {
  const result = validateEstimateWorkload(
    validWorkload({
      expectedUsers: "250",
      hourlyTraffic: Array(24).fill("12.5"),
      storageGb: "25",
      monthlyTransferGb: "60",
    }),
  );

  assert.deepEqual(result.errors, []);
  assert.equal(result.workload.hourlyTraffic[0], 12.5);
});

test("missing and invalid required inputs identify their fields", () => {
  const result = validateEstimateWorkload({});

  assert.ok(result.errors.some((error) => error.includes("expectedUsers")));
  assert.ok(result.errors.some((error) => error.includes("hourlyTraffic")));
  assert.ok(result.errors.some((error) => error.includes("storageGb")));
  assert.ok(result.errors.some((error) => error.includes("osControl")));
  assert.ok(result.errors.some((error) => error.includes("campusData")));
  assert.ok(result.errors.some((error) => error.includes("softwareType")));
  assert.ok(result.errors.some((error) => error.includes("deploymentScope")));
});

test("traffic values, limits, and boolean types are validated", () => {
  const traffic = Array(24).fill(10);
  traffic[3] = -1;
  const result = validateEstimateWorkload(
    validWorkload({
      hourlyTraffic: traffic,
      osControl: "No",
      storageGb: -2,
      monthlyTransferGb: "invalid",
    }),
  );

  assert.ok(result.errors.some((error) => error.includes("hourlyTraffic[3]")));
  assert.ok(result.errors.some((error) => error.includes("osControl")));
  assert.ok(result.errors.some((error) => error.includes("storageGb")));
  assert.ok(result.errors.some((error) => error.includes("monthlyTransferGb")));
});

test("traffic must have exactly 24 values", () => {
  for (const traffic of [Array(23).fill(0), Array(25).fill(0)]) {
    const result = validateEstimateWorkload(validWorkload({ hourlyTraffic: traffic }));
    assert.ok(result.errors.some((error) => error.includes("exactly 24")));
  }
});
