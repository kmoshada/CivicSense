import React, { useState, useEffect } from 'react';
import {
  PhoneCall,
  Search,
  Plus,
  Edit2,
  Trash2,
  Loader2,
  Phone,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Clock,
  ShieldCheck
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { AdminApi, EmergencyService } from '../services/adminApi';
import { useToast } from '../contexts/ToastContext';

export const AdminEmergencyHotlinesPage: React.FC = () => {
  const toast = useToast();
  const [hotlines, setHotlines] = useState<EmergencyService[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<EmergencyService | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Form State
  const [formData, setFormData] = useState<Partial<EmergencyService>>({
    name: '',
    name_si: '',
    name_ta: '',
    short_code: '',
    alternate_numbers: [],
    category: 'police',
    operator: '',
    jurisdiction_scope: 'Island-wide (National)',
    is_toll_free: true,
    available_24_7: true,
    priority: 1,
    description: '',
    verified: true,
  });

  const [altNumString, setAltNumString] = useState('');

  const fetchData = async () => {
    setLoading(true);
    try {
      const data = await AdminApi.getEmergencyServices();
      setHotlines(data);
    } catch (err: any) {
      toast.error('Failed to load emergency hotlines: ' + (err.message || String(err)));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const openCreateModal = () => {
    setEditingItem(null);
    setFormData({
      name: '',
      name_si: '',
      name_ta: '',
      short_code: '',
      alternate_numbers: [],
      category: 'police',
      operator: '',
      jurisdiction_scope: 'Island-wide (National)',
      is_toll_free: true,
      available_24_7: true,
      priority: 1,
      description: '',
      verified: true,
    });
    setAltNumString('');
    setIsModalOpen(true);
  };

  const openEditModal = (item: EmergencyService) => {
    setEditingItem(item);
    setFormData({ ...item });
    setAltNumString((item.alternate_numbers || []).join(', '));
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.short_code) {
      toast.error('Hotline Name and Short Code are required.');
      return;
    }

    setSubmitting(true);
    try {
      const altNumbers = altNumString
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const payload = {
        ...formData,
        alternate_numbers: altNumbers,
      };

      if (editingItem) {
        await AdminApi.updateEmergencyService(editingItem.id, payload);
        toast.success(`Updated emergency hotline: ${formData.short_code}`);
      } else {
        await AdminApi.createEmergencyService(payload);
        toast.success(`Created new emergency hotline: ${formData.short_code}`);
      }
      setIsModalOpen(false);
      await fetchData();
    } catch (err: any) {
      toast.error('Operation failed: ' + (err.message || String(err)));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (item: EmergencyService) => {
    if (!window.confirm(`Are you sure you want to delete hotline ${item.short_code} (${item.name})?`)) {
      return;
    }

    try {
      await AdminApi.deleteEmergencyService(item.id);
      toast.success(`Deleted emergency hotline: ${item.short_code}`);
      await fetchData();
    } catch (err: any) {
      toast.error('Failed to delete hotline: ' + (err.message || String(err)));
    }
  };

  const filtered = hotlines.filter((h) => {
    const matchesSearch =
      h.name.toLowerCase().includes(search.toLowerCase()) ||
      h.short_code.includes(search) ||
      h.operator.toLowerCase().includes(search.toLowerCase());

    const matchesCat = catFilter === 'all' || h.category === catFilter;
    return matchesSearch && matchesCat;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2.5">
            <PhoneCall className="w-6 h-6 text-rose-400" />
            National Emergency Services & Hotlines
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Authoritative registry of Sri Lankan rapid response hotlines, dispatch services, and utility helplines.
          </p>
        </div>
        <Button onClick={openCreateModal} className="shrink-0 bg-rose-600 hover:bg-rose-500 text-white flex items-center gap-2">
          <Plus className="w-4 h-4" />
          Add Emergency Hotline
        </Button>
      </div>

      {/* Filter and Search Bar */}
      <Card className="border-slate-800 bg-slate-900/60 p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="Search by hotline code (e.g. 119, 1990), service name, or operator..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-950/80 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-rose-500"
            />
          </div>
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="bg-slate-950/80 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-rose-500 capitalize"
          >
            <option value="all">All Service Categories</option>
            <option value="police">Police & Law Enforcement</option>
            <option value="medical">Medical & Ambulance</option>
            <option value="disaster">Disaster Management</option>
            <option value="fire">Fire & Rescue</option>
            <option value="utilities">Essential Utilities</option>
            <option value="child_women_protection">Child & Women Protection</option>
            <option value="general">General Support</option>
          </select>
        </div>
      </Card>

      {/* Hotlines Table */}
      <Card className="border-slate-800 bg-slate-900/60 overflow-hidden">
        {loading ? (
          <div className="py-16 flex flex-col items-center justify-center space-y-3 text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin text-rose-400" />
            <p className="text-sm font-mono">Loading emergency hotlines database...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center text-slate-400 space-y-2">
            <AlertCircle className="w-8 h-8 text-slate-500 mx-auto" />
            <p className="font-semibold text-slate-300">No matching hotlines found</p>
            <p className="text-xs text-slate-500">Try adjusting your filters or register a new rapid response line.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-300">
              <thead className="bg-slate-950/60 text-xs uppercase tracking-wider text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="px-4 py-3">Hotline Code</th>
                  <th className="px-4 py-3">Service Name</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Operator</th>
                  <th className="px-4 py-3">Features</th>
                  <th className="px-4 py-3 text-center">Verified</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-sans">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-800/40 transition">
                    <td className="px-4 py-3.5">
                      <div className="font-mono text-base font-bold text-rose-400 flex items-center gap-1.5">
                        <Phone className="w-4 h-4 text-rose-500" />
                        {item.short_code}
                      </div>
                      {item.alternate_numbers && item.alternate_numbers.length > 0 && (
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          Alt: {item.alternate_numbers.join(', ')}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-slate-100">{item.name}</div>
                      {(item.name_si || item.name_ta) && (
                        <div className="text-xs text-slate-400 mt-0.5">
                          {item.name_si} {item.name_ta ? `• ${item.name_ta}` : ''}
                        </div>
                      )}
                      {item.description && (
                        <div className="text-xs text-slate-500 mt-1 line-clamp-1">{item.description}</div>
                      )}
                    </td>
                    <td className="px-4 py-3.5 capitalize">
                      <Badge variant="outline" className="text-[11px] border-slate-700 bg-slate-950/60">
                        {item.category.replace('_', ' ')}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-300">
                      <div>{item.operator}</div>
                      <div className="text-[10px] text-slate-500 mt-0.5">{item.jurisdiction_scope}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap gap-1">
                        {item.is_toll_free && (
                          <span className="text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-1.5 py-0.5 rounded">
                            Toll-Free
                          </span>
                        )}
                        {item.available_24_7 && (
                          <span className="text-[10px] bg-sky-500/10 text-sky-400 border border-sky-500/20 px-1.5 py-0.5 rounded flex items-center gap-0.5">
                            <Clock className="w-2.5 h-2.5" /> 24/7
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      {item.verified ? (
                        <span title="Statutorily Verified Hotline">
                          <ShieldCheck className="w-4 h-4 text-emerald-400 mx-auto" />
                        </span>
                      ) : (
                        <span title="Unverified">
                          <AlertCircle className="w-4 h-4 text-amber-400 mx-auto" />
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-sky-400 hover:bg-slate-800 transition"
                          title="Edit Hotline"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition"
                          title="Delete Hotline"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl w-full max-w-xl max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="p-5 border-b border-slate-800 flex items-center justify-between">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <PhoneCall className="w-5 h-5 text-rose-400" />
                {editingItem ? 'Edit Emergency Hotline' : 'Register New Emergency Hotline'}
              </h2>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-white text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                    Hotline Short Code *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 119 or 1990"
                    value={formData.short_code || ''}
                    onChange={(e) => setFormData({ ...formData, short_code: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-rose-500 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                    Category *
                  </label>
                  <select
                    value={formData.category || 'police'}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value as any })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-rose-500 capitalize"
                  >
                    <option value="police">Police & Law Enforcement</option>
                    <option value="medical">Medical & Ambulance</option>
                    <option value="disaster">Disaster Management</option>
                    <option value="fire">Fire & Rescue</option>
                    <option value="utilities">Essential Utilities</option>
                    <option value="child_women_protection">Child & Women Protection</option>
                    <option value="general">General Support</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                  Service Name (English) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Sri Lanka Police Emergency Operations"
                  value={formData.name || ''}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-rose-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                    Sinhala Name (සිංහල)
                  </label>
                  <input
                    type="text"
                    placeholder="ශ්‍රී ලංකා පොලිස් හදිසි ඇමතුම්"
                    value={formData.name_si || ''}
                    onChange={(e) => setFormData({ ...formData, name_si: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-rose-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                    Tamil Name (தமிழ்)
                  </label>
                  <input
                    type="text"
                    placeholder="இலங்கை பொலிஸ் அவசர பிரிவு"
                    value={formData.name_ta || ''}
                    onChange={(e) => setFormData({ ...formData, name_ta: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-rose-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                    Operating Agency / Department
                  </label>
                  <input
                    type="text"
                    placeholder="Sri Lanka Police / Ministry of Public Security"
                    value={formData.operator || ''}
                    onChange={(e) => setFormData({ ...formData, operator: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-rose-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                    Jurisdiction Scope
                  </label>
                  <input
                    type="text"
                    placeholder="Island-wide (National)"
                    value={formData.jurisdiction_scope || ''}
                    onChange={(e) => setFormData({ ...formData, jurisdiction_scope: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-rose-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                  Alternate Contact Numbers (comma-separated)
                </label>
                <input
                  type="text"
                  placeholder="011-2433333, 011-2421111"
                  value={altNumString}
                  onChange={(e) => setAltNumString(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-rose-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                  Description / Rapid Response Instructions
                </label>
                <textarea
                  rows={2}
                  placeholder="Instructions for citizen callers or triage operators..."
                  value={formData.description || ''}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-rose-500"
                />
              </div>

              <div className="grid grid-cols-3 gap-4 pt-2">
                <label className="flex items-center gap-2 text-xs text-slate-300">
                  <input
                    type="checkbox"
                    checked={formData.is_toll_free ?? true}
                    onChange={(e) => setFormData({ ...formData, is_toll_free: e.target.checked })}
                    className="rounded border-slate-800 bg-slate-950 text-rose-500 focus:ring-rose-500"
                  />
                  Toll-Free Call
                </label>

                <label className="flex items-center gap-2 text-xs text-slate-300">
                  <input
                    type="checkbox"
                    checked={formData.available_24_7 ?? true}
                    onChange={(e) => setFormData({ ...formData, available_24_7: e.target.checked })}
                    className="rounded border-slate-800 bg-slate-950 text-rose-500 focus:ring-rose-500"
                  />
                  24/7 Operations
                </label>

                <label className="flex items-center gap-2 text-xs text-slate-300">
                  <input
                    type="checkbox"
                    checked={formData.verified ?? true}
                    onChange={(e) => setFormData({ ...formData, verified: e.target.checked })}
                    className="rounded border-slate-800 bg-slate-950 text-rose-500 focus:ring-rose-500"
                  />
                  Statutorily Verified
                </label>
              </div>

              <div className="p-4 border-t border-slate-800 flex items-center justify-end gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsModalOpen(false)}
                  className="border-slate-800 text-slate-300"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={submitting}
                  className="bg-rose-600 hover:bg-rose-500 text-white"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                  {editingItem ? 'Save Changes' : 'Register Hotline'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
