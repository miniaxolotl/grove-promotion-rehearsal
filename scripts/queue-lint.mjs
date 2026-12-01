import { spawnSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import process from "node:process";

// Same narrow actionlint 1.7.12 compatibility boundary as the Grove proposal.
for (const name of readdirSync(".github/workflows").sort()) {
  if (!/\.ya?ml$/.test(name)) continue;
  const file = `.github/workflows/${name}`;
  const input = readFileSync(file, "utf8").replace(
    /^concurrency:\n  group: (production-release|release-please-development)\n  cancel-in-progress: false\n  queue: max\n(?=\S)/gm,
    (_, group) =>
      `concurrency:\n  group: ${group}\n  cancel-in-progress: false\n\n`,
  );
  const result = spawnSync(process.argv[2], ["-stdin-filename", file, "-"], {
    input,
    encoding: "utf8",
    stdio: ["pipe", "inherit", "inherit"],
  });
  if (result.status !== 0 || result.error || result.signal)
    process.exit(result.status || 1);
}
