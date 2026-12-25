// Cầu nối giữa con trỏ chuột và mặt sàn 3D, dùng được cả ngoài khung vẽ (khi kéo đồ từ danh sách).
import * as THREE from 'three';
import type { Point } from '../editor/model/types';

let view: { camera: THREE.Camera; element: HTMLElement } | null = null;
export const setView = (v: typeof view) => { view = v; };
export const grab = { active: false }; // đang kéo một món đồ thì không xoay góc nhìn

const ray = new THREE.Raycaster(), hit = new THREE.Vector3();
// Điểm (cm) mà con trỏ chỉ tới trên mặt phẳng ngang ở độ cao height (mét).
export function pointOnPlane(clientX: number, clientY: number, height = 0): Point | null {
  if (!view) return null;
  const box = view.element.getBoundingClientRect();
  ray.setFromCamera(new THREE.Vector2((clientX - box.left) / box.width * 2 - 1, 1 - (clientY - box.top) / box.height * 2), view.camera);
  return ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -height), hit) ? { x: hit.x * 100, y: hit.z * 100 } : null;
}
