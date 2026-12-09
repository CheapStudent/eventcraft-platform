import { Plus, Trash2, Upload } from 'lucide-react';
import { useState } from 'react';
import api, { resolveAssetUrl } from '../../api/axios';

export default function SectionDataEditor({ section, onChange }) {
  const [uploadingIdx, setUploadingIdx] = useState(null);
  const data = section.data || {};

  function updateData(patch) {
    onChange({ ...section, data: { ...data, ...patch } });
  }

  function updateListItem(index, patch) {
    const items = [...(data.items || [])];
    items[index] = { ...items[index], ...patch };
    updateData({ items });
  }

  function addListItem(template) {
    const items = [...(data.items || []), template];
    updateData({ items });
  }

  function removeListItem(index) {
    const items = (data.items || []).filter((_, i) => i !== index);
    updateData({ items });
  }

  async function handleImageUpload(file, index, fieldName) {
    if (!file) return;
    setUploadingIdx(index);
    try {
      const formData = new FormData();
      formData.append('image', file);
      const res = await api.post('/upload/image', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      updateListItem(index, { [fieldName]: res.data.url });
    } finally {
      setUploadingIdx(null);
    }
  }

  return (
    <div className="mt-3 space-y-3 border-t border-slate-100 pt-3">
      <div>
        <label className="mb-1 block text-xs font-medium text-slate-600">Section Heading</label>
        <input
          type="text"
          value={section.title}
          onChange={(e) => onChange({ ...section, title: e.target.value })}
          className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
        />
      </div>

      {section.type === 'about' && (
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">
            About Content
          </label>
          <textarea
            rows={4}
            value={data.content || ''}
            onChange={(e) => updateData({ content: e.target.value })}
            placeholder="Describe what makes this event special..."
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
      )}

      {section.type === 'schedule' && (
        <div className="space-y-2.5">
          {(data.items || []).map((item, idx) => (
            <div key={idx} className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
              <div className="flex items-center justify-between gap-2">
                <input
                  type="text"
                  value={item.time || ''}
                  onChange={(e) => updateListItem(idx, { time: e.target.value })}
                  placeholder="10:00 AM"
                  className="w-28 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs"
                />
                <input
                  type="text"
                  value={item.title || ''}
                  onChange={(e) => updateListItem(idx, { title: e.target.value })}
                  placeholder="Session title"
                  className="flex-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs"
                />
                <button
                  type="button"
                  onClick={() => removeListItem(idx)}
                  className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <input
                type="text"
                value={item.speaker || ''}
                onChange={(e) => updateListItem(idx, { speaker: e.target.value })}
                placeholder="Speaker (optional)"
                className="w-full rounded border border-slate-300 bg-white px-2.5 py-1 text-xs"
              />
              <input
                type="text"
                value={item.description || ''}
                onChange={(e) => updateListItem(idx, { description: e.target.value })}
                placeholder="Short description (optional)"
                className="w-full rounded border border-slate-300 bg-white px-2.5 py-1 text-xs"
              />
            </div>
          ))}
          <button
            type="button"
            onClick={() => addListItem({ time: '', title: '', speaker: '', description: '' })}
            className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Schedule Slot</span>
          </button>
        </div>
      )}

      {section.type === 'speakers' && (
        <div className="space-y-2.5">
          {(data.items || []).map((speaker, idx) => (
            <div key={idx} className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={speaker.name || ''}
                  onChange={(e) => updateListItem(idx, { name: e.target.value })}
                  placeholder="Speaker Name"
                  className="flex-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs"
                />
                <input
                  type="text"
                  value={speaker.role || ''}
                  onChange={(e) => updateListItem(idx, { role: e.target.value })}
                  placeholder="Role / Company"
                  className="flex-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs"
                />
                <button
                  type="button"
                  onClick={() => removeListItem(idx)}
                  className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <input
                type="text"
                value={speaker.bio || ''}
                onChange={(e) => updateListItem(idx, { bio: e.target.value })}
                placeholder="Short bio"
                className="w-full rounded border border-slate-300 bg-white px-2.5 py-1 text-xs"
              />
              <div className="flex items-center gap-2">
                {speaker.photoUrl && (
                  <img
                    src={resolveAssetUrl(speaker.photoUrl)}
                    alt={speaker.name}
                    className="h-8 w-8 rounded-full object-cover"
                  />
                )}
                <label className="inline-flex cursor-pointer items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100">
                  <Upload className="h-3 w-3" />
                  <span>{uploadingIdx === idx ? 'Uploading...' : 'Upload Photo'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleImageUpload(e.target.files?.[0], idx, 'photoUrl')}
                  />
                </label>
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={() => addListItem({ name: '', role: '', bio: '', photoUrl: '' })}
            className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Speaker / Guest</span>
          </button>
        </div>
      )}

      {section.type === 'sponsors' && (
        <div className="space-y-2.5">
          {(data.items || []).map((sponsor, idx) => (
            <div key={idx} className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={sponsor.name || ''}
                  onChange={(e) => updateListItem(idx, { name: e.target.value })}
                  placeholder="Sponsor Name"
                  className="flex-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs"
                />
                <input
                  type="text"
                  value={sponsor.tier || ''}
                  onChange={(e) => updateListItem(idx, { tier: e.target.value })}
                  placeholder="Tier (Gold, Silver...)"
                  className="w-32 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs"
                />
                <button
                  type="button"
                  onClick={() => removeListItem(idx)}
                  className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="flex items-center gap-2">
                {sponsor.logoUrl && (
                  <img
                    src={resolveAssetUrl(sponsor.logoUrl)}
                    alt={sponsor.name}
                    className="h-7 max-w-[90px] object-contain"
                  />
                )}
                <label className="inline-flex cursor-pointer items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100">
                  <Upload className="h-3 w-3" />
                  <span>{uploadingIdx === idx ? 'Uploading...' : 'Upload Logo'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleImageUpload(e.target.files?.[0], idx, 'logoUrl')}
                  />
                </label>
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={() => addListItem({ name: '', tier: 'Partner', logoUrl: '' })}
            className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Sponsor</span>
          </button>
        </div>
      )}

      {section.type === 'venue' && (
        <div className="space-y-2">
          <div className="grid gap-2 sm:grid-cols-2">
            <select
              value={data.mode || 'offline'}
              onChange={(e) => updateData({ mode: e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
            >
              <option value="offline">Offline</option>
              <option value="online">Online</option>
            </select>
            <input
              type="text"
              value={data.venue || ''}
              onChange={(e) => updateData({ venue: e.target.value })}
              placeholder="Venue address or platform"
              className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
            />
          </div>
          <textarea
            rows={2}
            value={data.instructions || ''}
            onChange={(e) => updateData({ instructions: e.target.value })}
            placeholder="Directions, gate entry, or join instructions..."
            className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
          />
        </div>
      )}

      {section.type === 'faq' && (
        <div className="space-y-2.5">
          {(data.items || []).map((faq, idx) => (
            <div key={idx} className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={faq.question || ''}
                  onChange={(e) => updateListItem(idx, { question: e.target.value })}
                  placeholder="Question"
                  className="flex-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs"
                />
                <button
                  type="button"
                  onClick={() => removeListItem(idx)}
                  className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <textarea
                rows={2}
                value={faq.answer || ''}
                onChange={(e) => updateListItem(idx, { answer: e.target.value })}
                placeholder="Answer"
                className="w-full rounded border border-slate-300 bg-white px-2.5 py-1 text-xs"
              />
            </div>
          ))}
          <button
            type="button"
            onClick={() => addListItem({ question: '', answer: '' })}
            className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add FAQ</span>
          </button>
        </div>
      )}

      {section.type === 'contact' && (
        <div className="grid gap-2 sm:grid-cols-3">
          <input
            type="text"
            value={data.organizerName || ''}
            onChange={(e) => updateData({ organizerName: e.target.value })}
            placeholder="Organizer name"
            className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
          />
          <input
            type="email"
            value={data.email || ''}
            onChange={(e) => updateData({ email: e.target.value })}
            placeholder="Contact email"
            className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
          />
          <input
            type="tel"
            value={data.phone || ''}
            onChange={(e) => updateData({ phone: e.target.value })}
            placeholder="Contact phone"
            className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
          />
        </div>
      )}
    </div>
  );
}
