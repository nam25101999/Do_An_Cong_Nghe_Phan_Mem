import { useGLTF } from '@react-three/drei';
import { Component, Suspense, useEffect, useMemo, type ReactNode } from 'react';
import * as THREE from 'three';
import { create } from 'zustand';
import { modelUrl, type DetailedLook } from '../editor/model/products';
import { cached } from './materials';

// Tăng lên mỗi khi một mẫu tải xong, để bóng nắng và ánh sáng phòng được vẽ lại.
export const useLoadedModels = create<{ count: number }>(() => ({ count: 0 }));

// Độ sáng trung bình của ảnh bề mặt, tính theo ánh sáng tuyến tính.
function averageLight(map: THREE.Texture | null): number {
  if (!map?.image) return 1;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 32;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(map.image as CanvasImageSource, 0, 0, 32, 32);
  const px = ctx.getImageData(0, 0, 32, 32).data, c = new THREE.Color();
  let sum = 0, weight = 0;
  for (let i = 0; i < px.length; i += 4) {
    c.setRGB(px[i]! / 255, px[i + 1]! / 255, px[i + 2]! / 255, THREE.SRGBColorSpace);
    sum += (c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722) * px[i + 3]!; weight += px[i + 3]!;
  }
  return Math.max(0.02, sum / (weight || 1));
}

// Đổi màu nhưng giữ vân và chỗ sáng tối của ảnh gốc. Lá cây (vật liệu có lỗ trong suốt) thì giữ nguyên màu.
function tinted(source: THREE.Material, color: string): THREE.Material {
  if (!(source instanceof THREE.MeshStandardMaterial) || source.alphaTest > 0 || source.transparent) return source;
  return cached(`tint|${source.uuid}|${color}`, () => {
    const m = source.clone(), uniforms = { tint: { value: new THREE.Color(color) }, averageLight: { value: averageLight(source.map) } };
    m.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, uniforms);
      shader.fragmentShader = `uniform vec3 tint;\nuniform float averageLight;\n${shader.fragmentShader}`.replace('#include <map_fragment>',
        '#include <map_fragment>\ndiffuseColor.rgb = tint * clamp(dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)) / averageLight, 0.0, 2.0);');
    };
    m.customProgramCacheKey = () => 'tint';
    return m;
  });
}

interface Props { look: DetailedLook; w: number; d: number; h: number; color?: string }

function Loaded({ look, w, d, h, color }: Props) {
  const { scene } = useGLTF(modelUrl(look.id), false, false);
  const object = useMemo(() => {
    const copy = scene.clone(true);
    copy.traverse(node => {
      if (!(node instanceof THREE.Mesh)) return;
      node.castShadow = node.receiveShadow = true;
      if (color) node.material = Array.isArray(node.material) ? node.material.map(m => tinted(m, color)) : tinted(node.material, color);
    });
    // Đưa về giữa, đặt sát sàn, rồi xoay cho mặt trước quay về +z.
    const turned = new THREE.Group();
    copy.rotation.y += look.turn * Math.PI / 180;
    turned.add(copy);
    const box = new THREE.Box3().setFromObject(turned, true), size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3());
    copy.position.sub(new THREE.Vector3(mid.x, box.min.y, mid.z));
    return { turned, size };
  }, [scene, color, look.turn]);
  useEffect(() => useLoadedModels.setState(s => ({ count: s.count + 1 })), [object]);
  return <group scale={[w / object.size.x, h / object.size.y, d / object.size.z]}><primitive object={object.turned} /></group>;
}

// Tải lỗi (mất mạng, thiếu file) thì vẫn hiện mẫu khối thay vì hỏng cả nhà.
class Fallback extends Component<{ to: ReactNode; children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  override render() { return this.state.failed ? this.props.to : this.props.children; }
}

export function DetailedModel({ simple, ...props }: Props & { simple: ReactNode }) {
  return <Fallback key={props.look.id} to={simple}><Suspense fallback={simple}><Loaded {...props} /></Suspense></Fallback>;
}
