import { useEffect, useState, type FormEvent } from 'react';
import { api, type DesignSummary } from '../../api/client';
import { Modal } from '../../shared/Modal';
import { useEditor } from '../editor/model/store';
import { messageOf, useAccount } from './store';

export function AccountDialogs() {
  const dialog = useAccount(s => s.dialog);
  if (dialog === 'login') return <LoginDialog />;
  if (dialog === 'name') return <NameDialog />;
  if (dialog === 'designs') return <DesignsDialog />;
  return null;
}

function LoginDialog() {
  const { show, loggedIn } = useAccount();
  const [isNew, setIsNew] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget), text = (k: string) => String(data.get(k) ?? '');
    const credentials = { email: text('email'), password: text('password') };
    setBusy(true); setError('');
    try { loggedIn(await (isNew ? api.register({ ...credentials, name: text('name') }) : api.login(credentials))); }
    catch (err) { setError(messageOf(err)); setBusy(false); }
  }

  return (
    <Modal label={isNew ? 'Đăng ký' : 'Đăng nhập'} onClose={() => show(null)}>
      <form onSubmit={submit}>
        <h1>{isNew ? 'Tạo tài khoản' : 'Đăng nhập'}</h1>
        <p>Lưu thiết kế vào tài khoản để mở lại trên máy khác.</p>
        <div className="fields stacked">
          {isNew && <label>Tên của bạn<input name="name" autoComplete="name" required maxLength={60} /></label>}
          <label>Email<input name="email" type="email" autoComplete="email" required /></label>
          <label>Mật khẩu{isNew && ' (ít nhất 8 ký tự)'}
            <input name="password" type="password" autoComplete={isNew ? 'new-password' : 'current-password'} required minLength={isNew ? 8 : undefined} maxLength={128} />
          </label>
        </div>
        {error && <p className="warn" role="alert">{error}</p>}
        <div className="row">
          <button className="primary" disabled={busy}>{isNew ? 'Đăng ký' : 'Đăng nhập'}</button>
          <button type="button" onClick={() => { setIsNew(!isNew); setError(''); }}>{isNew ? 'Đã có tài khoản' : 'Tạo tài khoản mới'}</button>
          <button type="button" onClick={() => show(null)}>Đóng</button>
        </div>
      </form>
    </Modal>
  );
}

function NameDialog() {
  const { show, save, saving } = useAccount();
  const [name, setName] = useState('Nhà của tôi');
  return (
    <Modal label="Đặt tên thiết kế" onClose={() => show(null)}>
      <form onSubmit={e => { e.preventDefault(); if (name.trim()) void save(name.trim()); }}>
        <h1>Đặt tên thiết kế</h1>
        <div className="fields stacked"><label>Tên<input value={name} onChange={e => setName(e.target.value)} required maxLength={80} /></label></div>
        <div className="row">
          <button className="primary" disabled={saving}>Lưu</button>
          <button type="button" onClick={() => show(null)}>Đóng</button>
        </div>
      </form>
    </Modal>
  );
}

function DesignsDialog() {
  const show = useAccount(s => s.show);
  const { plan, remote, openRemote, detachRemote } = useEditor();
  const [designs, setDesigns] = useState<DesignSummary[] | null>(null);
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState<{ id: string; action: 'open' | 'delete' } | null>(null);
  useEffect(() => { api.listDesigns().then(setDesigns, err => setError(messageOf(err))); }, []);

  async function run(id: string, action: 'open' | 'delete') {
    setError('');
    try {
      if (action === 'open') {
        const d = await api.getDesign(id);
        openRemote(d.id, d.name, d.plan);
        return show(null);
      }
      await api.deleteDesign(id);
      if (remote.id === id) detachRemote();
      setDesigns(list => list && list.filter(d => d.id !== id));
      setConfirming(null);
    } catch (err) { setError(messageOf(err)); }
  }

  return (
    <Modal label="Thiết kế của tôi" onClose={() => show(null)}>
      <h1>Thiết kế của tôi</h1>
      {error && <p className="warn" role="alert">{error}</p>}
      {!designs && !error && <p>Đang tải…</p>}
      {designs?.length === 0 && <p>Bạn chưa lưu thiết kế nào.</p>}
      <ul className="designs">
        {designs?.map(d => (
          <li key={d.id}>
            <div><strong>{d.name}</strong><small>Sửa lần cuối {new Date(d.updatedAt).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })}</small></div>
            {confirming?.id === d.id ? (
              <div className="row">
                <span className="warn">{confirming.action === 'delete' ? 'Xóa hẳn, không lấy lại được?' : 'Bản đang vẽ chưa lưu sẽ mất. Vẫn mở?'}</span>
                <button type="button" className="danger" onClick={() => void run(d.id, confirming.action)}>{confirming.action === 'delete' ? 'Xóa' : 'Mở'}</button>
                <button type="button" onClick={() => setConfirming(null)}>Không</button>
              </div>
            ) : (
              <div className="row">
                <button type="button" onClick={() => (plan && remote.dirty ? setConfirming({ id: d.id, action: 'open' }) : void run(d.id, 'open'))}>Mở</button>
                <button type="button" className="danger" onClick={() => setConfirming({ id: d.id, action: 'delete' })}>Xóa</button>
              </div>
            )}
          </li>
        ))}
      </ul>
      <button type="button" onClick={() => show(null)}>Đóng</button>
    </Modal>
  );
}
