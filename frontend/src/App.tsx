import { Suspense, lazy, useEffect, useState } from 'react';
import { AccountDialogs } from './features/account/AccountDialogs';
import { useAccount } from './features/account/store';
import { Inspector } from './features/editor/components/Inspector';
import { Palette } from './features/editor/components/Palette';
import { PlanCanvas } from './features/editor/components/PlanCanvas';
import { StartDialog } from './features/editor/components/StartDialog';
import { findRoom } from './features/editor/model/plan';
import { useEditor, type ViewMode } from './features/editor/model/store';
import { useShortcuts } from './features/editor/useShortcuts';
import { Toaster } from './shared/toast';

// Thư viện 3D nặng nên chỉ tải khi người dùng mở chế độ 3D.
const Viewer3D = lazy(() => import('./features/viewer3d/Viewer3D'));

const VIEWS: [ViewMode, string][] = [['2d', 'Bản vẽ 2D'], ['orbit', 'Nhà 3D'], ['walk', 'Đi trong nhà']];
function hintFor(view: ViewMode, inRoom: boolean) {
  if (view === 'walk') return 'W A S D hoặc phím mũi tên để đi, kéo chuột để nhìn quanh, kéo món đồ để dời chỗ. Bấm vào cửa hoặc nhấn E để mở, đóng.';
  if (view === 'orbit') return 'Kéo để xoay, lăn chuột để phóng to, bấm sàn để chọn phòng, kéo món đồ để dời chỗ. Phím R để xoay, Delete để xóa.';
  return inRoom ? 'Kéo để di chuyển. Phím R để xoay, Delete để xóa. Mỗi ô lưới là 1 mét.'
    : 'Kéo để di chuyển, kéo chấm tròn để đổi kích thước, bấm đúp vào phòng để xếp đồ. Bấm vào cửa để đổi cỡ, kéo cửa để đổi chỗ.';
}

export function App() {
  const { plan, roomId, history, remote, view, setView, undo, leaveRoom } = useEditor();
  const { user, dialog, saving, init, show, save, logout } = useAccount();
  const [creating, setCreating] = useState(false);
  useShortcuts();
  useEffect(() => { void init(); }, [init]);

  const room = plan && findRoom(plan, roomId);
  return (
    <>
      <header>
        <nav className="crumbs" aria-label="Vị trí">
          {room && <button type="button" onClick={leaveRoom}>← Cả nhà</button>}
          <span>{room ? room.name : remote.name || 'Mặt bằng cả nhà'}</span>
          {remote.id && <small>{remote.dirty ? 'Chưa lưu thay đổi' : 'Đã lưu'}</small>}
        </nav>
        <div className="views" role="group" aria-label="Chế độ xem">
          {VIEWS.map(([key, name]) => <button type="button" key={key} aria-pressed={view === key} disabled={!plan} onClick={() => setView(key)}>{name}</button>)}
        </div>
        <div className="row">
          <button type="button" onClick={undo} disabled={!history.length} title="Ctrl+Z">Hoàn tác</button>
          <button type="button" onClick={() => setCreating(true)}>Nhà mới</button>
          <button type="button" onClick={() => show('designs')}>Thiết kế của tôi</button>
          <button type="button" className="primary" disabled={!plan || saving} onClick={() => void save()}>{saving ? 'Đang lưu…' : 'Lưu'}</button>
          {user ? <button type="button" onClick={() => void logout()} title={user.email}>Đăng xuất ({user.name})</button>
            : <button type="button" onClick={() => show('login')}>Đăng nhập</button>}
        </div>
      </header>
      {plan && (
        <main>
          <Palette plan={plan} />
          <section className="stage">
            {view === '2d' ? <PlanCanvas plan={plan} /> : <Suspense fallback={<p className="loading">Đang dựng nhà 3D…</p>}><Viewer3D plan={plan} /></Suspense>}
            <p className="hint">{hintFor(view, !!room)}</p>
          </section>
          <Inspector plan={plan} />
        </main>
      )}
      {!dialog && (creating || !plan) && <StartDialog onDone={() => setCreating(false)} onClose={plan ? () => setCreating(false) : undefined} />}
      <AccountDialogs />
      <Toaster />
    </>
  );
}
