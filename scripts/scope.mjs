const repository = "miniaxolotl/grove-promotion-rehearsal";

export function producerPlan(env) {
  if (
    env.GITHUB_REPOSITORY !== repository ||
    env.GITHUB_ACTIONS !== "true" ||
    env.GITHUB_EVENT_NAME !== "workflow_dispatch" ||
    env.GITHUB_REF !== "refs/heads/development" ||
    env.GITHUB_REF_PROTECTED !== "true" ||
    env.GITHUB_WORKFLOW_REF !==
      `${repository}/.github/workflows/produce.yml@refs/heads/development` ||
    !/^[1-9]\d{0,19}$/.test(env.GITHUB_RUN_ID ?? "") ||
    !["release", "promotion"].includes(env.CASE_KIND) ||
    !["pass", "fail"].includes(env.CASE_RESULT)
  )
    throw new Error("Invalid sandbox scope");
  return {
    repository,
    base: env.CASE_KIND === "release" ? "development" : "production",
    branch:
      env.CASE_KIND === "release"
        ? `release-please--branches--development--sandbox-${env.GITHUB_RUN_ID}`
        : `promote/production/sandbox-${env.GITHUB_RUN_ID}`,
    expected: env.CASE_RESULT,
  };
}

export function dispatchTarget(plan, pr, head) {
  if (
    !/^[a-f0-9]{40}$/.test(head ?? "") ||
    !Number.isSafeInteger(pr.number) ||
    pr.number < 1 ||
    pr.state !== "open" ||
    pr.user?.login !== "github-actions[bot]" ||
    pr.base?.repo?.full_name !== plan.repository ||
    pr.head?.repo?.full_name !== plan.repository ||
    pr.base?.ref !== plan.base ||
    pr.head?.ref !== plan.branch ||
    pr.head?.sha !== head
  )
    throw new Error("Stale or foreign sandbox PR");
  return {
    ref: plan.branch,
    inputs: { expected_head: head, pr: String(pr.number) },
  };
}
