import assert from "node:assert/strict";
import test from "node:test";
import { produce } from "./produce.mjs";

const repo = "miniaxolotl/grove-promotion-rehearsal";
const source = "a".repeat(40),
  tree = "b".repeat(40),
  head = "c".repeat(40);
const env = {
  GITHUB_REPOSITORY: repo,
  GITHUB_ACTIONS: "true",
  GITHUB_EVENT_NAME: "workflow_dispatch",
  GITHUB_REF: "refs/heads/development",
  GITHUB_REF_PROTECTED: "true",
  GITHUB_WORKFLOW_REF: `${repo}/.github/workflows/produce.yml@refs/heads/development`,
  GITHUB_RUN_ID: "123",
  GITHUB_SHA: source,
  CASE_KIND: "release",
  CASE_RESULT: "pass",
};
function fixture(options = {}) {
  const calls = [];
  let refReads = 0;
  const api = async (method, path, body) => {
    calls.push({ method, path, body });
    assert.ok(
      path.startsWith(`repos/${repo}/`),
      "all calls stay in the sandbox",
    );
    const local = path.slice(`repos/${repo}/`.length);
    if (local === "git/ref/heads/development") {
      refReads++;
      return {
        object: {
          sha:
            options.staleSource || (options.moveBase && refReads > 2)
              ? "d".repeat(40)
              : source,
        },
      };
    }
    if (local === `git/commits/${source}`) return { tree: { sha: tree } };
    if (local === "rules/branches/development")
      return options.noRules
        ? []
        : [
            { type: "pull_request" },
            {
              type: "required_status_checks",
              parameters: {
                required_status_checks: [
                  { context: "CI Gate", integration_id: 15368 },
                ],
              },
            },
          ];
    if (local === "git/trees") return { sha: tree };
    if (local === "git/commits") return { sha: head };
    if (local === "git/refs") {
      if (options.uncertain) throw new Error("Uncertain provider acceptance");
      return {};
    }
    if (local === "pulls") return { number: 1 };
    if (local === "pulls/1")
      return {
        number: 1,
        state: "open",
        user: { login: "github-actions[bot]" },
        base: { ref: "development", repo: { full_name: repo } },
        head: {
          ref: "release-please--branches--development--sandbox-123",
          sha: options.changedHead ? source : head,
          repo: { full_name: repo },
        },
      };
    if (local === "actions/workflows/ci.yml/dispatches") return {};
    throw new Error(`Unexpected call ${method} ${local}`);
  };
  return { api, calls };
}

test("producer creates one synthetic bot PR and one exact-head dispatch", async () => {
  const { api, calls } = fixture();
  const result = await produce(env, api);
  assert.equal(result.head, head);
  assert.equal(result.pr, 1);
  assert.equal(result.base, source);
  assert.equal(
    calls.filter((call) => call.path.endsWith("/dispatches")).length,
    1,
  );
  assert.deepEqual(calls.at(-1).body, {
    ref: "release-please--branches--development--sandbox-123",
    inputs: { expected_head: head, pr: "1" },
  });
  const write = calls.find((call) => call.path.endsWith("/git/trees"));
  assert.equal(write.body.base_tree, tree);
  assert.equal(write.body.tree.length, 1);
  assert.equal(write.body.tree[0].path, "fixture.json");
});
for (const [options, error] of [
  [{ staleSource: true }, /Source moved/],
  [{ noRules: true }, /Missing sandbox protections/],
])
  test(`producer rejects ${JSON.stringify(options)} before writes`, async () => {
    const { api, calls } = fixture(options);
    await assert.rejects(produce(env, api), error);
    assert.equal(calls.filter((call) => call.method !== "GET").length, 0);
  });
for (const [options, error] of [
  [{ changedHead: true }, /Stale or foreign sandbox PR/],
  [{ moveBase: true }, /Source moved/],
  [{ uncertain: true }, /Uncertain provider acceptance/],
])
  test(`producer never dispatches/retries uncertain or changed scope ${JSON.stringify(options)}`, async () => {
    const { api, calls } = fixture(options);
    await assert.rejects(produce(env, api), error);
    assert.equal(
      calls.filter((call) => call.path.endsWith("/dispatches")).length,
      0,
    );
    assert.ok(
      calls.filter((call) => call.path.endsWith("/git/refs")).length <= 1,
    );
  });
