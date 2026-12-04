import { hasApprovedStorePolicies, storePolicies } from "../src/lib/store-policies.ts";
if (!hasApprovedStorePolicies(storePolicies)) {
  console.error("BLOCKED: approved bilingual policies, effective date and official support contacts are required.");
  process.exitCode = 1;
} else {
  console.log("Policy configuration complete. Owner approval and external integration evidence are still required.");
}
