import assert from "node:assert/strict";
import test from "node:test";
import { producerPlan, dispatchTarget } from "./scope.mjs";

const repository = "miniaxolotl/grove-promotion-rehearsal";
const env = {
  GITHUB_REPOSITORY: repository,
  GITHUB_ACTIONS: "true",
  GITHUB_EVENT_NAME: "workflow_dispatch",
  GITHUB_REF: "refs/heads/development",
  GITHUB_REF_PROTECTED: "true",
  GITHUB_WORKFLOW_REF: `${repository}/.github/workflows/produce.yml@refs/heads/development`,
  GITHUB_RUN_ID: "123",
  CASE_KIND: "release",
  CASE_RESULT: "pass",
};

for (const patch of [
  { GITHUB_REPOSITORY: "miniaxolotl/grove" },
  { GITHUB_ACTIONS: "false" },
  { GITHUB_EVENT_NAME: "pull_request" },
  { GITHUB_REF: "refs/heads/production" },
  { GITHUB_REF_PROTECTED: "false" },
  {
    GITHUB_WORKFLOW_REF: `${repository}/.github/workflows/produce.yml@refs/heads/other`,
  },
  { GITHUB_RUN_ID: "123/../../unsafe" },
  { CASE_KIND: "other" },
  { CASE_RESULT: "maybe" },
])
  test(`producer rejects ${JSON.stringify(patch)} before effects`, () => {
    assert.throws(
      () => producerPlan({ ...env, ...patch }),
      /Invalid sandbox scope/,
    );
  });

test("producer plans only the two fixed synthetic branch families", () => {
  assert.deepEqual(producerPlan(env), {
    repository,
    base: "development",
    branch: "release-please--branches--development--sandbox-123",
    expected: "pass",
  });
  assert.deepEqual(
    producerPlan({ ...env, CASE_KIND: "promotion", CASE_RESULT: "fail" }),
    {
      repository,
      base: "production",
      branch: "promote/production/sandbox-123",
      expected: "fail",
    },
  );
});

const head = "a".repeat(40);
const pr = {
  number: 7,
  state: "open",
  user: { login: "github-actions[bot]" },
  base: { ref: "development", repo: { full_name: repository } },
  head: {
    ref: "release-please--branches--development--sandbox-123",
    sha: head,
    repo: { full_name: repository },
  },
};
test("dispatch binds the freshly read bot PR to its exact head and planned scope", () => {
  assert.deepEqual(dispatchTarget(producerPlan(env), pr, head), {
    ref: pr.head.ref,
    inputs: { expected_head: head, pr: "7" },
  });
});
for (const patch of [
  { state: "closed" },
  { number: -1 },
  { user: { login: "operator" } },
  { base: { ...pr.base, ref: "production" } },
  { head: { ...pr.head, sha: "b".repeat(40) } },
  { head: { ...pr.head, ref: "other" } },
  { head: { ...pr.head, repo: { full_name: "miniaxolotl/grove" } } },
])
  test(`dispatch rejects changed or foreign PR ${JSON.stringify(patch)}`, () => {
    assert.throws(
      () => dispatchTarget(producerPlan(env), { ...pr, ...patch }, head),
      /Stale or foreign sandbox PR/,
    );
  });
