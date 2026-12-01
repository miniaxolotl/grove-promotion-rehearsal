import { producerPlan, dispatchTarget } from "./scope.mjs";

export async function produce(env, api) {
  const plan = producerPlan(env);
  const prefix = `repos/${plan.repository}/`;
  const request = (method, path, body) => api(method, prefix + path, body);
  const readRef = async (branch) => {
    const result = await request("GET", `git/ref/heads/${branch}`);
    if (!/^[a-f0-9]{40}$/.test(result.object?.sha ?? ""))
      throw new Error("Invalid source ref");
    return result.object.sha;
  };
  if (
    !/^[a-f0-9]{40}$/.test(env.GITHUB_SHA ?? "") ||
    (await readRef("development")) !== env.GITHUB_SHA
  )
    throw new Error("Source moved");
  const base = await readRef(plan.base);
  const rules = await request("GET", `rules/branches/${plan.base}`);
  if (
    !Array.isArray(rules) ||
    !rules.some((rule) => rule.type === "pull_request") ||
    !rules.some(
      (rule) =>
        rule.type === "required_status_checks" &&
        rule.parameters?.required_status_checks?.some(
          (check) =>
            check.context === "CI Gate" && check.integration_id === 15368,
        ),
    )
  )
    throw new Error("Missing sandbox protections");
  const commit = await request("GET", `git/commits/${base}`);
  const tree = await request("POST", "git/trees", {
    base_tree: commit.tree.sha,
    tree: [
      {
        path: "fixture.json",
        mode: "100644",
        type: "blob",
        content:
          JSON.stringify({ scenario: plan.branch, expected: plan.expected }) +
          "\n",
      },
    ],
  });
  const created = await request("POST", "git/commits", {
    message: `test: synthetic ${plan.expected} ${plan.branch}`,
    tree: tree.sha,
    parents: [base],
  });
  if (!/^[a-f0-9]{40}$/.test(created.sha ?? ""))
    throw new Error("Invalid created commit");
  await request("POST", "git/refs", {
    ref: `refs/heads/${plan.branch}`,
    sha: created.sha,
  });
  const opened = await request("POST", "pulls", {
    title: `test: ${plan.base} ${plan.expected} event qualification`,
    head: plan.branch,
    base: plan.base,
    body: "Synthetic, sandbox-only workflow-token PR. No application data, publication or deployment. Native approval and explicit dispatch are measured separately.",
  });
  if (!Number.isSafeInteger(opened.number) || opened.number < 1)
    throw new Error("Invalid created PR");
  const current = await request("GET", `pulls/${opened.number}`);
  const target = dispatchTarget(plan, current, created.sha);
  if (
    (await readRef("development")) !== env.GITHUB_SHA ||
    (await readRef(plan.base)) !== base
  )
    throw new Error("Source moved");
  await request("POST", "actions/workflows/ci.yml/dispatches", target);
  return {
    pr: opened.number,
    head: created.sha,
    tree: tree.sha,
    base,
    toolSource: env.GITHUB_SHA,
    branch: plan.branch,
    expected: plan.expected,
  };
}
