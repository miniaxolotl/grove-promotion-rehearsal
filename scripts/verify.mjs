import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const head = git("rev-parse", "HEAD");
const tree = git("rev-parse", "HEAD^{tree}");
console.log(
  JSON.stringify({
    event: process.env.GITHUB_EVENT_NAME,
    sha: process.env.GITHUB_SHA,
    ref: process.env.GITHUB_REF,
    head,
    tree,
    actor: process.env.GITHUB_ACTOR,
    run: process.env.GITHUB_RUN_ID,
    attempt: process.env.GITHUB_RUN_ATTEMPT,
    expectedHead: process.env.EXPECTED_HEAD || null,
  }),
);
if (process.env.EXPECTED_HEAD)
  assert.equal(head, process.env.EXPECTED_HEAD, "Dispatch source changed");
const fixture = JSON.parse(readFileSync("fixture.json", "utf8"));
assert.equal(fixture.expected, "pass", "Intentional synthetic CI failure");
