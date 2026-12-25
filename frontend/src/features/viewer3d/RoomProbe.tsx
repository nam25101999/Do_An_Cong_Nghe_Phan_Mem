import { useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { findRoom } from '../editor/model/plan';
import { useEditor } from '../editor/model/store';
import type { Plan } from '../editor/model/types';
import { useLoadedModels } from './DetailedModel';
import { useDoors } from './doors';

// Chụp lại chính căn phòng từ tâm phòng để làm ánh sáng nền và hình phản chiếu.
// Nhờ vậy tường màu hắt màu lên trần, sàn bóng phản chiếu đúng cửa sổ và đèn của phòng.
export function RoomProbe({ plan }: { plan: Plan }) {
  const { gl, scene, invalidate } = useThree();
  const { roomId, dragging } = useEditor(), open = useDoors(s => s.open), loaded = useLoadedModels(s => s.count);
  const current = useRef<THREE.WebGLRenderTarget | null>(null);
  const room = findRoom(plan, roomId);
  const x = room ? (room.x + room.w / 2) / 100 : plan.w / 200, z = room ? (room.y + room.h / 2) / 100 : plan.h / 200;

  useEffect(() => {
    if (dragging) return;
    const timer = setTimeout(() => {
      const pmrem = new THREE.PMREMGenerator(gl);
      // Luôn bắt đầu từ không có ánh sáng nền, nếu không mỗi lần chụp lại phòng sẽ sáng thêm.
      // Mỗi lượt sau thấy ánh sáng đã dội từ lượt trước.
      scene.environment = null;
      for (let i = 0; i < 2; i++) {
        const next = pmrem.fromScene(scene, 0, 0.1, 120, { size: 256, position: new THREE.Vector3(x, 1.5, z) });
        scene.environment = next.texture;
        scene.environmentIntensity = 1;
        current.current?.dispose();
        current.current = next;
      }
      pmrem.dispose();
      invalidate();
    }, current.current ? 800 : 60); // đợi cửa mở hoặc món đồ xoay xong
    return () => clearTimeout(timer);
  }, [gl, scene, invalidate, x, z, plan, dragging, open, loaded]);

  useEffect(() => () => { scene.environment = null; current.current?.dispose(); current.current = null; }, [scene]);
  return null;
}
