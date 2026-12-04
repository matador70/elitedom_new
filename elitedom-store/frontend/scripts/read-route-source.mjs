// Read the actual registered route modules for the existing source-contract checks.
const routeGroups = ["storefront","auth","account","business","admin"];

export function readRouteSource(read) {
  const entry = read("src/router.tsx");
  const modules = routeGroups.map((group) => {
    const name = group + "Routes";
    if (!entry.includes('import { ' + name + ' } from "@/routes/' + group + '";') || !entry.includes("..." + name + ",")) {
      throw new Error("Router contract: missing registration for " + name);
    }
    const source = read("src/routes/" + group + ".tsx");
    if (!source.includes("export const " + name + ": RouteObject[]")) {
      throw new Error("Router contract: missing route array " + name);
    }
    return source;
  });
  const positions = routeGroups.map((group) => entry.indexOf("..." + group + "Routes,"));
  if (positions.some((position, index) => index > 0 && position <= positions[index - 1])) {
    throw new Error("Router contract: route registration order changed");
  }
  return [...modules, entry].join("\n");
}
