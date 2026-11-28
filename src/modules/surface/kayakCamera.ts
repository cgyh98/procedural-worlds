import { Vector3 } from 'three'

// The follow camera (the journey's hand-off uses the same numbers)
export const KAYAK_CAM_BACK = 3.4
export const KAYAK_CAM_UP = 1.6
export const KAYAK_LOOK_AHEAD = 3 // look past the kayak, so the horizon and sky are in frame
export const KAYAK_CAM_SIDE = 0.9 // camera (and its aim) shifted right: the kayak sits left of centre (rule of thirds)

/** The kayak's follow-camera pose for a position and heading (shared with the journey). */
export function kayakCameraPose(pos: Vector3, yaw: number, outPos: Vector3, outLook: Vector3) {
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw) // forward
  const rx = Math.cos(yaw), rz = -Math.sin(yaw) // right
  outPos.set(pos.x - fx * KAYAK_CAM_BACK + rx * KAYAK_CAM_SIDE, pos.y + KAYAK_CAM_UP, pos.z - fz * KAYAK_CAM_BACK + rz * KAYAK_CAM_SIDE)
  outLook.set(pos.x + fx * KAYAK_LOOK_AHEAD + rx * KAYAK_CAM_SIDE, pos.y + 0.5, pos.z + fz * KAYAK_LOOK_AHEAD + rz * KAYAK_CAM_SIDE)
}
