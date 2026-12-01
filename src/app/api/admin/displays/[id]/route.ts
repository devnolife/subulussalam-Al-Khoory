import { NextResponse } from "next/server";
import { z } from "zod";
import { authorize, handleError, jsonError } from "@/lib/api";
import { audit } from "@/lib/auth";
import { publish } from "@/lib/realtime";
import { getDisplay, rotateDisplayKey, updateDisplay } from "@/lib/displays";
import { dropViewers } from "@/lib/camera";
import { CAMERA_MODES, DISPLAY_THEMES, displayLabel, parseDisplayId } from "@/lib/types";
import { LAYOUT_SLOTS, LAYOUT_SLOT_LABELS, SLIDE_LAYOUTS, type SlideLayouts } from "@/lib/layouts";

const layoutShape = Object.fromEntries(
  LAYOUT_SLOTS.map((slot) => [slot, z.enum(SLIDE_LAYOUTS[slot] as readonly string[] as [string, ...string[]]).optional()]),
);

const schema = z.object({
  name: z.string().trim().max(40).optional(),
  theme: z.enum(DISPLAY_THEMES, { error: "Tema layar tidak dikenal" }).optional(),
  cameraMode: z.enum(CAMERA_MODES).optional(),
  sound: z.boolean().optional(),
  /** Sebagian layout saja boleh dikirim; jenis slide lain tetap memakai layout tersimpan. */
  layouts: z.object(layoutShape, { error: "Layout slide tidak dikenal" }).strict().optional(),
  /** Ganti kunci tautan layar; perangkat dengan tautan lama berhenti menerima siaran kamera. */
  rotateKey: z.literal(true).optional(),
});

const FIELD_LABELS: Record<string, string> = { name: "nama", theme: "tema layar", cameraMode: "siaran kamera", sound: "suara" };

export async function PUT(request: Request, ctx: RouteContext<"/api/admin/displays/[id]">) {
  const id = parseDisplayId((await ctx.params).id);
  if (!id) return jsonError("Layar TV tidak dikenal", 404);
  const user = await authorize("playlist");
  if (user instanceof NextResponse) return user;
  try {
    const { rotateKey, layouts, ...rest } = schema.parse(await request.json());
    await updateDisplay(id, { ...rest, layouts: layouts as Partial<SlideLayouts> | undefined });
    if (rotateKey) {
      await rotateDisplayKey(id);
      dropViewers(id);
    }
    const record = await getDisplay(id);
    if (!record) return jsonError("Layar TV tidak dikenal", 404);
    publish({ type: "update", topics: ["displays"] });
    const changes = [
      ...Object.entries(rest)
        .filter(([, v]) => v !== undefined)
        .map(([k]) => FIELD_LABELS[k] ?? k),
      ...Object.keys(layouts ?? {}).map((slot) => `layout ${LAYOUT_SLOT_LABELS[slot as keyof typeof LAYOUT_SLOT_LABELS]}`),
      ...(rotateKey ? ["kunci tautan"] : []),
    ];
    await audit(user, "update", `displays:${id}`, `${displayLabel(record)} — ubah: ${changes.join(", ") || "-"}`);
    return NextResponse.json(record);
  } catch (e) {
    return handleError(e);
  }
}
