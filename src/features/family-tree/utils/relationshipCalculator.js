const FEMALE_IDS = new Set([
  "mariam",
  "amina",
  "nila",
  "tara",
  "hasan-grandmother",
  "samira",
  "rina",
  "sadia",
  "fatema",
]);

const MALE_IDS = new Set([
  "jalal",
  "rafiq",
  "sami",
  "hasan-grandfather",
  "imran",
  "karim",
  "rahim",
]);

const FEMALE_ROLE_KEYS = new Set([
  "mother", "grandmother", "daughter", "sister", "aunt", "maternalGrandmother", "paternalGrandmother",
  "greatGrandmother", "granddaughter", "maternalAunt", "paternalAunt", "niece", "motherInLaw",
  "daughterInLaw", "chachi", "mami", "stepMother", "stepDaughter",
]);
const MALE_ROLE_KEYS = new Set([
  "father", "grandfather", "son", "brother", "uncle", "maternalGrandfather", "paternalGrandfather",
  "greatGrandfather", "grandson", "maternalUncle", "paternalUncle", "nephew", "fatherInLaw",
  "sonInLaw", "fupa", "khalu", "stepFather", "stepSon",
]);

const FEMALE_FIRST_NAMES = new Set([
  "mariam", "amina", "nila", "tara", "salma", "samira", "rina", "sadia", "fatema", "fatima",
  "ayesha", "aysha", "khairunnesa", "rukhsana", "sufia", "nusrat", "tasnim", "farhana", "nadia",
  "rehana", "nasrin", "shirin", "sabina", "lubna", "mehnaz", "lamia", "anika", "tania", "munni",
  "maliha", "sumaiya", "farzana", "jannat", "sanjida", "tahmina", "tasmia", "sneha",
  "begum", "khatun", "akter", "akhtar", "jahan", "sultana",
  "সাদিয়া", "সাদিয়া", "নুসরাত", "সামিরা", "ফাতেমা", "সালমা", "নাসরিন", "মালিহা", "সুমাইয়া", "সুমাইয়া",
]);

const MALE_FIRST_NAMES = new Set([
  "jalal", "rafiq", "sami", "karim", "imran", "rahim", "kamal", "jamal", "hasan", "hossain",
  "ahmed", "ahsan", "faizur", "ajimuddin", "abul", "nuhash", "tariq", "farhan", "tanvir", "ariful",
  "mahmud", "rashid", "kabir", "saiful", "nazmul", "shafiq", "habib", "nayeem", "shakib", "plabon",
  "mehedi", "mehdi", "mehedy", "rakib", "rafsun", "rafsan", "rafiqul", "arif", "rahat", "rifat",
  "sabbir", "fahim", "faisal", "sajid", "asif", "shuvo", "তানভীর", "তানভির", "মেহেদী", "মেহেদি",
  "রাকিব", "রাফসান", "রাফসুন", "রফিকুল", "রাফিকুল", "আরিফ", "সাব্বির",
]);

export function inferGender(member) {
  if (!member) return null;
  if (member.gender === "female" || member.gender === "male") return member.gender;
  if (FEMALE_ROLE_KEYS.has(member.roleKey)) return "female";
  if (MALE_ROLE_KEYS.has(member.roleKey)) return "male";
  if (FEMALE_IDS.has(member.id)) return "female";
  if (MALE_IDS.has(member.id)) return "male";

  const tokens = String(member.name || "")
    .toLowerCase()
    .split(/[\s\-.,]+/)
    .filter(Boolean);
  for (const token of tokens) {
    if (FEMALE_FIRST_NAMES.has(token)) return "female";
    if (MALE_FIRST_NAMES.has(token)) return "male";
  }
  return null;
}

function buildAdjacency(members, includeOther = false) {
  const map = new Map(members.map((m) => [m.id, []]));
  const seen = new Map(members.map((m) => [m.id, new Map()]));
  const addEdge = (from, to, dir) => {
    if (!from || !to || from === to || !map.has(from) || !map.has(to)) return;
    const byTarget = seen.get(from);
    let directions = byTarget.get(to);
    if (!directions) {
      directions = new Set();
      byTarget.set(to, directions);
    }
    if (directions.has(dir)) return;
    directions.add(dir);
    map.get(from).push({ to, dir });
  };

  for (const member of members) {
    for (const parentId of member.parentIds || []) {
      addEdge(member.id, parentId, "up");
      addEdge(parentId, member.id, "down");
    }
    for (const spouseId of member.spouseIds || []) {
      addEdge(member.id, spouseId, "partner");
      addEdge(spouseId, member.id, "partner");
    }
    if (includeOther) {
      for (const link of member.relationLinks || []) {
        if (!link?.memberId) continue;
        addEdge(member.id, link.memberId, "other");
        addEdge(link.memberId, member.id, "other");
      }
    }
  }
  return map;
}

function shortestPath(fromId, toId, members, includeOther = false) {
  if (!fromId || !toId) return null;
  if (fromId === toId) return [{ id: fromId, dir: null }];
  const adj = buildAdjacency(members, includeOther);
  if (!adj.has(fromId) || !adj.has(toId)) return null;

  const parentMap = new Map([[fromId, null]]);
  const queue = [fromId];
  let head = 0;

  while (head < queue.length) {
    const currentId = queue[head++];
    const neighbors = adj.get(currentId) || [];
    for (const edge of neighbors) {
      if (parentMap.has(edge.to)) continue;
      parentMap.set(edge.to, { id: currentId, dir: edge.dir });
      if (edge.to === toId) {
        const path = [];
        let id = toId;
        while (id !== fromId) {
          const parent = parentMap.get(id);
          path.push({ id, dir: parent.dir });
          id = parent.id;
        }
        path.push({ id: fromId, dir: null });
        return path.reverse();
      }
      queue.push(edge.to);
    }
  }
  return null;
}

function traverseKinship(adjacency, fromId, includeOther) {
  const previous = new Map([[fromId, null]]);
  const queue = [fromId];
  for (let index = 0; index < queue.length; index++) {
    const currentId = queue[index];
    for (const edge of adjacency.get(currentId) || []) {
      if ((!includeOther && edge.dir === "other") || previous.has(edge.to)) continue;
      previous.set(edge.to, { id: currentId, dir: edge.dir });
      queue.push(edge.to);
    }
  }
  return previous;
}

// Resolve every card label from one adjacency graph and at most two traversals.
// Primary kinship paths take precedence over paths through reported links.
export function buildRoleKeyMap(selfId, members = []) {
  const roleKeys = new Map(members.map((member) => [member.id, member.roleKey || "relative"]));
  if (!selfId || !roleKeys.has(selfId)) return roleKeys;

  const memberById = new Map(members.map((member) => [member.id, member]));
  const adjacency = buildAdjacency(members, true);
  const primary = traverseKinship(adjacency, selfId, false);
  const withOther = primary.size === members.length ? primary : traverseKinship(adjacency, selfId, true);
  roleKeys.set(selfId, "self");

  for (const member of members) {
    if (member.id === selfId) continue;
    const previous = primary.has(member.id) ? primary : withOther;
    if (!previous.has(member.id)) continue;
    const path = [];
    let currentId = member.id;
    while (currentId !== selfId && path.length < 4) {
      const step = previous.get(currentId);
      path.push({ id: currentId, dir: step.dir });
      currentId = step.id;
    }
    if (currentId !== selfId) {
      roleKeys.set(member.id, "extendedRelative");
      continue;
    }
    path.push({ id: selfId, dir: null });
    const roleKey = classifyKinship(path.reverse(), memberById).roleKey;
    if (roleKey && roleKey !== "relative") roleKeys.set(member.id, roleKey);
  }
  return roleKeys;
}

function classifyKinship(path, memberById) {
  if (!path || path.length === 0) {
    return { roleKey: "relative", lineage: "unconnected" };
  }
  if (path.length === 1) {
    return { roleKey: "self", lineage: "self" };
  }

  const dirs = path.slice(1).map((step) => step.dir);
  const sig = dirs.join(">");
  const target = memberById.get(path[path.length - 1].id);
  const targetGender = inferGender(target);

  // 1-step relationships
  if (sig === "up") {
    return {
      roleKey: targetGender === "female" ? "mother" : targetGender === "male" ? "father" : "parent",
      lineage: targetGender === "female" ? "maternal" : targetGender === "male" ? "paternal" : "direct",
    };
  }
  if (sig === "down") {
    return {
      roleKey: targetGender === "female" ? "daughter" : targetGender === "male" ? "son" : "child",
      lineage: "direct",
    };
  }
  if (sig === "partner") {
    return { roleKey: "partner", lineage: "direct" };
  }

  // 2-step relationships
  if (sig === "up>up") {
    const parent = memberById.get(path[1].id);
    const parentGender = inferGender(parent);
    if (parentGender === "female") {
      return {
        roleKey:
          targetGender === "female"
            ? "maternalGrandmother"
            : targetGender === "male"
              ? "maternalGrandfather"
              : "maternalGrandparent",
        lineage: "maternal",
      };
    }
    if (parentGender === "male") {
      return {
        roleKey:
          targetGender === "female"
            ? "paternalGrandmother"
            : targetGender === "male"
              ? "paternalGrandfather"
              : "paternalGrandparent",
        lineage: "paternal",
      };
    }
    return {
      roleKey: targetGender === "female" ? "grandmother" : targetGender === "male" ? "grandfather" : "grandparent",
      lineage: "direct",
    };
  }

  if (sig === "up>down") {
    return {
      roleKey: targetGender === "female" ? "sister" : targetGender === "male" ? "brother" : "sibling",
      lineage: "direct",
    };
  }

  if (sig === "down>down") {
    return {
      roleKey: targetGender === "female" ? "granddaughter" : targetGender === "male" ? "grandson" : "grandchild",
      lineage: "direct",
    };
  }

  if (sig === "partner>up") {
    return {
      roleKey: targetGender === "female" ? "motherInLaw" : targetGender === "male" ? "fatherInLaw" : "parentInLaw",
      lineage: "inLaw",
    };
  }

  if (sig === "down>partner") {
    return {
      roleKey: targetGender === "female" ? "daughterInLaw" : targetGender === "male" ? "sonInLaw" : "childInLaw",
      lineage: "inLaw",
    };
  }

  if (sig === "up>partner") {
    return {
      roleKey: targetGender === "female" ? "stepMother" : targetGender === "male" ? "stepFather" : "stepParent",
      lineage: "extended",
    };
  }

  if (sig === "partner>down") {
    return {
      roleKey: targetGender === "female" ? "stepDaughter" : targetGender === "male" ? "stepSon" : "stepChild",
      lineage: "extended",
    };
  }

  // 3-step relationships
  if (sig === "up>up>down") {
    const parent = memberById.get(path[1].id);
    const parentGender = inferGender(parent);
    if (parentGender === "female") {
      return {
        roleKey:
          targetGender === "male"
            ? "maternalUncle"
            : targetGender === "female"
              ? "maternalAunt"
              : "maternalUncleAunt",
        lineage: "maternal",
      };
    }
    if (parentGender === "male") {
      return {
        roleKey:
          targetGender === "male"
            ? "paternalUncle"
            : targetGender === "female"
              ? "paternalAunt"
              : "paternalUncleAunt",
        lineage: "paternal",
      };
    }
    return { roleKey: "auntUncle", lineage: "extended" };
  }

  if (sig === "up>down>down") {
    return {
      roleKey: targetGender === "female" ? "niece" : targetGender === "male" ? "nephew" : "nibling",
      lineage: "direct",
    };
  }

  if (sig === "up>down>partner") {
    return { roleKey: "siblingInLaw", lineage: "inLaw" };
  }

  if (sig === "partner>up>down") {
    return { roleKey: "spouseSibling", lineage: "inLaw" };
  }

  if (sig === "up>up>up") {
    const parent = memberById.get(path[1].id);
    const parentGender = inferGender(parent);
    return {
      roleKey:
        targetGender === "female"
          ? "greatGrandmother"
          : targetGender === "male"
            ? "greatGrandfather"
            : "greatGrandparent",
      lineage: parentGender === "female" ? "maternal" : parentGender === "male" ? "paternal" : "direct",
    };
  }

  if (sig === "down>down>down") {
    return { roleKey: "greatGrandchild", lineage: "direct" };
  }

  // 4-step relationships
  if (sig === "up>up>down>down") {
    const parent = memberById.get(path[1].id);
    const uncleOrAunt = memberById.get(path[3].id);
    const parentGender = inferGender(parent);
    const uaGender = inferGender(uncleOrAunt);
    if (parentGender === "male") {
      return {
        roleKey: uaGender === "female" ? "fupatoCousin" : uaGender === "male" ? "chachatoCousin" : "paternalCousin",
        lineage: "paternal",
      };
    }
    if (parentGender === "female") {
      return {
        roleKey: uaGender === "male" ? "mamatoCousin" : uaGender === "female" ? "khalatoCousin" : "maternalCousin",
        lineage: "maternal",
      };
    }
    return { roleKey: "cousin", lineage: "extended" };
  }

  if (sig === "up>up>down>partner") {
    const parent = memberById.get(path[1].id);
    const uncleOrAunt = memberById.get(path[3].id);
    const parentGender = inferGender(parent);
    const uaGender = inferGender(uncleOrAunt);
    if (parentGender === "female") {
      return {
        roleKey: uaGender === "male" ? "mami" : uaGender === "female" ? "khalu" : "maternalUncleAunt",
        lineage: "maternal",
      };
    }
    if (parentGender === "male") {
      return {
        roleKey: uaGender === "male" ? "chachi" : uaGender === "female" ? "fupa" : "paternalUncleAunt",
        lineage: "paternal",
      };
    }
    return { roleKey: "auntUncle", lineage: "inLaw" };
  }

  return { roleKey: "extendedRelative", lineage: "extended" };
}

/**
 * Computes the culturally-aware South Asian / Bengali kinship relationship
 * and shortest graph path between two members in a family tree.
 */
export function findKinship(fromId, toId, members = []) {
  const memberById = new Map(members.map((m) => [m.id, m]));
  if (!fromId || !toId || !memberById.has(fromId) || !memberById.has(toId)) {
    return {
      connected: false,
      roleKey: "relative",
      lineage: "unconnected",
      stepsCount: 0,
      pathIds: [],
      pathSteps: [],
    };
  }

  const rawPath =
    shortestPath(fromId, toId, members, false) ||
    shortestPath(fromId, toId, members, true);

  if (!rawPath) {
    return {
      connected: false,
      roleKey: "relative",
      lineage: "unconnected",
      stepsCount: 0,
      pathIds: [],
      pathSteps: [],
    };
  }

  const { roleKey, lineage } = classifyKinship(rawPath, memberById);
  const pathSteps = rawPath.map((step) => {
    const person = memberById.get(step.id);
    return {
      id: step.id,
      name: person?.name || "",
      dir: step.dir,
    };
  });

  return {
    connected: true,
    roleKey,
    lineage,
    stepsCount: Math.max(0, rawPath.length - 1),
    pathIds: rawPath.map((s) => s.id),
    pathSteps,
  };
}
