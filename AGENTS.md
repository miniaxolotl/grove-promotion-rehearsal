# Synthetic CI rehearsal only

This repository has no application, package publication, deployment or production
credentials. Never add them. Keep fixtures public-safe and actions SHA-pinned.
Use Node 24 built-ins; run `node --test` and workflow lint before publishing.

Only `miniaxolotl/grove-promotion-rehearsal` may receive test writes. Generated PR
experiments use the workflow job's GITHUB_TOKEN, not the operator's CLI identity.
Operator approvals are explicit test interactions and must be recorded as such.
Never bypass required checks or weaken protections to make an experiment pass.
Keep raw receipts/plans outside Git. Grove source/settings remain read-only.
