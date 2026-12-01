# Grove CI event rehearsal

Public, synthetic fixtures for qualifying generated pull-request CI behavior.
**No production credentials, application data, publication or deployment.**

The repository tests GitHub's native PR approval behavior, explicit workflow
dispatch and required-check association using the workflow's own GITHUB_TOKEN.
It is not an implementation of Grove's application or its complete release policy.

## Safety and scope

- The producer runs manually from protected `development` with job-scoped writes.
- Only this exact repository and fixed synthetic branch families are writable.
- `CI Gate` is required from GitHub Actions, with no bypass actors. Synthetic
  `production` permits merge commits only. Conversations must be resolved.
- `No-write Deploy` only records a production-branch push; it has no provider or
  environment credentials and cannot deploy anything.
- Native, dispatch and push runs remain distinct evidence. A matching commit SHA
  does not establish a matching PR merge tree, source policy or native approval.
- No production deduplication or new App/PAT identity is authorized by these tests.

Run local contracts with Node 24:

```sh
node --test
```

The producer's two cases are a release-like PR into `development` and a frozen
promotion-like PR into synthetic `production`. Each has a controlled pass/fail
fixture. Inspect and record any approval-required native run before approving it.
Never describe operator approval or an operator-authored merge as bot automation.

Results and exact qualification limits will be recorded after hosted observation.

An operator-authored control PR checks ordinary event registration separately
from workflow-token PR creation. It is not evidence of bot-authored event behavior.

`Pending queue rehearsal` tests GitHub's native `queue: max` with a bounded,
no-write 40-second job. Burst runs must all finish without overlap or pending-run
replacement. Failure and retry are separate run-attempt evidence; this does not
qualify publication, deployment or generated-PR deduplication.
