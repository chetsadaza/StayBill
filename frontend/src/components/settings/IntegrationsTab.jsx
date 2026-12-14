'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import {
  MdChat,
  MdQrCodeScanner,
  MdSave,
  MdContentCopy,
  MdVisibility,
  MdVisibilityOff,
  MdCheckCircle,
  MdLinkOff,
  MdKey,
  MdVerifiedUser,
  MdRefresh,
  MdWarning
} from 'react-icons/md';

const SOURCE_LABELS = {
  db: { text: 'ตั้งค่าจากหน้าเว็บ', color: '#10b981', bg: 'rgba(16, 185, 129, 0.12)' },
  env: { text: 'ใช้ค่าเริ่มต้น (.env)', color: '#3b82f6', bg: 'rgba(59, 130, 246, 0.12)' },
  none: { text: 'ยังไม่ตั้งค่า', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.12)' }
};

function SourceBadge({ source }) {
  const info = SOURCE_LABELS[source] || SOURCE_LABELS.none;
  return (
    <span style={{
      fontSize: '0.72rem',
      fontWeight: 600,
      color: info.color,
      background: info.bg,
      padding: '2px 8px',
      borderRadius: '999px',
      marginLeft: '8px',
      whiteSpace: 'nowrap'
    }}>
      {info.text}
    </span>
  );
}

export default function IntegrationsTab({ showToast, triggerConfirm }) {
  const [info, setInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  // Form inputs (secrets stay blank unless user types a new value)
  const [form, setForm] = useState({
    lineChannelSecret: '',
    lineChannelAccessToken: '',
    slipokBranchId: '',
    slipokApiKey: '',
    slipokReceiverName: '',
    slipokReceiverAccount: ''
  });

  // Visibility toggles for secret inputs
  const [showSecrets, setShowSecrets] = useState({
    lineChannelSecret: false,
    lineChannelAccessToken: false,
    slipokApiKey: false
  });

  // Connection test states
  const [testingLine, setTestingLine] = useState(false);
  const [lineBotInfo, setLineBotInfo] = useState(null);
  const [testingSlipOk, setTestingSlipOk] = useState(false);
  const [slipOkStatus, setSlipOkStatus] = useState(null);
  const [unlinking, setUnlinking] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const res = await api.getIntegrations();
        if (!cancelled && res.success && res.data) {
          setInfo(res.data);
          setForm(prev => ({
            ...prev,
            slipokBranchId: res.data.slipok?.branchId || '',
            slipokReceiverName: res.data.slipok?.receiverName || '',
            slipokReceiverAccount: res.data.slipok?.receiverAccount || ''
          }));
        }
      } catch (err) {
        if (!cancelled) {
          console.error('Failed to load integrations', err);
          setError('ไม่สามารถโหลดข้อมูลการเชื่อมต่อได้');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const toggleSecret = (field) => {
    setShowSecrets(prev => ({ ...prev, [field]: !prev[field] }));
  };

  const handleCopyWebhook = () => {
    if (!info?.webhookUrl) return;
    navigator.clipboard.writeText(info.webhookUrl);
    showToast('คัดลอก Webhook URL เรียบร้อยแล้ว', 'success');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const payload = {
        slipokBranchId: form.slipokBranchId,
        slipokReceiverName: form.slipokReceiverName,
        slipokReceiverAccount: form.slipokReceiverAccount
      };

      if (form.lineChannelSecret.trim() !== '') {
        payload.lineChannelSecret = form.lineChannelSecret.trim();
      }
      if (form.lineChannelAccessToken.trim() !== '') {
        payload.lineChannelAccessToken = form.lineChannelAccessToken.trim();
      }
      if (form.slipokApiKey.trim() !== '') {
        payload.slipokApiKey = form.slipokApiKey.trim();
      }

      const res = await api.updateIntegrations(payload);
      if (res.success && res.data) {
        setInfo(res.data);
        setForm(prev => ({
          ...prev,
          lineChannelSecret: '',
          lineChannelAccessToken: '',
          slipokApiKey: '',
          slipokBranchId: res.data.slipok?.branchId || '',
          slipokReceiverName: res.data.slipok?.receiverName || '',
          slipokReceiverAccount: res.data.slipok?.receiverAccount || ''
        }));
        setLineBotInfo(null);
        setSlipOkStatus(null);
        showToast('บันทึกการตั้งค่า LINE OA & SlipOK สำเร็จ มีผลทันที!', 'success');
      }
    } catch (err) {
      showToast(err.message || 'บันทึกการตั้งค่าไม่สำเร็จ', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleTestLine = async () => {
    try {
      setTestingLine(true);
      setLineBotInfo(null);
      const payload = form.lineChannelAccessToken.trim()
        ? { lineChannelAccessToken: form.lineChannelAccessToken.trim() }
        : {};
      const res = await api.testLineConnection(payload);
      if (res.success && res.data) {
        setLineBotInfo(res.data);
        showToast(res.message || 'เชื่อมต่อ LINE OA สำเร็จ', 'success');
      }
    } catch (err) {
      showToast(err.message || 'เชื่อมต่อ LINE OA ไม่สำเร็จ', 'error');
    } finally {
      setTestingLine(false);
    }
  };

  const handleTestSlipOk = async () => {
    try {
      setTestingSlipOk(true);
      setSlipOkStatus(null);
      const payload = {};
      if (form.slipokBranchId.trim()) payload.slipokBranchId = form.slipokBranchId.trim();
      if (form.slipokApiKey.trim()) payload.slipokApiKey = form.slipokApiKey.trim();

      const res = await api.testSlipOkConnection(payload);
      if (res.success) {
        setSlipOkStatus({ message: res.message, ...res.data });
        showToast(res.message || 'เชื่อมต่อ SlipOK สำเร็จ', 'success');
      }
    } catch (err) {
      showToast(err.message || 'เชื่อมต่อ SlipOK ไม่สำเร็จ', 'error');
    } finally {
      setTestingSlipOk(false);
    }
  };

  const handleUnlinkAllLine = () => {
    triggerConfirm(
      `ต้องการล้างการผูก LINE ของผู้เช่าทั้งหมด (${info?.line?.linkedTenantsCount || 0} คน) ใช่หรือไม่?\n\nใช้กรณีเปลี่ยนไปใช้ LINE OA ตัวใหม่ ผู้เช่าจะต้องพิมพ์รหัสยืนยัน 6 หลักเพื่อผูกบัญชีใหม่`,
      async () => {
        try {
          setUnlinking(true);
          const res = await api.unlinkAllLineTenants();
          if (res.success) {
            setInfo(prev => prev ? {
              ...prev,
              line: { ...prev.line, linkedTenantsCount: 0 }
            } : prev);
            showToast(res.message || 'ล้างการผูก LINE ผู้เช่าทั้งหมดเรียบร้อยแล้ว', 'success');
          }
        } catch (err) {
          showToast(err.message || 'ไม่สามารถล้างการผูก LINE ได้', 'error');
        } finally {
          setUnlinking(false);
        }
      }
    );
  };

  if (loading) {
    return (
      <div className="glass-card" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>
        กำลังโหลดข้อมูลการเชื่อมต่อ...
      </div>
    );
  }

  if (error) {
    return (
      <div className="glass-card" style={{ padding: '24px', color: 'var(--color-danger)' }}>
        {error}
      </div>
    );
  }

  return (
    <form onSubmit={handleSave}>
      <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
        <div style={{ maxWidth: '820px', width: '100%', display: 'flex', flexDirection: 'column', gap: '28px' }}>

          {/* ========== SECTION 1: LINE OA ========== */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '10px', margin: 0, color: 'var(--text-primary)' }}>
                <span style={{ color: '#06c755', display: 'flex', alignItems: 'center' }}><MdChat size={22} /></span>
                เชื่อมต่อ LINE Official Account (LINE OA)
              </h3>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                ผู้เช่าที่ผูก LINE อยู่: <strong style={{ color: '#06c755' }}>{info?.line?.linkedTenantsCount ?? 0} คน</strong>
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {/* Webhook URL Box */}
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Webhook URL (นำไปวางใน LINE Developers → Messaging API)</label>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <input
                    type="text"
                    className="form-input"
                    value={info?.webhookUrl || ''}
                    readOnly
                    style={{ flex: '1 1 260px', fontFamily: 'monospace', fontSize: '0.85rem', opacity: 0.9 }}
                  />
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={handleCopyWebhook}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '8px 16px', fontSize: '0.85rem' }}
                  >
                    <MdContentCopy size={16} /> คัดลอก
                  </button>
                </div>
              </div>

              {/* Channel Secret */}
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap' }}>
                  LINE Channel Secret
                  <SourceBadge source={info?.line?.channelSecretSource} />
                </label>
                <div style={{ position: 'relative' }}>
                  <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}>
                    <MdKey size={18} />
                  </span>
                  <input
                    type={showSecrets.lineChannelSecret ? 'text' : 'password'}
                    className="form-input"
                    name="lineChannelSecret"
                    value={form.lineChannelSecret}
                    onChange={handleChange}
                    autoComplete="new-password"
                    placeholder={info?.line?.hasChannelSecret
                      ? `ค่าปัจจุบัน: ${info.line.channelSecretMasked} (เว้นว่างไว้หากไม่ต้องการเปลี่ยน)`
                      : 'วาง Channel Secret จาก LINE Developers'}
                    style={{ paddingLeft: '38px', paddingRight: '42px', fontFamily: 'monospace' }}
                  />
                  <button
                    type="button"
                    onClick={() => toggleSecret('lineChannelSecret')}
                    aria-label="แสดงหรือซ่อน Channel Secret"
                    style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', padding: '4px' }}
                  >
                    {showSecrets.lineChannelSecret ? <MdVisibilityOff size={18} /> : <MdVisibility size={18} />}
                  </button>
                </div>
              </div>

              {/* Channel Access Token */}
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap' }}>
                  LINE Channel Access Token (Long-lived)
                  <SourceBadge source={info?.line?.channelAccessTokenSource} />
                </label>
                <div style={{ position: 'relative' }}>
                  <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}>
                    <MdVerifiedUser size={18} />
                  </span>
                  <input
                    type={showSecrets.lineChannelAccessToken ? 'text' : 'password'}
                    className="form-input"
                    name="lineChannelAccessToken"
                    value={form.lineChannelAccessToken}
                    onChange={handleChange}
                    autoComplete="new-password"
                    placeholder={info?.line?.hasChannelAccessToken
                      ? `ค่าปัจจุบัน: ${info.line.channelAccessTokenMasked} (เว้นว่างไว้หากไม่ต้องการเปลี่ยน)`
                      : 'วาง Channel Access Token จาก LINE Developers'}
                    style={{ paddingLeft: '38px', paddingRight: '42px', fontFamily: 'monospace' }}
                  />
                  <button
                    type="button"
                    onClick={() => toggleSecret('lineChannelAccessToken')}
                    aria-label="แสดงหรือซ่อน Channel Access Token"
                    style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', padding: '4px' }}
                  >
                    {showSecrets.lineChannelAccessToken ? <MdVisibilityOff size={18} /> : <MdVisibility size={18} />}
                  </button>
                </div>
              </div>

              {/* LINE Test Result Card */}
              {lineBotInfo && (
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '14px',
                  padding: '14px 16px',
                  borderRadius: '12px',
                  background: 'rgba(6, 199, 85, 0.08)',
                  border: '1px solid rgba(6, 199, 85, 0.3)'
                }}>
                  {lineBotInfo.pictureUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={lineBotInfo.pictureUrl}
                      alt={lineBotInfo.displayName}
                      style={{ width: '44px', height: '44px', borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }}
                    />
                  ) : (
                    <MdCheckCircle size={32} style={{ color: '#06c755', flexShrink: 0 }} />
                  )}
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, color: '#06c755', fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <MdCheckCircle size={16} /> เชื่อมต่อสำเร็จ: {lineBotInfo.displayName}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                      Basic ID: <code>{lineBotInfo.basicId || '-'}</code>
                    </div>
                  </div>
                </div>
              )}

              {/* LINE Actions */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginTop: '4px' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={testingLine}
                  onClick={handleTestLine}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '8px 16px', fontSize: '0.85rem', borderColor: 'rgba(6, 199, 85, 0.4)', color: '#06c755' }}
                >
                  <MdRefresh size={16} />
                  {testingLine ? 'กำลังทดสอบ...' : 'ทดสอบการเชื่อมต่อ LINE OA'}
                </button>

                <button
                  type="button"
                  className="btn btn-danger"
                  disabled={unlinking || !info?.line?.linkedTenantsCount}
                  onClick={handleUnlinkAllLine}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '8px 14px', fontSize: '0.82rem', opacity: !info?.line?.linkedTenantsCount ? 0.5 : 1 }}
                >
                  <MdLinkOff size={16} />
                  {unlinking ? 'กำลังล้าง...' : 'ล้างการผูก LINE ผู้เช่าทั้งหมด'}
                </button>
              </div>

              <div style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '8px',
                padding: '10px 14px',
                borderRadius: '10px',
                background: 'rgba(245, 158, 11, 0.08)',
                border: '1px solid rgba(245, 158, 11, 0.2)',
                fontSize: '0.8rem',
                color: 'var(--text-secondary)',
                lineHeight: 1.5
              }}>
                <MdWarning size={18} style={{ color: 'var(--color-warning)', flexShrink: 0, marginTop: '1px' }} />
                <span>
                  หากเปลี่ยนเป็น <strong>LINE OA ตัวใหม่</strong> อย่าลืมนำ Webhook URL ด้านบนไปวางใน LINE Developers ของตัวใหม่ และกดปุ่ม &quot;ล้างการผูก LINE ผู้เช่าทั้งหมด&quot; เพื่อให้ผู้เช่าผูกบัญชีกับ LINE OA ใหม่ได้
                </span>
              </div>
            </div>
          </div>

          <hr style={{ border: 'none', borderTop: '1px solid var(--border-color)', margin: 0 }} />

          {/* ========== SECTION 2: SLIPOK ========== */}
          <div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px', color: 'var(--text-primary)' }}>
              <span style={{ color: 'var(--accent-primary)', display: 'flex', alignItems: 'center' }}><MdQrCodeScanner size={22} /></span>
              เชื่อมต่อ SlipOK (ตรวจสอบสลิปโอนเงินอัตโนมัติ)
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="form-grid-2">
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap' }}>
                    SlipOK Branch ID
                    <SourceBadge source={info?.slipok?.branchIdSource} />
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    name="slipokBranchId"
                    value={form.slipokBranchId}
                    onChange={handleChange}
                    placeholder="เช่น 68686"
                  />
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap' }}>
                    SlipOK API Key
                    <SourceBadge source={info?.slipok?.apiKeySource} />
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type={showSecrets.slipokApiKey ? 'text' : 'password'}
                      className="form-input"
                      name="slipokApiKey"
                      value={form.slipokApiKey}
                      onChange={handleChange}
                      autoComplete="new-password"
                      placeholder={info?.slipok?.hasApiKey
                        ? `ค่าปัจจุบัน: ${info.slipok.apiKeyMasked} (เว้นว่างไว้หากไม่เปลี่ยน)`
                        : 'เช่น SLIPOKxxxxxxx'}
                      style={{ paddingRight: '42px', fontFamily: 'monospace' }}
                    />
                    <button
                      type="button"
                      onClick={() => toggleSecret('slipokApiKey')}
                      aria-label="แสดงหรือซ่อน SlipOK API Key"
                      style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', padding: '4px' }}
                    >
                      {showSecrets.slipokApiKey ? <MdVisibilityOff size={18} /> : <MdVisibility size={18} />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="form-grid-2">
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap' }}>
                    ชื่อผู้รับเงินที่ยอมรับ (คั่นด้วยลูกน้ำ)
                    <SourceBadge source={info?.slipok?.receiverNameSource} />
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    name="slipokReceiverName"
                    value={form.slipokReceiverName}
                    onChange={handleChange}
                    placeholder="เช่น เจษฎา มาตเรียง, เจษฎา ม"
                  />
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap' }}>
                    เลขบัญชี / PromptPay ผู้รับเงิน (คั่นด้วยลูกน้ำ)
                    <SourceBadge source={info?.slipok?.receiverAccountSource} />
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    name="slipokReceiverAccount"
                    value={form.slipokReceiverAccount}
                    onChange={handleChange}
                    placeholder="เช่น 0816677888, 1891231772"
                  />
                </div>
              </div>

              {slipOkStatus && (
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '12px 16px',
                  borderRadius: '12px',
                  background: 'rgba(16, 185, 129, 0.08)',
                  border: '1px solid rgba(16, 185, 129, 0.3)',
                  color: '#10b981',
                  fontSize: '0.9rem',
                  fontWeight: 600
                }}>
                  <MdCheckCircle size={20} style={{ flexShrink: 0 }} />
                  <span>{slipOkStatus.message}</span>
                </div>
              )}

              <div>
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={testingSlipOk}
                  onClick={handleTestSlipOk}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '8px 16px', fontSize: '0.85rem' }}
                >
                  <MdRefresh size={16} />
                  {testingSlipOk ? 'กำลังทดสอบ...' : 'ทดสอบการเชื่อมต่อ SlipOK'}
                </button>
              </div>
            </div>
          </div>

          {/* Save Button */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '4px' }}>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={saving}
              style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '12px 24px' }}
            >
              <MdSave size={20} />
              {saving ? 'กำลังบันทึก...' : 'บันทึกการตั้งค่าการเชื่อมต่อ'}
            </button>
          </div>

        </div>
      </div>
    </form>
  );
}
