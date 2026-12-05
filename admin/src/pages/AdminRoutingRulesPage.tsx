import React, { useEffect, useState, useMemo } from 'react';
import {
  Scale,
  BookOpen,
  RefreshCw,
  AlertCircle,
  Plus,
  Pencil,
  Trash2,
  X,
  Save,
  AlertTriangle
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { AdminApi, RoutingRule, Department, formatAdminApiError } from '../services/adminApi';
import { useToast } from '../contexts/ToastContext';

interface RuleFormData {
  id: string;
  incident_category: string;
  jurisdiction_type: string;
  department_id: string;
  priority: number;
  statutory_act: string;
  description: string;
  match_patterns_raw: string;
  private_boundary_keywords_raw: string;
}

const emptyRuleForm: RuleFormData = {
  id: '',
  incident_category: 'Road Infrastructure',
  jurisdiction_type: 'national_highway',
  department_id: 'rda',
  priority: 1,
  statutory_act: '',
  description: '',
  match_patterns_raw: '',
  private_boundary_keywords_raw: '',
};

export const AdminRoutingRulesPage: React.FC = () => {
  const toast = useToast();
  const [rules, setRules] = useState<RoutingRule[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Form modal state
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState<RuleFormData>(emptyRuleForm);
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Delete modal state
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deletingRule, setDeletingRule] = useState<RoutingRule | null>(null);
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);

  const loadData = () => {
    setLoading(true);
    setError(null);

    Promise.all([
      AdminApi.getRoutingRules(),
      AdminApi.getDepartments(),
    ])
      .then(([rulesData, deptsData]) => {
        setRules(rulesData || []);
        setDepartments(deptsData || []);
        setError(null);
      })
      .catch((err) => {
        const msg = formatAdminApiError(err);
        setError(msg);
        toast.error(msg, { title: 'Failed to Load Routing Rules' });
      })
      .finally(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    loadData();
  }, []);

  const deptMap = useMemo(() => {
    const map = new Map<string, Department>();
    departments.forEach((d) => map.set(d.id.toLowerCase(), d));
    return map;
  }, [departments]);

  const handleOpenAddModal = () => {
    setIsEditing(false);
    setFormData({
      ...emptyRuleForm,
      id: `RULE_${Date.now().toString().slice(-6)}`,
      department_id: departments[0]?.id || 'rda',
    });
    setFormError(null);
    setIsFormModalOpen(true);
  };

  const handleOpenEditModal = (rule: RoutingRule) => {
    setIsEditing(true);
    setFormData({
      id: rule.id,
      incident_category: rule.incident_category || 'Road Infrastructure',
      jurisdiction_type: rule.jurisdiction_type || 'general',
      department_id: rule.department_id || 'rda',
      priority: rule.priority || 1,
      statutory_act: rule.statutory_act || '',
      description: rule.description || '',
      match_patterns_raw: (rule.match_patterns || []).join(', '),
      private_boundary_keywords_raw: (rule.private_boundary_keywords || []).join(', '),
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
        throw new Error('Rule Identifier (ID) is required.');
      }
      if (!formData.statutory_act.trim()) {
        throw new Error('Statutory Parliamentary Act reference is required.');
      }
      if (!formData.description.trim()) {
        throw new Error('Demarcation criteria description is required.');
      }

      const match_patterns = formData.match_patterns_raw
        .split(',')
        .map((p) => p.trim())
        .filter((p) => p.length > 0);

      const private_boundary_keywords = formData.private_boundary_keywords_raw
        .split(',')
        .map((k) => k.trim())
        .filter((k) => k.length > 0);

      const payload: Partial<RoutingRule> = {
        id: formData.id.trim(),
        incident_category: formData.incident_category.trim(),
        jurisdiction_type: formData.jurisdiction_type.trim(),
        department_id: formData.department_id.trim().toLowerCase(),
        priority: Number(formData.priority) || 1,
        statutory_act: formData.statutory_act.trim(),
        description: formData.description.trim(),
        match_patterns,
        private_boundary_keywords,
        verification_status: 'verified',
      };

      if (isEditing) {
        await AdminApi.updateRoutingRule(formData.id, payload);
        toast.success(`Statutory rule '${formData.id}' updated successfully!`, {
          title: 'Rule Updated',
        });
      } else {
        await AdminApi.createRoutingRule(payload);
        toast.success(`Statutory rule '${formData.id}' created successfully!`, {
          title: 'Rule Created',
        });
      }

      setIsFormModalOpen(false);
      loadData();
    } catch (err: any) {
      const msg = formatAdminApiError(err);
      setFormError(msg);
      toast.error(msg, { title: 'Submission Failed' });
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleOpenDeleteModal = (rule: RoutingRule) => {
    setDeletingRule(rule);
    setIsDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!deletingRule) return;
    setDeleteSubmitting(true);

    try {
      await AdminApi.deleteRoutingRule(deletingRule.id);
      toast.success(`Routing rule '${deletingRule.id}' removed successfully.`, {
        title: 'Rule Deleted',
      });
      setIsDeleteModalOpen(false);
      setDeletingRule(null);
      loadData();
    } catch (err: any) {
      const msg = formatAdminApiError(err);
      toast.error(msg, { title: 'Deletion Failed' });
    } finally {
      setDeleteSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Sri Lanka Statutory Routing Rules & Acts</h1>
          <p className="text-xs text-slate-500 mt-1">
            The legal statutes and parliamentary acts implemented by CivicSense to assign public authority jurisdiction without citizen ambiguity.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <div className="flex items-center space-x-2 text-xs font-mono text-slate-600 bg-slate-100 border border-slate-200 px-3 py-1.5 rounded-lg w-fit">
            <BookOpen className="w-3.5 h-3.5 text-sky-600" />
            <span>Rules: {rules.length}</span>
          </div>

          <Button variant="outline" size="sm" onClick={loadData} isLoading={loading} className="border-slate-200 text-slate-700 bg-white hover:bg-slate-50">
            <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
            <span>Refresh</span>
          </Button>

          <Button
            size="sm"
            className="bg-sky-600 hover:bg-sky-700 text-white font-semibold shadow-sm"
            onClick={handleOpenAddModal}
          >
            <Plus className="w-3.5 h-3.5 mr-1.5" />
            <span>Add Rule</span>
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="p-12 text-center text-slate-400 space-y-3">
          <RefreshCw className="w-6 h-6 animate-spin mx-auto text-sky-400" />
          <p className="text-sm">Loading statutory routing rules from civic database...</p>
        </div>
      ) : error ? (
        <div className="p-6 rounded-xl bg-red-950/40 border border-red-800/60 text-red-300 flex items-center space-x-3">
          <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
          <div>
            <p className="font-semibold text-sm">{error}</p>
            <p className="text-xs text-red-400 mt-0.5">Please verify the civic backend is active and reachable.</p>
          </div>
        </div>
      ) : rules.length === 0 ? (
        <div className="p-8 text-center text-slate-500 bg-white rounded-xl border border-slate-200 shadow-sm">
          No statutory rules registered in database.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {rules.map((rule, idx) => {
            const dept = deptMap.get(rule.department_id.toLowerCase());
            const deptName = dept?.name || rule.department_id.toUpperCase();

            return (
              <Card key={rule.id || idx} className="hover:border-slate-300 transition flex flex-col justify-between">
                <CardHeader className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-200">
                      Priority: {rule.priority}
                    </span>

                    <div className="flex items-center space-x-2">
                      <span className="flex items-center space-x-1 text-[11px] text-amber-700 font-mono">
                        <Scale className="w-3.5 h-3.5" />
                        <span>{rule.id}</span>
                      </span>

                      <button
                        onClick={() => handleOpenEditModal(rule)}
                        className="p-1.5 text-slate-400 hover:text-sky-700 hover:bg-sky-50 rounded-lg transition"
                        title="Edit Statutory Rule"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>

                      <button
                        onClick={() => handleOpenDeleteModal(rule)}
                        className="p-1.5 text-slate-400 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition"
                        title="Delete Statutory Rule"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <CardTitle className="text-base capitalize">
                      {rule.incident_category.replace(/_/g, ' ')} — {rule.jurisdiction_type.replace(/_/g, ' ')}
                    </CardTitle>
                    <CardDescription className="text-slate-600 font-medium">
                      {deptName}
                    </CardDescription>
                  </div>

                  <div className="p-2 bg-amber-50 rounded-lg border border-amber-200 text-xs text-amber-800 font-mono">
                    {rule.statutory_act}
                  </div>
                </CardHeader>

                <CardContent className="pt-0 space-y-3">
                  <div className="space-y-1.5 text-xs text-slate-600">
                    <span className="font-semibold text-slate-800 block">Demarcation & Routing Criteria:</span>
                    <p className="leading-relaxed bg-slate-50 p-2.5 rounded-lg border border-slate-200 text-slate-700">
                      {rule.description}
                    </p>
                  </div>

                  {rule.match_patterns && rule.match_patterns.length > 0 && (
                    <div className="space-y-1 text-xs">
                      <span className="font-semibold text-slate-600 text-[11px] block">Statutory Match Patterns:</span>
                      <div className="flex flex-wrap gap-1.5">
                        {rule.match_patterns.map((pat, pIdx) => (
                          <span
                            key={pIdx}
                            className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-[10px] font-mono text-slate-700"
                          >
                            {pat}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {rule.private_boundary_keywords && rule.private_boundary_keywords.length > 0 && (
                    <div className="space-y-1 text-xs">
                      <span className="font-semibold text-rose-700 text-[11px] block">Private Boundary Keywords:</span>
                      <div className="flex flex-wrap gap-1.5">
                        {rule.private_boundary_keywords.map((kw, kIdx) => (
                          <span
                            key={kIdx}
                            className="px-2 py-0.5 rounded bg-rose-50 border border-rose-200 text-[10px] font-mono text-rose-700"
                          >
                            {kw}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add / Edit Statutory Rule Modal */}
      {isFormModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden my-8">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-sky-50 border border-sky-200 rounded-xl text-sky-600">
                  <Scale className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    {isEditing ? `Edit Statutory Rule: ${formData.id}` : 'Create Statutory Routing Rule'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Define statutory boundary criteria, legal act references, and department routing mappings.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsFormModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition"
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
                {/* Rule ID */}
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Rule Identifier (ID) *</label>
                  <input
                    type="text"
                    value={formData.id}
                    disabled={isEditing}
                    onChange={(e) => setFormData({ ...formData, id: e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, '') })}
                    placeholder="e.g. RULE_RDA_HIGHWAY"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-mono placeholder:text-slate-400 focus:outline-none focus:border-sky-500 disabled:opacity-50"
                    required
                  />
                </div>

                {/* Priority */}
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Evaluation Priority *</label>
                  <input
                    type="number"
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: parseInt(e.target.value) || 1 })}
                    min={1}
                    max={100}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-mono placeholder:text-slate-400 focus:outline-none focus:border-sky-500"
                    required
                  />
                  <span className="text-[10px] text-slate-500 mt-0.5 block">Lower number = evaluated first</span>
                </div>

                {/* Incident Category */}
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Incident Category *</label>
                  <input
                    type="text"
                    value={formData.incident_category}
                    onChange={(e) => setFormData({ ...formData, incident_category: e.target.value })}
                    placeholder="e.g. Road Infrastructure, Water & Sanitation"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-sky-500"
                    required
                  />
                </div>

                {/* Jurisdiction Type */}
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Jurisdiction Type *</label>
                  <input
                    type="text"
                    value={formData.jurisdiction_type}
                    onChange={(e) => setFormData({ ...formData, jurisdiction_type: e.target.value })}
                    placeholder="e.g. national_highway, provincial_road, public_main"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-mono placeholder:text-slate-400 focus:outline-none focus:border-sky-500"
                    required
                  />
                </div>

                {/* Assigned Department */}
                <div className="sm:col-span-2">
                  <label className="block text-slate-700 font-semibold mb-1">Assigned Statutory Authority *</label>
                  <select
                    value={formData.department_id}
                    onChange={(e) => setFormData({ ...formData, department_id: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 focus:outline-none focus:border-sky-500"
                    required
                  >
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.id.toUpperCase()})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Statutory Parliamentary Act */}
                <div className="sm:col-span-2">
                  <label className="block text-slate-700 font-semibold mb-1">Statutory Act & Legal Ordinance Reference *</label>
                  <input
                    type="text"
                    value={formData.statutory_act}
                    onChange={(e) => setFormData({ ...formData, statutory_act: e.target.value })}
                    placeholder="e.g. Road Development Authority Act No. 73 of 1981, Section 8"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-sky-500"
                    required
                  />
                </div>

                {/* Demarcation & Routing Criteria */}
                <div className="sm:col-span-2">
                  <label className="block text-slate-700 font-semibold mb-1">Demarcation & Routing Criteria *</label>
                  <textarea
                    rows={3}
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Specific criteria determining statutory jurisdiction (e.g. road class, asset boundary, before/after customer meter)..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-sky-500 leading-relaxed"
                    required
                  />
                </div>

                {/* Match Patterns (comma separated) */}
                <div className="sm:col-span-2">
                  <label className="block text-slate-700 font-semibold mb-1">Statutory Match Patterns (Comma Separated)</label>
                  <textarea
                    rows={2}
                    value={formData.match_patterns_raw}
                    onChange={(e) => setFormData({ ...formData, match_patterns_raw: e.target.value })}
                    placeholder="e.g. galle road, kandy road, route a1, route a2, high level road, basnayake mawatha"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-mono placeholder:text-slate-400 focus:outline-none focus:border-sky-500"
                  />
                  <span className="text-[10px] text-slate-500 mt-0.5 block">Keywords used by the deterministic routing engine to identify this jurisdiction.</span>
                </div>

                {/* Private Boundary Keywords */}
                <div className="sm:col-span-2">
                  <label className="block text-slate-700 font-semibold mb-1">Private Boundary Keywords (Comma Separated)</label>
                  <textarea
                    rows={2}
                    value={formData.private_boundary_keywords_raw}
                    onChange={(e) => setFormData({ ...formData, private_boundary_keywords_raw: e.target.value })}
                    placeholder="e.g. domestic meter, tap, indoor, house, compound, private garden"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-mono placeholder:text-slate-400 focus:outline-none focus:border-sky-500"
                  />
                  <span className="text-[10px] text-slate-500 mt-0.5 block">Keywords indicating personal/private demarcation that overrides public routing.</span>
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
                  className="border-slate-200 text-slate-700 bg-white hover:bg-slate-50"
                >
                  Cancel
                </Button>

                <Button
                  type="submit"
                  size="sm"
                  isLoading={formSubmitting}
                  className="bg-sky-600 hover:bg-sky-700 text-white font-semibold"
                >
                  <Save className="w-3.5 h-3.5 mr-1.5" />
                  <span>{isEditing ? 'Save Rule Changes' : 'Create Statutory Rule'}</span>
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Rule Confirmation Modal */}
      {isDeleteModalOpen && deletingRule && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center space-x-3">
              <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-600">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Delete Statutory Routing Rule?</h3>
                <p className="text-xs text-slate-500">This action will remove the rule from the statutory routing engine.</p>
              </div>
            </div>

            <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-200">
              Are you sure you want to delete <strong className="text-slate-900 font-mono">{deletingRule.id}</strong>?
              <br />
              <span className="text-slate-500 mt-1 block">Act: {deletingRule.statutory_act}</span>
            </p>

            <div className="flex items-center justify-end space-x-3 pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsDeleteModalOpen(false)}
                disabled={deleteSubmitting}
                className="border-slate-200 text-slate-700 bg-white hover:bg-slate-50"
              >
                Cancel
              </Button>

              <Button
                size="sm"
                onClick={handleConfirmDelete}
                isLoading={deleteSubmitting}
                className="bg-rose-600 hover:bg-rose-700 text-white font-semibold"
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
