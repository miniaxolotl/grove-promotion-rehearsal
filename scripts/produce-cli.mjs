import { produce } from "./produce.mjs";
import { producerPlan } from "./scope.mjs";

const plan = producerPlan(process.env);
if (!process.env.GH_TOKEN) throw new Error("Missing workflow token");
const api = async (method, path, body) => {
  if (!path.startsWith(`repos/${plan.repository}/`))
    throw new Error("Foreign API scope");
  // A timed-out write is uncertain: never automatically repeat it.
  const response = await fetch(`https://api.github.com/${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${process.env.GH_TOKEN}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "Content-Type": "application/json",
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok)
    throw new Error(
      `Sandbox API ${method} ${path}: ${response.status}; reconcile before retry`,
    );
  const result = response.status === 204 ? null : await response.json();
  if (method !== "GET")
    console.log(
      JSON.stringify({
        method,
        path,
        number: result?.number,
        sha: result?.sha,
        accepted: response.status,
      }),
    );
  return result;
};
const result = await produce(process.env, api);
console.log(JSON.stringify(result));
if (process.env.GITHUB_STEP_SUMMARY) {
  const { appendFile } = await import("node:fs/promises");
  await appendFile(
    process.env.GITHUB_STEP_SUMMARY,
    `\nSynthetic experiment receipt:\n\n\`\`\`json\n${JSON.stringify(result, null, 2)}\n\`\`\`\n`,
  );
}
