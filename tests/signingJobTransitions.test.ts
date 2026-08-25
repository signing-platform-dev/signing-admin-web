import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  createAdminStatusRequest,
  getLegalAdminTransitions,
  isKnownSigningJobStatus,
  isTerminalSigningJobStatus,
  type AdminSigningJobTransition,
} from "../src/utils/signingJobTransitions.js";

test("admin actions follow the cloud forward-only transition matrix", () => {
  assert.deepEqual([...getLegalAdminTransitions("Pending")], [
    "InProgress",
    "Failed",
    "Cancelled",
  ]);
  assert.deepEqual([...getLegalAdminTransitions("InProgress")], [
    "Failed",
    "Cancelled",
  ]);

  for (const terminal of ["Completed", "Failed", "Cancelled"]) {
    assert.equal(isTerminalSigningJobStatus(terminal), true);
    assert.deepEqual([...getLegalAdminTransitions(terminal)], []);
  }

  assert.equal(isKnownSigningJobStatus("Unexpected"), false);
  assert.deepEqual([...getLegalAdminTransitions("Unexpected")], []);
});

test("generic admin request builder rejects completion and requires a reason", () => {
  assert.throws(
    () =>
      createAdminStatusRequest(
        "Completed" as AdminSigningJobTransition,
        null
      ),
    /does not permit/
  );
  assert.throws(
    () => createAdminStatusRequest("Failed", "   "),
    /failure reason is required/i
  );

  assert.deepEqual(
    createAdminStatusRequest("Failed", "  operator verified failure  "),
    {
      status: "Failed",
      failureReason: "operator verified failure",
    }
  );
  assert.deepEqual(createAdminStatusRequest("Cancelled"), {
    status: "Cancelled",
    failureReason: null,
  });
});

test("generic status payload cannot contain signed evidence", () => {
  const payload = createAdminStatusRequest("InProgress");
  assert.deepEqual(Object.keys(payload).sort(), ["failureReason", "status"]);
  assert.equal("signedFileName" in payload, false);
  assert.equal("signedPdfBytes" in payload, false);
});

test("details page keeps completion out and handles 409 by refresh", () => {
  const page = readFileSync(
    path.join(process.cwd(), "src/pages/SigningJobDetailsPage.tsx"),
    "utf8"
  );
  const api = readFileSync(
    path.join(process.cwd(), "src/api/apiClient.ts"),
    "utf8"
  );

  assert.doesNotMatch(page, /changeStatus\(\s*["']Completed["']/);
  assert.doesNotMatch(page, /Mark\s+Completed/i);
  assert.doesNotMatch(page, /Mark\s+Pending/i);
  assert.match(page, /getLegalAdminTransitions\(job\.status\)/);
  assert.match(page, /isApiRequestError\(err\)\s*&&\s*err\.status\s*===\s*409/);
  assert.match(page, /refreshAfterConflict/);
  assert.match(api, /AdminSigningJobStatusRequest/);
});
