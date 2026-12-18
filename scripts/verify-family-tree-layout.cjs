const assert = require("node:assert/strict");

async function main() {
  const { getTreeLayout, getTreeParentRoutes } = await import("../src/features/family-tree/utils/familyTree.js");
  const member = (id, name, generation, parentIds = [], spouseIds = []) => ({
    id, name, generation, parentIds, spouseIds,
  });

  const couple = [
    member("left-parent", "Left Parent", 0),
    member("right-parent", "Right Parent", 0),
    member("anna", "Anna", 1, ["left-parent"], ["zoey"]),
    member("bria", "Bria", 1, ["left-parent"]),
    member("xena", "Xena", 1, ["right-parent"]),
    member("zoey", "Zoey", 1, ["right-parent"], ["anna"]),
  ];
  const coupleLayout = getTreeLayout(couple);
  assert(Math.abs(coupleLayout.positions.get("anna").x - coupleLayout.positions.get("zoey").x) <= 230,
    "The final ordering must keep partners together");

  const pairLayout = getTreeLayout([
    member("first", "First", 0), member("second", "Second", 0),
    ...Array.from({ length: 8 }, (_, index) => member(`lower-${index}`, `Lower ${index}`, 1)),
  ]);
  const pairX = [pairLayout.positions.get("first").x, pairLayout.positions.get("second").x].sort((a, b) => a - b);
  assert(pairX[1] - pairX[0] <= 230, "A two-person row should not span the canvas");
  assert.equal((pairX[0] + pairX[1]) / 2, pairLayout.width / 2);

  const family = [
    member("mother", "Mother", 0, [], ["father"]),
    member("father", "Father", 0, [], ["mother"]),
    member("daughter", "Daughter", 1, ["mother", "father"]),
    member("son", "Son", 1, ["mother", "father"]),
  ];
  const { positions } = getTreeLayout(family);
  const allRoutes = getTreeParentRoutes(family, positions);
  const parentRoutes = allRoutes.filter(({ key }) => key.includes(":parent:"));
  assert.equal(parentRoutes.length, 2);
  assert(parentRoutes.every(({ path }) => !path.includes(" L ")), "Parent lines must have right-angle segments");

  const junction = (routes) => routes.find(({ key }) => key.includes(":junction"));
  const junctionX = (route) => Number(route.path.match(/^M ([\d.]+)/)?.[1]);
  const focusedParent = getTreeParentRoutes(family, positions, "mother");
  const focusedChild = getTreeParentRoutes(family, positions, "daughter");
  assert.equal(junctionX(junction(focusedParent)), junctionX(junction(allRoutes)),
    "Focusing a parent must not move the shared junction");
  assert.equal(junctionX(junction(focusedChild)), junctionX(junction(allRoutes)),
    "Focusing a child must not move the shared junction");
  assert.equal(focusedParent.filter(({ key }) => key.includes(":parent:")).length, 1);
  assert.equal(focusedChild.filter(({ key }) => key.includes(":child:")).length, 1);
  assert.equal(focusedParent.find(({ key }) => key.includes(":parent:mother")).path,
    allRoutes.find(({ key }) => key.includes(":parent:mother")).path);

  console.log("Family tree layout checks passed");
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
