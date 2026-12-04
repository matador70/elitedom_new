# Commercial frontend integration

This integrates the existing V2 storefront work (PR #2, 761c0d2), route groups (PR #19, 1e88e62) and architecture documentation (PR #18, 3f1745a), on top of main 14acb62. Retains the shared footer social channels from PR #27, the current checkout client/contract and all backend changes. The earlier preview-only branch contains an older screenshot workflow; the integrated V2 browser workflow supersedes it.

The source design file contains newer V5.1 frames (https://www.figma.com/design/Y5cUz1jDlXMHJfebMy3HWQ?node-id=45-2972). No V5.1 implementation commit or branch was found in the inspected GitHub repositories; this integration is **V2**, not a claim of V5.1 parity. Any unpushed local Codex work must be recovered separately before replacing this implementation. Demo catalogue and placeholder imagery are not commercial inventory. Merge and publish only after applicable checks pass.

Dependency-bot updates are intentionally separate from this design integration; do not import old security or backend files or blindly upgrade major dependencies.
