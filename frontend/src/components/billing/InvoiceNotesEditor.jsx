'use client';

import { MdAdd, MdDelete } from 'react-icons/md';

export default function InvoiceNotesEditor({
  notes = [],
  onChange,
  title = 'หมายเหตุท้ายใบแจ้งหนี้',
  subtitle = ''
}) {
  const safeNotes = Array.isArray(notes) ? notes : [];

  const handleItemChange = (index, value) => {
    const next = safeNotes.map((item, idx) => (idx === index ? value : item));
    onChange(next);
  };

  const handleAdd = () => {
    onChange([...safeNotes, '']);
  };

  const handleRemove = (index) => {
    onChange(safeNotes.filter((_, idx) => idx !== index));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
        <div>
          <span style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-primary)' }}>{title}</span>
          {subtitle && (
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginLeft: '6px' }}>{subtitle}</span>
          )}
        </div>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={handleAdd}
          style={{ padding: '6px 12px', fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
        >
          <MdAdd size={16} /> เพิ่มหัวข้อ
        </button>
      </div>

      {safeNotes.length === 0 ? (
        <div style={{
          fontSize: '0.82rem',
          color: 'var(--text-muted)',
          textAlign: 'center',
          padding: '12px',
          border: '1px dashed var(--border-color)',
          borderRadius: '10px',
          background: 'rgba(255,255,255,0.01)'
        }}>
          ยังไม่มีหัวข้อหมายเหตุ (กด &quot;+ เพิ่มหัวข้อ&quot; เพื่อเพิ่มข้อความท้ายใบแจ้งหนี้)
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {safeNotes.map((note, idx) => (
            <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{
                minWidth: '24px',
                fontSize: '0.85rem',
                fontWeight: 600,
                color: 'var(--text-secondary)',
                textAlign: 'right'
              }}>
                {idx + 1}.
              </span>
              <input
                type="text"
                className="form-input"
                value={note}
                onChange={(e) => handleItemChange(idx, e.target.value)}
                placeholder={`ข้อความหมายเหตุข้อที่ ${idx + 1}`}
                style={{ flex: 1, padding: '8px 12px', fontSize: '0.88rem' }}
              />
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => handleRemove(idx)}
                aria-label={`ลบหัวข้อที่ ${idx + 1}`}
                style={{ padding: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', height: '36px', width: '36px', flexShrink: 0 }}
              >
                <MdDelete size={16} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
