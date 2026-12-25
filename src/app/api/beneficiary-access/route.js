import { protectedJson } from "@/lib/protectedApi";
import { listBeneficiaryVaults } from "@/features/death-vault/server";

export async function GET() {
  return protectedJson(async (userId) => listBeneficiaryVaults(userId));
}
