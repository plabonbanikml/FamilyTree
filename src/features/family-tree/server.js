import "server-only";

export { getFamilyTree, addPerson, renamePerson, proposeRelationship, reviewRelationshipProposal } from "./server/tree";
export { publishPerson, requestPersonClaim, reviewPersonClaim, listPersonClaims } from "./server/people";
