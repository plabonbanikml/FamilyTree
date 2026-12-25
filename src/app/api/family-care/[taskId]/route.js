import { protectedJson } from "@/lib/protectedApi";
import { updateCareTask, deleteCareTask } from "@/features/family-care/server/careTask";

export async function PATCH(request, { params }) {
  const { taskId } = await params;
  return protectedJson((userId) => updateCareTask(userId, taskId, request));
}

export async function DELETE(_request, { params }) {
  const { taskId } = await params;
  return protectedJson((userId) => deleteCareTask(userId, taskId));
}
