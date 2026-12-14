'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { 
  MdSettings, 
  MdBusiness, 
  MdLocationOn, 
  MdPhone, 
  MdWaterDrop, 
  MdFlashOn, 
  MdSave, 
  MdAdd, 
  MdClose, 
  MdPerson, 
  MdMail, 
  MdLock,
  MdEdit,
  MdDelete,
  MdQrCode2,
  MdAccountBalance,
  MdImage,
  MdCreditCard
} from 'react-icons/md';
import Toast from '@/components/ui/Toast';
import ConfirmModal from '@/components/ui/ConfirmModal';
import IntegrationsTab from '@/components/settings/IntegrationsTab';
import InvoiceNotesEditor from '@/components/billing/InvoiceNotesEditor';
import { DEFAULT_INVOICE_NOTES } from '@/lib/constants';

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState('general'); // 'general' or 'admins'

  // General Settings States
  const [settings, setSettings] = useState({
    dormitoryName: '',
    dormitoryLogo: '',
    address: '',
    phone: '',
    defaultWaterRate: 18,
    defaultElectricityRate: 8,
    bankName: '',
    bankAccountName: '',
    bankAccountNumber: '',
    paymentQrImage: '',
    invoiceNotes: DEFAULT_INVOICE_NOTES
  });
  const [logoPreview, setLogoPreview] = useState(null);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [qrPreview, setQrPreview] = useState(null);
  const [uploadingQr, setUploadingQr] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  // Admin Accounts States
  const [admins, setAdmins] = useState([]);
  const [adminsLoading, setAdminsLoading] = useState(false);
  const [adminsError, setAdminsError] = useState(null);
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState(null);
  const [adminFormData, setAdminFormData] = useState({
    name: '',
    email: '',
    password: '',
    isActive: true
  });

  // Dialogs States
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' });
  const [confirmState, setConfirmState] = useState({ show: false, message: '', onConfirm: null });

  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type });
  };

  const triggerConfirm = (message, onConfirm) => {
    setConfirmState({ show: true, message, onConfirm });
  };

  // Load General Settings
  const fetchSettings = async () => {
    try {
      setLoading(true);
      const res = await api.getSettings();
      if (res.success && res.data) {
        setSettings({
          ...res.data,
          invoiceNotes: Array.isArray(res.data.invoiceNotes) ? res.data.invoiceNotes : DEFAULT_INVOICE_NOTES
        });
      }
    } catch (err) {
      console.error('Failed to load settings', err);
      setError('ไม่สามารถโหลดข้อมูลตั้งค่าได้');
    } finally {
      setLoading(false);
    }
  };

  // Load Admin Accounts
  const fetchAdmins = async () => {
    try {
      setAdminsLoading(true);
      const res = await api.getUsers();
      if (res.success && res.data) {
        setAdmins(res.data);
      }
    } catch (err) {
      console.error('Failed to load admins', err);
      setAdminsError('ไม่สามารถโหลดบัญชีผู้ใช้ระบบได้');
    } finally {
      setAdminsLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  useEffect(() => {
    if (activeTab === 'admins') {
      fetchAdmins();
    }
  }, [activeTab]);

  // Resize image client-side to max 256x256 PNG so logo stays crisp & lightweight in MongoDB
  const resizeLogoImage = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const maxSize = 256;
        let { width, height } = img;
        if (width > maxSize || height > maxSize) {
          if (width >= height) {
            height = Math.round((height * maxSize) / width);
            width = maxSize;
          } else {
            width = Math.round((width * maxSize) / height);
            height = maxSize;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/png'));
      };
      img.onerror = () => reject(new Error('ไม่สามารถอ่านไฟล์รูปภาพนี้ได้'));
      img.src = ev.target.result;
    };
    reader.onerror = () => reject(new Error('ไม่สามารถอ่านไฟล์รูปภาพนี้ได้'));
    reader.readAsDataURL(file);
  });

  const handleLogoFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      showToast('ขนาดไฟล์โลโก้ต้องไม่เกิน 5 MB', 'warning');
      e.target.value = '';
      return;
    }

    try {
      setUploadingLogo(true);
      const resizedBase64 = await resizeLogoImage(file);
      setLogoPreview(resizedBase64);
      const res = await api.uploadDormitoryLogo(resizedBase64);
      if (res.success && res.data) {
        setSettings(prev => ({ ...prev, dormitoryLogo: res.data.dormitoryLogo }));
        setLogoPreview(null);
        window.dispatchEvent(new Event('settingsUpdated'));
        showToast('เปลี่ยนโลโก้หอพักสำเร็จ', 'success');
      }
    } catch (err) {
      showToast(err.message || 'อัปโหลดโลโก้ไม่สำเร็จ', 'error');
      setLogoPreview(null);
    } finally {
      setUploadingLogo(false);
      e.target.value = '';
    }
  };

  const handleDeleteLogo = async () => {
    try {
      setUploadingLogo(true);
      const res = await api.deleteDormitoryLogo();
      if (res.success) {
        setSettings(prev => ({ ...prev, dormitoryLogo: '' }));
        setLogoPreview(null);
        window.dispatchEvent(new Event('settingsUpdated'));
        showToast('กลับไปใช้โลโก้เริ่มต้น (SB) เรียบร้อยแล้ว', 'success');
      }
    } catch (err) {
      showToast(err.message || 'ลบโลโก้ไม่สำเร็จ', 'error');
    } finally {
      setUploadingLogo(false);
    }
  };

  // General Settings Handlers
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setSettings(prev => ({
      ...prev,
      [name]: name === 'defaultWaterRate' || name === 'defaultElectricityRate' 
        ? Number(value) 
        : value
    }));
  };

  const handleSubmitSettings = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const res = await api.updateSettings(settings);
      if (res.success) {
        showToast('บันทึกการตั้งค่าสำเร็จ', 'success');
        // Trigger event to sync dynamic dormitoryName in Header & Sidebar
        window.dispatchEvent(new Event('settingsUpdated'));
      }
    } catch (err) {
      showToast(err.message || 'เกิดข้อผิดพลาดในการบันทึกข้อมูล', 'error');
    } finally {
      setSaving(false);
    }
  };

  // Admin Management Handlers
  const handleAdminInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setAdminFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleOpenAddAdminModal = () => {
    setEditingAdmin(null);
    setAdminFormData({
      name: '',
      email: '',
      password: '',
      isActive: true
    });
    setIsAdminModalOpen(true);
  };

  const handleOpenEditAdminModal = (admin) => {
    setEditingAdmin(admin);
    setAdminFormData({
      name: admin.name,
      email: admin.email,
      password: '', // blank by default when editing
      isActive: admin.isActive
    });
    setIsAdminModalOpen(true);
  };

  const handleAdminSubmit = async (e) => {
    e.preventDefault();
    try {
      let res;
      if (editingAdmin) {
        // filter password if blank during editing
        const updateData = { ...adminFormData };
        if (updateData.password.trim() === '') {
          delete updateData.password;
        }
        res = await api.updateUser(editingAdmin._id, updateData);
      } else {
        if (adminFormData.password.trim() === '') {
          showToast('กรุณาระบุรหัสผ่านสำหรับแอดมินใหม่', 'warning');
          return;
        }
        res = await api.createUser(adminFormData);
      }

      if (res.success) {
        showToast(editingAdmin ? 'แก้ไขข้อมูลแอดมินสำเร็จ' : 'เพิ่มแอดมินใหม่สำเร็จ', 'success');
        setIsAdminModalOpen(false);
        fetchAdmins();
      }
    } catch (err) {
      showToast(err.message || 'เกิดข้อผิดพลาดในการบันทึกข้อมูล', 'error');
    }
  };

  const handleDeleteAdmin = (id, name) => {
    triggerConfirm(
      `คุณต้องการลบสิทธิ์แอดมินของคุณ ${name} หรือไม่?\nการกระทำนี้ไม่สามารถย้อนกลับได้`,
      async () => {
        try {
          const res = await api.deleteUser(id);
          if (res.success) {
            showToast('ลบสิทธิ์แอดมินสำเร็จ', 'success');
            fetchAdmins();
          }
        } catch (err) {
          showToast(err.message || 'เกิดข้อผิดพลาดในการลบสิทธิ์แอดมิน', 'error');
        }
      }
    );
  };

  if (loading) {
    return (
      <div className="spinner-container">
        <div className="spinner"></div>
        <p style={{ color: 'var(--text-secondary)' }}>กำลังโหลดข้อมูลการตั้งค่า...</p>
      </div>
    );
  }

  return (
    <div style={{ width: '100%' }}>
      <div className="page-header">
        <div>
          <h2 className="page-title">ตั้งค่าระบบ</h2>
          <p className="page-subtitle">ตั้งค่าข้อมูลหอพัก อัตราค่าบริการ และจัดการบัญชีสิทธิ์การเข้าใช้งานระบบ</p>
        </div>
      </div>

      {/* Borderless Horizontal Tab Navigation */}
      <div className="settings-tabs">
        <button 
          onClick={() => setActiveTab('general')}
          className={`settings-tab-btn ${activeTab === 'general' ? 'settings-tab-btn-active' : ''}`}
          style={{
            background: 'none',
            border: 'none',
            borderBottom: activeTab === 'general' ? '2px solid var(--accent-primary)' : '2px solid transparent',
            color: activeTab === 'general' ? 'var(--text-primary)' : 'var(--text-secondary)',
            cursor: 'pointer',
            transition: 'var(--transition-fast)',
            marginBottom: '-3px'
          }}
        >
          ตั้งค่าทั่วไป
        </button>
        <button 
          onClick={() => setActiveTab('admins')}
          className={`settings-tab-btn ${activeTab === 'admins' ? 'settings-tab-btn-active' : ''}`}
          style={{
            background: 'none',
            border: 'none',
            borderBottom: activeTab === 'admins' ? '2px solid var(--accent-primary)' : '2px solid transparent',
            color: activeTab === 'admins' ? 'var(--text-primary)' : 'var(--text-secondary)',
            cursor: 'pointer',
            transition: 'var(--transition-fast)',
            marginBottom: '-3px'
          }}
        >
          จัดการบัญชีแอดมิน
        </button>
        <button 
          onClick={() => setActiveTab('integrations')}
          className={`settings-tab-btn ${activeTab === 'integrations' ? 'settings-tab-btn-active' : ''}`}
          style={{
            background: 'none',
            border: 'none',
            borderBottom: activeTab === 'integrations' ? '2px solid var(--accent-primary)' : '2px solid transparent',
            color: activeTab === 'integrations' ? 'var(--text-primary)' : 'var(--text-secondary)',
            cursor: 'pointer',
            transition: 'var(--transition-fast)',
            marginBottom: '-3px'
          }}
        >
          เชื่อมต่อ LINE OA & SlipOK
        </button>
      </div>

      {/* Tab Contents: General Settings */}
      {activeTab === 'general' && (
        error ? (
          <div className="glass-card" style={{ padding: '24px', color: 'var(--color-danger)' }}>{error}</div>
        ) : (
          <form onSubmit={handleSubmitSettings}>
            <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              <div style={{ maxWidth: '800px', width: '100%', display: 'flex', flexDirection: 'column', gap: '24px' }}>
                
                {/* Dormitory Info */}
                <div>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px', color: 'var(--text-primary)' }}>
                    <span style={{ color: 'var(--accent-primary)', display: 'flex', alignItems: 'center' }}><MdBusiness size={20} /></span>
                    ข้อมูลหอพัก
                  </h3>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    {/* Dormitory Logo Uploader */}
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label">โลโก้หอพัก <span style={{ fontSize: '0.78rem', fontWeight: 400, color: 'var(--text-muted)' }}>(แสดงที่เมนูซ้าย, ไอคอนแท็บเบราว์เซอร์, หน้าเข้าสู่ระบบ และหัวใบแจ้งหนี้)</span></label>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
                        <div style={{
                          width: '64px',
                          height: '64px',
                          borderRadius: '14px',
                          background: (logoPreview || settings.dormitoryLogo) ? 'var(--bg-secondary)' : 'var(--accent-gradient)',
                          border: '1px solid var(--border-color)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          overflow: 'hidden',
                          flexShrink: 0,
                          color: '#ffffff',
                          fontWeight: 800,
                          fontSize: '1.35rem',
                          fontFamily: 'var(--font-heading)',
                          boxShadow: (logoPreview || settings.dormitoryLogo) ? 'none' : 'var(--accent-glow)'
                        }}>
                          {(logoPreview || settings.dormitoryLogo) ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={logoPreview || settings.dormitoryLogo}
                              alt="โลโก้หอพัก"
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                          ) : (
                            'SB'
                          )}
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                            <label
                              className="btn btn-secondary"
                              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: uploadingLogo ? 'not-allowed' : 'pointer', padding: '8px 14px', fontSize: '0.85rem' }}
                            >
                              <MdImage size={16} />
                              {uploadingLogo ? 'กำลังอัปโหลด...' : 'เปลี่ยนโลโก้'}
                              <input
                                type="file"
                                accept="image/png,image/jpeg,image/webp"
                                style={{ display: 'none' }}
                                disabled={uploadingLogo}
                                onChange={handleLogoFileChange}
                              />
                            </label>

                            {settings.dormitoryLogo && (
                              <button
                                type="button"
                                className="btn btn-danger"
                                disabled={uploadingLogo}
                                onClick={handleDeleteLogo}
                                style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '8px 14px', fontSize: '0.85rem' }}
                              >
                                <MdDelete size={16} /> ใช้โลโก้เริ่มต้น
                              </button>
                            )}
                          </div>
                          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>
                            แนะนำรูปสี่เหลี่ยมจัตุรัส (PNG, JPG, WebP) ขนาดไม่เกิน 5 MB ระบบจะย่อขนาดให้อัตโนมัติ
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="form-grid-2">
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">ชื่อหอพัก *</label>
                        <input 
                          type="text" 
                          className="form-input" 
                          name="dormitoryName" 
                          value={settings.dormitoryName}
                          onChange={handleInputChange}
                          placeholder="เช่น หอพักแสนสุข" 
                          required
                        />
                      </div>

                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">เบอร์โทรศัพท์ติดต่อ</label>
                        <div style={{ position: 'relative' }}>
                          <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}>
                            <MdPhone size={18} />
                          </span>
                          <input 
                            type="text" 
                            className="form-input" 
                            name="phone" 
                            value={settings.phone}
                            onChange={handleInputChange}
                            placeholder="เช่น 081-234-5678"
                            style={{ paddingLeft: '38px' }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label">ที่อยู่หอพัก</label>
                      <textarea 
                        className="form-input" 
                        name="address" 
                        value={settings.address}
                        onChange={handleInputChange}
                        placeholder="เช่น 123/45 ถนนราชดำเนิน แขวงพระบรมมหาราชวัง เขตพระนคร กรุงเทพฯ"
                        rows="3"
                        style={{ resize: 'vertical', fontFamily: 'inherit' }}
                      />
                    </div>
                  </div>
                </div>

                <hr style={{ border: 'none', borderTop: '1px solid var(--border-color)', margin: '0' }} />

                {/* Default Rates */}
                <div>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px', color: 'var(--text-primary)' }}>
                    <span style={{ color: 'var(--accent-primary)', display: 'flex', alignItems: 'center' }}><MdSettings size={20} /></span>
                    อัตราค่าสาธารณูปโภคเริ่มต้น <span style={{ fontSize: '0.8rem', fontWeight: 400, color: 'var(--text-muted)', marginLeft: '4px' }}>(สำหรับสร้างห้องพักใหม่)</span>
                  </h3>

                  <div className="form-grid-2">
                    <div className="form-group">
                      <label className="form-label">ค่าน้ำเริ่มต้น (บาท/หน่วย) *</label>
                      <div style={{ position: 'relative' }}>
                        <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#3b82f6' }}>
                          <MdWaterDrop size={18} />
                        </span>
                        <input 
                          type="number" 
                          className="form-input" 
                          name="defaultWaterRate" 
                          value={settings.defaultWaterRate}
                          onChange={handleInputChange}
                          min="0"
                          required
                          style={{ paddingLeft: '38px' }}
                        />
                      </div>
                    </div>

                    <div className="form-group">
                      <label className="form-label">ค่าไฟเริ่มต้น (บาท/หน่วย) *</label>
                      <div style={{ position: 'relative' }}>
                        <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#eab308' }}>
                          <MdFlashOn size={18} />
                        </span>
                        <input 
                          type="number" 
                          className="form-input" 
                          name="defaultElectricityRate" 
                          value={settings.defaultElectricityRate}
                          onChange={handleInputChange}
                          min="0"
                          required
                          style={{ paddingLeft: '38px' }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <hr style={{ border: 'none', borderTop: '1px solid var(--border-color)', margin: '0' }} />

                {/* Payment Info: QR Code + Bank Account */}
                <div>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px', color: 'var(--text-primary)' }}>
                    <span style={{ color: '#10b981', display: 'flex', alignItems: 'center' }}><MdQrCode2 size={20} /></span>
                    ข้อมูลบัญชีรับชำระเงิน <span style={{ fontSize: '0.8rem', fontWeight: 400, color: 'var(--text-muted)', marginLeft: '4px' }}>(แสดงใน LINE เมื่อส่งบิล)</span>
                  </h3>

                  {/* QR Code Upload */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label">รูป QR Code สำหรับชำระเงิน</label>
                      <div style={{ display: 'flex', gap: '16px', alignItems: 'flex-start', flexWrap: 'wrap' }}>
                        {/* Preview */}
                        <div style={{
                          width: '160px',
                          height: '160px',
                          borderRadius: '12px',
                          border: '2px dashed var(--border-color)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          overflow: 'hidden',
                          background: 'var(--bg-secondary)',
                          flexShrink: 0
                        }}>
                          {(qrPreview || settings.paymentQrImage) ? (
                            <img 
                              src={qrPreview || settings.paymentQrImage} 
                              alt="QR Code" 
                              style={{ width: '100%', height: '100%', objectFit: 'contain' }} 
                            />
                          ) : (
                            <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '12px' }}>
                              <MdImage size={36} style={{ opacity: 0.4 }} />
                              <p style={{ fontSize: '0.75rem', margin: '8px 0 0' }}>ยังไม่มีรูป QR</p>
                            </div>
                          )}
                        </div>

                        {/* Upload/Delete Buttons */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          <label 
                            className="btn btn-secondary" 
                            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer', padding: '8px 16px', fontSize: '0.85rem' }}
                          >
                            <MdImage size={16} />
                            {uploadingQr ? 'กำลังอัพโหลด...' : 'เลือกรูป QR Code'}
                            <input 
                              type="file" 
                              accept="image/*" 
                              style={{ display: 'none' }}
                              disabled={uploadingQr}
                              onChange={async (e) => {
                                const file = e.target.files[0];
                                if (!file) return;
                                
                                // Validate file size (max 5MB)
                                if (file.size > 5 * 1024 * 1024) {
                                  showToast('ขนาดไฟล์ต้องไม่เกิน 5 MB', 'warning');
                                  return;
                                }

                                // Read file as base64
                                const reader = new FileReader();
                                reader.onload = async (ev) => {
                                  const base64 = ev.target.result;
                                  setQrPreview(base64);
                                  
                                  try {
                                    setUploadingQr(true);
                                    const res = await api.uploadPaymentQr(base64);
                                    if (res.success && res.data) {
                                      setSettings(prev => ({ ...prev, paymentQrImage: res.data.paymentQrImage }));
                                      setQrPreview(null);
                                      showToast('อัพโหลดรูป QR Code สำเร็จ', 'success');
                                    }
                                  } catch (err) {
                                    showToast(err.message || 'อัพโหลดรูป QR Code ไม่สำเร็จ', 'error');
                                    setQrPreview(null);
                                  } finally {
                                    setUploadingQr(false);
                                  }
                                };
                                reader.readAsDataURL(file);
                                // Reset input so same file can be re-selected
                                e.target.value = '';
                              }}
                            />
                          </label>
                          
                          {(settings.paymentQrImage) && (
                            <button 
                              type="button" 
                              className="btn btn-danger" 
                              style={{ padding: '8px 16px', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '6px' }}
                              onClick={async () => {
                                try {
                                  const res = await api.deletePaymentQr();
                                  if (res.success) {
                                    setSettings(prev => ({ ...prev, paymentQrImage: '' }));
                                    setQrPreview(null);
                                    showToast('ลบรูป QR Code สำเร็จ', 'success');
                                  }
                                } catch (err) {
                                  showToast(err.message || 'ลบรูป QR Code ไม่สำเร็จ', 'error');
                                }
                              }}
                            >
                              <MdDelete size={16} />
                              ลบรูป QR
                            </button>
                          )}

                          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>
                            รองรับไฟล์ PNG, JPG ขนาดไม่เกิน 5 MB
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Bank Account Fields */}
                    <div className="form-grid-2" style={{ marginTop: '4px' }}>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">ชื่อธนาคาร</label>
                        <div style={{ position: 'relative' }}>
                          <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}>
                            <MdAccountBalance size={18} />
                          </span>
                          <input 
                            type="text" 
                            className="form-input" 
                            name="bankName" 
                            value={settings.bankName}
                            onChange={handleInputChange}
                            placeholder="เช่น ธ.กสิกรไทย, ธ.ไทยพาณิชย์"
                            style={{ paddingLeft: '38px' }}
                          />
                        </div>
                      </div>

                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">ชื่อบัญชี</label>
                        <div style={{ position: 'relative' }}>
                          <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}>
                            <MdPerson size={18} />
                          </span>
                          <input 
                            type="text" 
                            className="form-input" 
                            name="bankAccountName" 
                            value={settings.bankAccountName}
                            onChange={handleInputChange}
                            placeholder="เช่น นายสมชาย ใจดี"
                            style={{ paddingLeft: '38px' }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="form-group" style={{ marginBottom: 0, maxWidth: '400px' }}>
                      <label className="form-label">เลขบัญชี / PromptPay</label>
                      <div style={{ position: 'relative' }}>
                        <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}>
                          <MdCreditCard size={18} />
                        </span>
                        <input 
                          type="text" 
                          className="form-input" 
                          name="bankAccountNumber" 
                          value={settings.bankAccountNumber}
                          onChange={handleInputChange}
                          placeholder="เช่น 123-4-56789-0 หรือ 081-234-5678"
                          style={{ paddingLeft: '38px' }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <hr style={{ border: 'none', borderTop: '1px solid var(--border-color)', margin: '0' }} />

                {/* Default Invoice Footer Notes */}
                <div>
                  <InvoiceNotesEditor
                    notes={settings.invoiceNotes}
                    onChange={(nextNotes) => setSettings(prev => ({ ...prev, invoiceNotes: nextNotes }))}
                    title="หมายเหตุท้ายใบแจ้งหนี้"
                    subtitle="(ค่าเริ่มต้นสำหรับใบแจ้งหนี้ทุกใบ — แก้ไข/เพิ่มหัวข้อได้)"
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '12px' }}>
                  <button 
                    type="submit" 
                    className="btn btn-primary" 
                    disabled={saving}
                    style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '12px 24px' }}
                  >
                    <MdSave size={20} />
                    {saving ? 'กำลังบันทึก...' : 'บันทึกการตั้งค่า'}
                  </button>
                </div>

              </div>
            </div>
          </form>
        )
      )}

      {/* Tab Contents: LINE OA & SlipOK Integrations */}
      {activeTab === 'integrations' && (
        <IntegrationsTab showToast={showToast} triggerConfirm={triggerConfirm} />
      )}

      {/* Tab Contents: Admin Management */}
      {activeTab === 'admins' && (
          <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--text-primary)', margin: 0 }}>
                <span style={{ color: 'var(--accent-primary)', display: 'flex', alignItems: 'center' }}><MdPerson size={22} /></span>
                รายชื่อบัญชีผู้ดูแลระบบ (Admins)
              </h3>
              <button className="btn btn-primary" onClick={handleOpenAddAdminModal} style={{ padding: '8px 16px', fontSize: '0.85rem' }}>
                <MdAdd size={18} /> เพิ่มบัญชีแอดมิน
              </button>
            </div>

            {adminsLoading ? (
              <div style={{ textAlign: 'center', padding: '24px' }}>กำลังโหลดรายชื่อแอดมิน...</div>
            ) : adminsError ? (
              <div style={{ color: 'var(--color-danger)' }}>{adminsError}</div>
            ) : (
              <>
                {/* Table layout for desktop */}
                <div className="custom-table-container desktop-only">
                  <table className="custom-table" style={{ minWidth: '700px' }}>
                    <thead>
                      <tr>
                        <th style={{ width: '25%', whiteSpace: 'nowrap' }}>ชื่อแอดมิน</th>
                        <th style={{ width: '35%', whiteSpace: 'nowrap' }}>อีเมล</th>
                        <th style={{ width: '20%', whiteSpace: 'nowrap' }}>สถานะ</th>
                        <th style={{ width: '20%', whiteSpace: 'nowrap' }}>การจัดการ</th>
                      </tr>
                    </thead>
                    <tbody>
                      {admins.length > 0 ? (
                        admins.map((admin) => (
                          <tr key={admin._id}>
                            <td style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <div style={{
                                  width: '32px',
                                  height: '32px',
                                  borderRadius: '50%',
                                  background: 'var(--accent-gradient)',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  fontWeight: 700,
                                  color: 'white',
                                  fontSize: '0.8rem',
                                  boxShadow: '0 0 6px rgba(99, 102, 241, 0.25)'
                                }}>
                                  {admin.name.charAt(0)}
                                </div>
                                <span>{admin.name}</span>
                              </div>
                            </td>
                            <td style={{ whiteSpace: 'nowrap', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{admin.email}</td>
                            <td>
                              <span className={`badge ${admin.isActive ? 'badge-success' : 'badge-danger'}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                                <span style={{ 
                                  width: '6px', 
                                  height: '6px', 
                                  borderRadius: '50%', 
                                  background: admin.isActive ? 'var(--color-success)' : 'var(--color-danger)',
                                  boxShadow: admin.isActive ? '0 0 8px var(--color-success)' : 'none',
                                  display: 'inline-block'
                                }}></span>
                                {admin.isActive ? 'ใช้งานปกติ' : 'ระงับการใช้งาน'}
                              </span>
                            </td>
                            <td>
                              <div style={{ display: 'flex', gap: '8px' }}>
                                <button 
                                  className="btn btn-secondary" 
                                  style={{ padding: '6px 12px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '4px' }}
                                  onClick={() => handleOpenEditAdminModal(admin)}
                                >
                                  <MdEdit size={14} /> แก้ไข
                                </button>
                                <button 
                                  className="btn btn-danger" 
                                  style={{ padding: '6px 12px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '4px' }}
                                  onClick={() => handleDeleteAdmin(admin._id, admin.name)}
                                >
                                  <MdDelete size={14} /> ลบ
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan="4" style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)' }}>
                            ไม่พบบัญชีผู้ดูแลระบบในระบบ
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Card layout for mobile/narrow screens */}
                <div className="mobile-only" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {admins.length > 0 ? (
                    admins.map((admin) => (
                      <div key={admin._id} className="mobile-card" style={{ padding: '16px', borderRadius: '12px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', borderBottom: '1px solid var(--border-color)', paddingBottom: '12px' }}>
                          <div style={{
                            width: '40px',
                            height: '40px',
                            borderRadius: '50%',
                            background: 'var(--accent-gradient)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 700,
                            color: 'white',
                            fontSize: '1rem',
                            boxShadow: '0 0 8px rgba(99, 102, 241, 0.25)'
                          }}>
                            {admin.name.charAt(0)}
                          </div>
                          <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0, flex: 1 }}>
                            <span style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {admin.name}
                            </span>
                            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {admin.email}
                            </span>
                          </div>
                          <span className={`badge ${admin.isActive ? 'badge-success' : 'badge-danger'}`} style={{ fontSize: '0.7rem' }}>
                            {admin.isActive ? 'ใช้งาน' : 'ระงับ'}
                          </span>
                        </div>
                        
                        <div style={{ display: 'flex', gap: '8px', paddingTop: '8px' }}>
                          <button 
                            className="btn btn-secondary" 
                            style={{ flex: 1, padding: '8px', fontSize: '0.85rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}
                            onClick={() => handleOpenEditAdminModal(admin)}
                          >
                            <MdEdit size={14} /> แก้ไข
                          </button>
                          <button 
                            className="btn btn-danger" 
                            style={{ flex: 1, padding: '8px', fontSize: '0.85rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}
                            onClick={() => handleDeleteAdmin(admin._id, admin.name)}
                          >
                            <MdDelete size={14} /> ลบ
                          </button>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)', background: 'var(--bg-secondary)', borderRadius: '12px' }}>
                      ไม่พบบัญชีผู้ดูแลระบบในระบบ
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}

      {/* Modal: Add/Edit Admin Account */}
      {isAdminModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '500px' }}>
            <div className="modal-header">
              <h3 className="modal-title">
                {editingAdmin ? `แก้ไขบัญชีผู้ใช้: ${editingAdmin.name}` : 'เพิ่มบัญชีผู้ดูแลระบบใหม่'}
              </h3>
              <button 
                type="button"
                className="modal-close-btn"
                onClick={() => setIsAdminModalOpen(false)}
                aria-label="ปิด"
              >
                <MdClose size={24} />
              </button>
            </div>
            
            <form onSubmit={handleAdminSubmit} className="modal-form">
              <div className="modal-body modal-body-form">
                
                <div className="form-group">
                  <label className="form-label">ชื่อผู้แสดงตัวตน *</label>
                  <div style={{ position: 'relative' }}>
                    <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}>
                      <MdPerson size={18} />
                    </span>
                    <input 
                      type="text" 
                      className="form-input" 
                      name="name" 
                      value={adminFormData.name}
                      onChange={handleAdminInputChange}
                      placeholder="เช่น สมชาย ใจดี" 
                      required
                      style={{ paddingLeft: '38px' }}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">อีเมลเข้าสู่ระบบ *</label>
                  <div style={{ position: 'relative' }}>
                    <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}>
                      <MdMail size={18} />
                    </span>
                    <input 
                      type="email" 
                      className="form-input" 
                      name="email" 
                      value={adminFormData.email}
                      onChange={handleAdminInputChange}
                      placeholder="เช่น admin@staybill.com" 
                      required
                      style={{ paddingLeft: '38px' }}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">
                    รหัสผ่าน {editingAdmin ? '' : '*'}
                  </label>
                  <div style={{ position: 'relative' }}>
                    <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}>
                      <MdLock size={18} />
                    </span>
                    <input 
                      type="password" 
                      className="form-input" 
                      name="password" 
                      value={adminFormData.password}
                      onChange={handleAdminInputChange}
                      placeholder={editingAdmin ? 'เว้นว่างไว้หากไม่ต้องการเปลี่ยนรหัสผ่าน' : 'ระบุรหัสผ่านความยาวอย่างน้อย 6 ตัวอักษร'} 
                      required={!editingAdmin}
                      style={{ paddingLeft: '38px' }}
                    />
                  </div>
                </div>

                <div className="form-group" style={{ marginTop: '8px' }}>
                  <label className="form-label" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', cursor: 'pointer', userSelect: 'none' }}>
                    <input 
                      type="checkbox" 
                      name="isActive" 
                      checked={adminFormData.isActive}
                      onChange={handleAdminInputChange}
                      style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                    />
                    <span style={{ fontSize: '0.9rem', color: 'var(--text-primary)' }}>เปิดใช้งานบัญชีนี้ (Active)</span>
                  </label>
                </div>

              </div>
              
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setIsAdminModalOpen(false)}>ยกเลิก</button>
                <button type="submit" className="btn btn-primary">บันทึกบัญชี</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Custom Toast Alert */}
      {toast.show && (
        <Toast 
          message={toast.message} 
          type={toast.type} 
          onClose={() => setToast(prev => ({ ...prev, show: false }))} 
        />
      )}

      {/* Custom Confirm Dialog */}
      {confirmState.show && (
        <ConfirmModal 
          message={confirmState.message} 
          onConfirm={() => {
            confirmState.onConfirm();
            setConfirmState(prev => ({ ...prev, show: false }));
          }}
          onCancel={() => setConfirmState(prev => ({ ...prev, show: false }))}
        />
      )}
    </div>
  );
}
