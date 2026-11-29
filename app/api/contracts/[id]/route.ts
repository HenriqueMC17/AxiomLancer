import { withRole } from "@/app/api/_lib/withAuth";
import { contractService } from "@/lib/repositories";
import { ApiResponse } from "@/lib/api-response";

export const PUT = withRole<{ id: string }>(["FREELANCER"], async (req, { session, params }) => {
  const id = params?.id || (req.url.split("?")[0].split("/").at(-1) ?? "");
  try {
    const body = await req.json();
    const updated = await contractService.update(id, session.userId, body);
    return ApiResponse.ok({ contract: updated });
  } catch (err: unknown) {
    return ApiResponse.error(err);
  }
});

export const DELETE = withRole<{ id: string }>(["FREELANCER"], async (req, { session, params }) => {
  const id = params?.id || (req.url.split("?")[0].split("/").at(-1) ?? "");
  try {
    await contractService.delete(id, session.userId);
    return ApiResponse.ok({ success: true });
  } catch (err: unknown) {
    return ApiResponse.error(err);
  }
});
