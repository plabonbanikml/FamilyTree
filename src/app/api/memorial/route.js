import { protectedJson, readJson } from "@/lib/protectedApi";
import {
  createOwnerMemorial,
  deleteOwnerMemorial,
  getOwnerMemorial,
  updateOwnerMemorial,
} from "@/features/memorial/server";

export async function GET() {
  return protectedJson(async (userId) => getOwnerMemorial(userId));
}

export async function POST(request) {
  return protectedJson(async (userId) => {
    const body = await readJson(request, 8_000);
    return createOwnerMemorial(userId, body);
  });
}

export async function PATCH(request) {
  return protectedJson(async (userId) => {
    const body = await readJson(request, 1_000_000);
    return updateOwnerMemorial(userId, body);
  });
}

export async function DELETE() {
  return protectedJson(async (userId) => deleteOwnerMemorial(userId));
}
