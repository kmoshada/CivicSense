import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Phone,
  Mail,
  Clock,
  ShieldCheck,
  ChevronRight,
  Filter,
  RefreshCw,
  AlertCircle,
  Plus,
  Pencil,
  Trash2,
  X,
  Save,
  Globe,
  Building2,
  AlertTriangle
} from 'lucide-react';
import { AdminApi, Department, formatAdminApiError } from '../services/adminApi';
import { useAdminAuth } from '../contexts/AdminAuthContext';
import { useToast } from '../contexts/ToastContext';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';

interface DepartmentFormData {
  id: string;
  name: string;
  name_si: string;
  ministry: string;
  category: string;
  hotline: string;
  official_phone: string;
  official_email: string;
  official_website: string;
  jurisdiction: string;
  response_sla_hours: number | '';
  description: string;
}

const emptyFormData: DepartmentFormData = {
  id: '',
  name: '',
  name_si: '',
  ministry: '',
  category: '',
  hotline: '',
  official_phone: '',
  official_email: '',
  official_website: '',
  jurisdiction: '',
  response_sla_hours: '',
  description: '',
};

export const AdminDepartmentsPage: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const { setActiveDepartmentFilter } = useAdminAuth();
  const [departments, setDepartments] = useState<Department[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal states
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState<DepartmentFormData>(emptyFormData);
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Delete modal state
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deletingDept, setDeletingDept] = useState<Department | null>(null);
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);

  const loadDepartments = () => {
    setIsLoading(true);
    setError(null);
    AdminApi.getDepartments()
      .then(setDepartments)
      .catch((err: any) => {
        const msg = formatAdminApiError(err);
        setError(msg);
        toast.error(msg, { title: 'Failed to Load Departments' });
      })
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    loadDepartments();
  }, []);

  const handleOpenAddModal = () => {
    setIsEditing(false);
    setFormData(emptyFormData);
    setFormError(null);
    setIsFormModalOpen(true);
  };

  const handleOpenEditModal = (dept: Department) => {
    setIsEditing(true);
    setFormData({
      id: dept.id,
      name: dept.name || '',
      name_si: dept.name_si || '',
      ministry: dept.ministry || '',
      category: dept.category || 'Infrastructure',
      hotline: dept.hotline || '',
      official_phone: dept.official_phone || dept.phone || '',
      official_email: dept.official_email || dept.contact_email || '',
      official_website: dept.official_website || dept.website || '',
      jurisdiction: dept.jurisdiction || '',
      response_sla_hours: dept.response_sla_hours ?? '',
      description: dept.description || '',
    });
    setFormError(null);
    setIsFormModalOpen(true);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormSubmitting(true);
    setFormError(null);

    try {
      if (!formData.id.trim()) {
        throw new Error('Department Identifier (ID) is required.');
      }
      if (!formData.name.trim()) {
        throw new Error('Department name is required.');
      }
      if (!formData.jurisdiction.trim()) {
        throw new Error('Legal Jurisdiction scope is required.');
      }

      const payload: Partial<Department> = {
        id: formData.id.trim().toLowerCase(),
        name: formData.name.trim(),
        name_si: formData.name_si.trim(),
        ministry: formData.ministry.trim(),
        category: formData.category.trim(),
        hotline: formData.hotline.trim(),
        phone: formData.official_phone.trim(),
        official_phone: formData.official_phone.trim(),
        official_email: formData.official_email.trim(),
        contact_email: formData.official_email.trim(),
        official_website: formData.official_website.trim(),
        website: formData.official_website.trim(),
        jurisdiction: formData.jurisdiction.trim(),
        ...(formData.response_sla_hours === ''
          ? {}
          : { response_sla_hours: Number(formData.response_sla_hours) }),
        description: formData.description.trim(),
        verification_status: 'verified',
      };

      if (isEditing) {
        await AdminApi.updateDepartment(formData.id, payload);
        toast.success(`Authority '${formData.name}' updated successfully!`, {
          title: 'Mandate Updated',
        });
      } else {
        await AdminApi.createDepartment(payload);
        toast.success(`Statutory authority '${formData.name}' registered successfully!`, {
          title: 'Authority Registered',
        });
      }

      setIsFormModalOpen(false);
      loadDepartments();
    } catch (err: any) {
      const msg = formatAdminApiError(err);
      setFormError(msg);
      toast.error(msg, { title: 'Submission Failed' });
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleOpenDeleteModal = (dept: Department) => {
    setDeletingDept(dept);
    setIsDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!deletingDept) return;
    setDeleteSubmitting(true);

    try {
      await AdminApi.deleteDepartment(deletingDept.id);
      toast.success(`Department '${deletingDept.name}' removed from registry.`, {
        title: 'Authority Deleted',
      });
      setIsDeleteModalOpen(false);
      setDeletingDept(null);
      loadDepartments();
    } catch (err: any) {
      const msg = formatAdminApiError(err);
      toast.error(msg, { title: 'Deletion Failed' });
    } finally {
      setDeleteSubmitting(false);
    }
  };

  const handleFilterDepartment = (deptId: string) => {
    setActiveDepartmentFilter(deptId);
    navigate('/');
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Public Authorities & Statutory Mandates</h1>
          <p className="text-xs text-slate-500 mt-1">
            Registered Sri Lankan ministries, provincial councils, and statutory agencies authorized for public incident remediation.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <Button variant="outline" size="sm" onClick={loadDepartments} isLoading={isLoading}>
            <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
            <span>Refresh</span>
          </Button>

          <Button
            size="sm"
            className="bg-sky-600 hover:bg-sky-500 text-white font-semibold shadow-sm"
            onClick={handleOpenAddModal}
          >
            <Plus className="w-3.5 h-3.5 mr-1.5" />
            <span>Add Authority</span>
          </Button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Department Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {departments.map((dept) => (
          <Card key={dept.id} className="flex flex-col justify-between hover:border-slate-300 transition">
            <CardHeader className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs px-2.5 py-0.5 rounded bg-slate-100 text-sky-700 font-bold border border-slate-200">
                  {dept.id.toUpperCase()}
                </span>

                <div className="flex items-center space-x-1">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center space-x-1 mr-1">
                    <ShieldCheck className="w-3 h-3" />
                    <span>Verified</span>
                  </span>

                  <button
                    onClick={() => handleOpenEditModal(dept)}
                    className="p-1.5 text-slate-400 hover:text-sky-700 hover:bg-slate-100 rounded-lg transition"
                    title="Edit Authority"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={() => handleOpenDeleteModal(dept)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                    title="Delete Authority"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div>
                <CardTitle className="text-base">{dept.name}</CardTitle>
                {dept.name_si && <p className="text-xs font-sinhala text-slate-500 mt-0.5">{dept.name_si}</p>}
                {dept.ministry && <p className="text-[10px] text-slate-500 uppercase tracking-wider mt-1">{dept.ministry}</p>}
              </div>

              <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                {dept.description}
              </p>
            </CardHeader>

            <CardContent className="space-y-4 pt-0">
              {/* Statutory Jurisdiction Box */}
              <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200 text-xs space-y-1">
                <span className="text-[10px] uppercase font-bold text-slate-500">Legal Jurisdiction</span>
                <p className="text-[11px] text-slate-700 font-mono line-clamp-2">{dept.jurisdiction}</p>
              </div>

              {/* Contact Information & SLA */}
              <div className="space-y-1.5 text-xs">
                {(dept.official_phone || dept.hotline) && (
                  <div className="flex items-center space-x-2 text-slate-700">
                    <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>Hotline: {dept.hotline || dept.official_phone}</span>
                  </div>
                )}
                {(dept.official_email || dept.contact_email) && (
                  <div className="flex items-center space-x-2 text-slate-700">
                    <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="font-mono text-[11px] truncate">{dept.official_email || dept.contact_email}</span>
                  </div>
                )}
                <div className="flex items-center space-x-2 text-slate-500">
                  <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>
                    {dept.response_sla_hours == null
                      ? 'Response SLA not configured'
                      : `Response SLA: ${dept.response_sla_hours} hours`}
                  </span>
                </div>
              </div>

              {/* Action Button */}
              <Button
                variant="outline"
                size="sm"
                className="w-full text-sky-700 hover:text-sky-900 hover:bg-sky-50 border-sky-200"
                onClick={() => handleFilterDepartment(dept.id)}
              >
                <Filter className="w-3.5 h-3.5 mr-1.5" />
                <span>Filter Triage Queue</span>
                <ChevronRight className="w-3.5 h-3.5 ml-auto" />
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Add / Edit Department Modal Dialog */}
      {isFormModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden my-8">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-sky-50 border border-sky-200 rounded-xl text-sky-600">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    {isEditing ? `Edit Authority: ${formData.id.toUpperCase()}` : 'Register New Statutory Authority'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {isEditing
                      ? 'Update department mandate, official contacts, and legal jurisdiction.'
                      : 'Add a new public department or ministry to the national routing registry.'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsFormModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleFormSubmit} className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
              {formError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Department Code / ID */}
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Authority ID / Code *</label>
                  <input
                    type="text"
                    value={formData.id}
                    disabled={isEditing}
                    onChange={(e) => setFormData({ ...formData, id: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '') })}
                    placeholder="Unique department identifier"
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-mono placeholder:text-slate-400 focus:outline-none focus:border-sky-500 disabled:opacity-50"
                    required
                  />
                  <span className="text-[10px] text-slate-500 mt-0.5 block">Unique slug for routing engine (e.g. sl_police)</span>
                </div>

                {/* Category */}
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Category</label>
                  <input
                    type="text"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    placeholder="Department category"
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-sky-500"
                  />
                </div>

                {/* English Name */}
                <div className="sm:col-span-2">
                  <label className="block text-slate-700 font-semibold mb-1">Authority Name (English) *</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Department name"
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-sky-500"
                    required
                  />
                </div>

                {/* Sinhala Name */}
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Authority Name (Sinhala)</label>
                  <input
                    type="text"
                    value={formData.name_si}
                    onChange={(e) => setFormData({ ...formData, name_si: e.target.value })}
                    placeholder="Department name in Sinhala"
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-sinhala placeholder:text-slate-400 focus:outline-none focus:border-sky-500"
                  />
                </div>

                {/* Ministry */}
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Ministry / Parent Body</label>
                  <input
                    type="text"
                    value={formData.ministry}
                    onChange={(e) => setFormData({ ...formData, ministry: e.target.value })}
                    placeholder="Parent organization"
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-sky-500"
                  />
                </div>

                {/* Hotline */}
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Emergency Hotline</label>
                  <input
                    type="text"
                    value={formData.hotline}
                    onChange={(e) => setFormData({ ...formData, hotline: e.target.value })}
                    placeholder="Emergency contact number"
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-mono placeholder:text-slate-400 focus:outline-none focus:border-sky-500"
                  />
                </div>

                {/* Landline / Phone */}
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Official Telephone</label>
                  <input
                    type="text"
                    value={formData.official_phone}
                    onChange={(e) => setFormData({ ...formData, official_phone: e.target.value })}
                    placeholder="Official telephone number"
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-mono placeholder:text-slate-400 focus:outline-none focus:border-sky-500"
                  />
                </div>

                {/* Official Email */}
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Official Contact Email</label>
                  <input
                    type="email"
                    value={formData.official_email}
                    onChange={(e) => setFormData({ ...formData, official_email: e.target.value })}
                    placeholder="Official email address"
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-mono placeholder:text-slate-400 focus:outline-none focus:border-sky-500"
                  />
                </div>

                {/* Website */}
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Official Website</label>
                  <input
                    type="text"
                    value={formData.official_website}
                    onChange={(e) => setFormData({ ...formData, official_website: e.target.value })}
                    placeholder="Official website URL"
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-sky-500"
                  />
                </div>

                {/* Response SLA */}
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Response SLA (Hours)</label>
                  <input
                    type="number"
                    value={formData.response_sla_hours}
                    onChange={(e) => {
                      const value = e.target.value;
                      setFormData({
                        ...formData,
                        response_sla_hours: value === '' ? '' : Number(value),
                      });
                    }}
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-mono placeholder:text-slate-400 focus:outline-none focus:border-sky-500"
                    min={1}
                    max={168}
                  />
                </div>

                {/* Legal Jurisdiction */}
                <div className="sm:col-span-2">
                  <label className="block text-slate-700 font-semibold mb-1">Legal Jurisdiction Scope *</label>
                  <textarea
                    rows={2}
                    value={formData.jurisdiction}
                    onChange={(e) => setFormData({ ...formData, jurisdiction: e.target.value })}
                    placeholder="Describe the verified jurisdiction scope"
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-sky-500 leading-relaxed"
                    required
                  />
                </div>

                {/* Description */}
                <div className="sm:col-span-2">
                  <label className="block text-slate-700 font-semibold mb-1">Statutory Mandate & Description</label>
                  <textarea
                    rows={3}
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Detailed statutory role, responsibilities, and remediation scope..."
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-sky-500 leading-relaxed"
                  />
                </div>
              </div>

              {/* Modal Footer Actions */}
              <div className="pt-4 border-t border-slate-200 flex items-center justify-end space-x-3">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsFormModalOpen(false)}
                  disabled={formSubmitting}
                >
                  Cancel
                </Button>

                <Button
                  type="submit"
                  size="sm"
                  isLoading={formSubmitting}
                  className="bg-sky-600 hover:bg-sky-500 text-white font-semibold"
                >
                  <Save className="w-3.5 h-3.5 mr-1.5" />
                  <span>{isEditing ? 'Save Changes' : 'Register Authority'}</span>
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal Dialog */}
      {isDeleteModalOpen && deletingDept && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center space-x-3">
              <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-600">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Delete Statutory Authority?</h3>
                <p className="text-xs text-slate-500">This action will remove the department from the civic registry.</p>
              </div>
            </div>

            <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-200">
              Are you sure you want to delete <strong className="text-slate-900">{deletingDept.name}</strong> (<span className="font-mono text-sky-600">{deletingDept.id.toUpperCase()}</span>)?
              This will also impact citizen incident routing and emergency hotlines referencing this authority.
            </p>

            <div className="flex items-center justify-end space-x-3 pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsDeleteModalOpen(false)}
                disabled={deleteSubmitting}
              >
                Cancel
              </Button>

              <Button
                size="sm"
                onClick={handleConfirmDelete}
                isLoading={deleteSubmitting}
                className="bg-rose-600 hover:bg-rose-500 text-white font-semibold"
              >
                <Trash2 className="w-3.5 h-3.5 mr-1.5" />
                <span>Confirm Delete</span>
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
