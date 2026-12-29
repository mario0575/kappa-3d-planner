export const FEET_TO_METERS = 0.3048;
export const TRAILER_WIDTH_FT = 8.5;

export type PlanTransform = {
  x: number;
  y: number;
  w: number;
  h: number;
  rotation: 0 | 90 | 180 | 270;
};

/** Converts the 2D plan's top-left foot coordinates to a centered 3D floor position. */
export function equipmentWorldTransform(item: PlanTransform, lengthFt: number) {
  return {
    position: [
      (item.x + item.w / 2 - lengthFt / 2) * FEET_TO_METERS,
      0,
      (item.y + item.h / 2 - TRAILER_WIDTH_FT / 2) * FEET_TO_METERS,
    ] as const,
    rotationY: -(item.rotation * Math.PI) / 180,
  };
}

/** The saved w/h already include rotation; models need their unrotated footprint. */
export function unrotatedFootprint(item: Pick<PlanTransform, "w" | "h" | "rotation">) {
  return item.rotation === 90 || item.rotation === 270
    ? { w: item.h, h: item.w }
    : { w: item.w, h: item.h };
}
