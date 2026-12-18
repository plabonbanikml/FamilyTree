import { protectedJson, readJson } from "@/lib/protectedApi";
import { exportFamilyGedcom, importFamilyGedcom } from "@/features/family-tree/server";

export async function GET(_request, { params }) {
  return protectedJson(async (userId) => exportFamilyGedcom(userId, (await params).spaceId));
}

export async function POST(request, { params }) {
  return protectedJson(async (userId) => {
    const { spaceId } = await params;
    const body = await readJson(request, 8 * 1024 * 1024);
    return importFamilyGedcom(userId, spaceId, body);
  });
}
