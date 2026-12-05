import React, { useState, useEffect } from 'react';
import {
  MapPin,
  Search,
  Plus,
  Edit2,
  Trash2,
  Loader2,
  Building2,
  CheckCircle2,
  XCircle,
  AlertCircle
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { AdminApi, Jurisdiction, Department } from '../services/adminApi';
import { useToast } from '../contexts/ToastContext';

export const AdminJurisdictionsPage: React.FC = () => {
  const toast = useToast();
  const [jurisdictions, setJurisdictions] = useState<Jurisdiction[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState('all');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Jurisdiction | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Form State
  const [formData, setFormData] = useState<Partial<Jurisdiction>>({
    code: '',
    name: '',
    name_si: '',
    name_ta: '',
    level: 'local_authority',
    province: 'Western',
    district: 'Colombo',
    council_type: 'Municipal Council',
    statutory_authority_id: 'CMC',
    active: true,
    notes: '',
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [jList, dList] = await Promise.all([
        AdminApi.getJurisdictions(),
        AdminApi.getDepartments(),
      ]);
      setJurisdictions(jList);
      setDepartments(dList);
    } catch (err: any) {
      toast.error('Failed to load statutory jurisdictions: ' + (err.message || String(err)));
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
      code: '',
      name: '',
      name_si: '',
      name_ta: '',
      level: 'local_authority',
      province: 'Western',
      district: 'Colombo',
      council_type: 'Municipal Council',
      statutory_authority_id: departments[0]?.id || 'CMC',
      active: true,
      notes: '',
    });
    setIsModalOpen(true);
  };

  const openEditModal = (item: Jurisdiction) => {
    setEditingItem(item);
    setFormData({ ...item });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.code || !formData.name) {
      toast.error('Code and Name are required fields.');
      return;
    }

    setSubmitting(true);
    try {
      if (editingItem) {
        await AdminApi.updateJurisdiction(editingItem.id, formData);
        toast.success(`Updated jurisdiction: ${formData.name}`);
      } else {
        await AdminApi.createJurisdiction(formData);
        toast.success(`Registered new statutory jurisdiction: ${formData.name}`);
      }
      setIsModalOpen(false);
      await fetchData();
    } catch (err: any) {
      toast.error('Operation failed: ' + (err.message || String(err)));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (item: Jurisdiction) => {
    if (!window.confirm(`Are you sure you want to delete jurisdiction: ${item.name}? This will affect boundary routing.`)) {
      return;
    }

    try {
      await AdminApi.deleteJurisdiction(item.id);
      toast.success(`Deleted jurisdiction: ${item.name}`);
      await fetchData();
    } catch (err: any) {
      toast.error('Failed to delete jurisdiction: ' + (err.message || String(err)));
    }
  };

  const filtered = jurisdictions.filter((j) => {
    const matchesSearch =
      j.name.toLowerCase().includes(search.toLowerCase()) ||
      j.code.toLowerCase().includes(search.toLowerCase()) ||
      (j.district && j.district.toLowerCase().includes(search.toLowerCase())) ||
      (j.province && j.province.toLowerCase().includes(search.toLowerCase()));

    const matchesLevel = levelFilter === 'all' || j.level === levelFilter;
    return matchesSearch && matchesLevel;
  });

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2.5">
            <MapPin className="w-6 h-6 text-sky-600" />
            Statutory Jurisdictions & Boundaries
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Configure administrative boundaries, municipal councils, and statutory authority demarcations across Sri Lanka.
          </p>
        </div>
        <Button onClick={openCreateModal} className="shrink-0 bg-sky-600 hover:bg-sky-500 text-white flex items-center gap-2 shadow-sm">
          <Plus className="w-4 h-4" />
          Add Jurisdiction
        </Button>
      </div>

      {/* Filter and Search Bar */}
      <Card className="border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="Search by code, council name, district, or province..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-3 py-2 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-sky-500"
            />
          </div>
          <select
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-800 focus:outline-none focus:border-sky-500"
          >
            <option value="all">All Administrative Levels</option>
            <option value="national">National Scope</option>
            <option value="province">Provinces</option>
            <option value="district">Districts</option>
            <option value="local_authority">Local Authorities (MC/UC/PS)</option>
            <option value="divisional_secretariat">Divisional Secretariats</option>
          </select>
        </div>
      </Card>

      {/* Jurisdictions Table */}
      <Card className="border-slate-200 bg-white shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-16 flex flex-col items-center justify-center space-y-3 text-slate-500">
            <Loader2 className="w-8 h-8 animate-spin text-sky-600" />
            <p className="text-sm font-mono">Loading statutory jurisdictions ledger...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center text-slate-500 space-y-2">
            <AlertCircle className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="font-semibold text-slate-700">No matching jurisdictions found</p>
            <p className="text-xs text-slate-400">Try adjusting your search criteria or add a new administrative unit.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-700">
              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Code / ID</th>
                  <th className="px-4 py-3">Name & Sinhala / Tamil</th>
                  <th className="px-4 py-3">Level & Type</th>
                  <th className="px-4 py-3">Province / District</th>
                  <th className="px-4 py-3">Bound Authority</th>
                  <th className="px-4 py-3 text-center">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-sans">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50 transition">
                    <td className="px-4 py-3.5 font-mono text-xs text-sky-600 font-semibold">
                      {item.code}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-slate-900">{item.name}</div>
                      {(item.name_si || item.name_ta) && (
                        <div className="text-xs text-slate-500 mt-0.5">
                          {item.name_si} {item.name_ta ? `• ${item.name_ta}` : ''}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge variant="outline" className="text-[11px] capitalize border-slate-200 bg-slate-100 text-slate-700">
                        {item.level.replace('_', ' ')}
                      </Badge>
                      {item.council_type && (
                        <div className="text-[11px] text-slate-500 mt-1">{item.council_type}</div>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-700">
                      {item.province || '—'} / {item.district || '—'}
                    </td>
                    <td className="px-4 py-3.5">
                      {item.statutory_authority_id ? (
                        <Badge variant="default" className="text-[11px] bg-slate-100 text-slate-700 border-slate-200">
                          {item.statutory_authority_id}
                        </Badge>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      {item.active ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3" /> Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">
                          <XCircle className="w-3 h-3" /> Inactive
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-sky-600 hover:bg-slate-100 transition"
                          title="Edit Jurisdiction"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                          title="Delete Jurisdiction"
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

      {/* Modal for Create/Edit */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-xl max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <MapPin className="w-5 h-5 text-sky-600" />
                {editingItem ? 'Edit Statutory Jurisdiction' : 'Add New Statutory Jurisdiction'}
              </h2>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                    Jurisdiction Code *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. LK-11-CMC"
                    value={formData.code || ''}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-sky-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                    Administrative Level *
                  </label>
                  <select
                    value={formData.level || 'local_authority'}
                    onChange={(e) => setFormData({ ...formData, level: e.target.value as any })}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-sky-500"
                  >
                    <option value="national">National Scope</option>
                    <option value="province">Province</option>
                    <option value="district">District</option>
                    <option value="local_authority">Local Authority (MC/UC/PS)</option>
                    <option value="divisional_secretariat">Divisional Secretariat</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                  Jurisdiction Name (English) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Colombo Municipal Council"
                  value={formData.name || ''}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-sky-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                    Sinhala Name (සිංහල)
                  </label>
                  <input
                    type="text"
                    placeholder="කොළඹ මහ නගර සභාව"
                    value={formData.name_si || ''}
                    onChange={(e) => setFormData({ ...formData, name_si: e.target.value })}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                    Tamil Name (தமிழ்)
                  </label>
                  <input
                    type="text"
                    placeholder="கொழும்பு மாநகர சபை"
                    value={formData.name_ta || ''}
                    onChange={(e) => setFormData({ ...formData, name_ta: e.target.value })}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                    Province
                  </label>
                  <input
                    type="text"
                    placeholder="Western"
                    value={formData.province || ''}
                    onChange={(e) => setFormData({ ...formData, province: e.target.value })}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                    District
                  </label>
                  <input
                    type="text"
                    placeholder="Colombo"
                    value={formData.district || ''}
                    onChange={(e) => setFormData({ ...formData, district: e.target.value })}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                    Council / Authority Type
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Municipal Council"
                    value={formData.council_type || ''}
                    onChange={(e) => setFormData({ ...formData, council_type: e.target.value })}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                    Bound Statutory Authority ID
                  </label>
                  <select
                    value={formData.statutory_authority_id || ''}
                    onChange={(e) => setFormData({ ...formData, statutory_authority_id: e.target.value })}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-sky-500 font-mono"
                  >
                    <option value="">No Bound Authority (None)</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.id} — {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                  Operational Notes & Demarcations
                </label>
                <textarea
                  rows={2}
                  placeholder="Boundary demarcation notes or legislative references..."
                  value={formData.notes || ''}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-sky-500"
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="jurisdiction_active"
                  checked={formData.active ?? true}
                  onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
                  className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                />
                <label htmlFor="jurisdiction_active" className="text-sm text-slate-700 font-medium">
                  Jurisdiction active for civic triage routing
                </label>
              </div>

              <div className="p-4 border-t border-slate-200 flex items-center justify-end gap-3 bg-slate-50 rounded-b-xl">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsModalOpen(false)}
                  className="border-slate-300 text-slate-700 hover:bg-slate-100"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={submitting}
                  className="bg-sky-600 hover:bg-sky-500 text-white"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                  {editingItem ? 'Save Changes' : 'Create Jurisdiction'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
