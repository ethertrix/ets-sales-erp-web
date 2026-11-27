'use client';

import { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Save, ShieldCheck, CheckCircle2, Trash2 } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { ResponsiveTable } from '@/components/ResponsiveTable';
import { ModalDialog } from '@/components/ModalDialog';
import { apiFetch, getStoredUser } from '@/lib/api';

type RoleType = 'admin' | 'sales_manager' | 'finance' | 'viewer';

interface PermissionRow {
  id: number;
  role: RoleType;
  moduleKey: string;
  moduleLabel: string;
  canView: boolean;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
}

interface ModuleDef {
  key: string;
  label: string;
}

interface UserItem {
  id: number;
  name: string;
  email: string;
  role: RoleType;
  isActive: boolean;
}

interface RoleDef {
  id: number;
  key: string;
  name: string;
  description: string;
}

const ROLE_LABELS: Record<RoleType, { title: string; desc: string }> = {
  admin: { title: 'Admin', desc: 'Full system & RBAC control' },
  sales_manager: { title: 'Sales Manager', desc: 'Products, Deals & Field Ops' },
  finance: { title: 'Finance', desc: 'Payments, Invoices & Renewals' },
  viewer: { title: 'Viewer', desc: 'Read-only reporting access' },
};

export default function RbacPage() {
  const currentUser = getStoredUser();
  const isAdmin = currentUser?.role === 'admin';

  const [roles, setRoles] = useState<RoleType[]>([]);
  const [modules, setModules] = useState<ModuleDef[]>([]);
  const [permissions, setPermissions] = useState<PermissionRow[]>([]);
  const [users, setUsers] = useState<UserItem[]>([]);
  const [roleDefs, setRoleDefs] = useState<RoleDef[]>([]);
  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<RoleDef | null>(null);
  const [rKey, setRKey] = useState('');
  const [rName, setRName] = useState('');
  const [rDesc, setRDesc] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [matrixRes, roleDefsRes] = await Promise.all([
        apiFetch<{
          roles: RoleType[];
          modules: ModuleDef[];
          permissions: PermissionRow[];
        }>('/api/rbac/matrix'),
        apiFetch<{ roles: RoleDef[] }>('/api/rbac/roles'),
      ]);
      setRoles(matrixRes.roles);
      setModules(matrixRes.modules);
      setPermissions(matrixRes.permissions);
      setRoleDefs(roleDefsRes.roles);

      if (isAdmin) {
        const usersRes = await apiFetch<{ users: UserItem[] }>('/api/rbac/users');
        setUsers(usersRes.users);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const togglePerm = (
    role: RoleType,
    moduleKey: string,
    field: 'canView' | 'canCreate' | 'canEdit' | 'canDelete'
  ) => {
    if (!isAdmin) return;
    if (role === 'admin' && moduleKey === 'rbac' && (field === 'canView' || field === 'canEdit')) {
      return;
    }
    setSavedMsg('');
    setPermissions((prev) =>
      prev.map((p) => {
        if (p.role === role && p.moduleKey === moduleKey) {
          return { ...p, [field]: !p[field] };
        }
        return p;
      })
    );
  };

  const handleSaveMatrix = async () => {
    setSaving(true);
    setSavedMsg('');
    try {
      const res = await apiFetch<{ permissions: PermissionRow[] }>('/api/rbac/matrix', {
        method: 'PUT',
        body: JSON.stringify({
          updates: permissions.map((p) => ({
            role: p.role,
            moduleKey: p.moduleKey,
            canView: p.canView,
            canCreate: p.canCreate,
            canEdit: p.canEdit,
            canDelete: p.canDelete,
          })),
        }),
      });
      setPermissions(res.permissions);
      setSavedMsg('RBAC permissions matrix saved to PostgreSQL.');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to save RBAC matrix');
    } finally {
      setSaving(false);
    }
  };

  const handleRoleChange = async (userId: number, role: RoleType) => {
    try {
      await apiFetch(`/api/rbac/users/${userId}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role }),
      });
      await loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to update user role');
    }
  };

  const handleSaveRoleDef = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingRole) {
        await apiFetch(`/api/rbac/roles/${editingRole.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ name: rName, description: rDesc }),
        });
      } else {
        await apiFetch('/api/rbac/roles', {
          method: 'POST',
          body: JSON.stringify({ key: rKey, name: rName, description: rDesc }),
        });
      }
      setRoleModalOpen(false);
      await loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to save role');
    }
  };

  const handleDeleteRoleDef = async (r: RoleDef) => {
    if (!confirm(`Delete role "${r.name}"?`)) return;
    await apiFetch(`/api/rbac/roles/${r.id}`, { method: 'DELETE' });
    await loadData();
  };

  const getPerm = (role: RoleType, moduleKey: string) =>
    permissions.find((p) => p.role === role && p.moduleKey === moduleKey);

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-6 h-6 text-indigo-600" />
              RBAC Matrix &amp; Module Access Control
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Configure View, Create, Edit, and Delete permissions across all ERP roles and modules.
            </p>
          </div>
          {isAdmin && (
            <button
              type="button"
              onClick={handleSaveMatrix}
              disabled={saving}
              className="px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 inline-flex items-center gap-2 self-start disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save RBAC Matrix'}
            </button>
          )}
        </div>

        {savedMsg && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            {savedMsg}
          </div>
        )}

        {/* Role Overview Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {roles.map((r) => {
            const countView = permissions.filter((p) => p.role === r && p.canView).length;
            return (
              <div key={r} className="p-4 rounded-2xl bg-white border border-slate-200">
                <div className="font-bold text-slate-900 text-sm">{ROLE_LABELS[r].title}</div>
                <div className="text-xs text-slate-500 mt-0.5">{ROLE_LABELS[r].desc}</div>
                <div className="text-xs font-semibold text-indigo-600 mt-2">
                  {countView} / {modules.length} modules accessible
                </div>
              </div>
            );
          })}
        </div>

        {/* Interactive Permission Matrix */}
        {loading ? (
          <div className="h-72 rounded-2xl bg-white border border-slate-200 animate-pulse" />
        ) : (
          <ResponsiveTable
            caption="Role-based access control matrix"
            headers={['ERP Module', ...roles.map((r) => ROLE_LABELS[r].title)]}
          >
            {modules.map((mod) => (
              <tr key={mod.key}>
                <th>
                  <div className="font-semibold text-slate-900">{mod.label}</div>
                  <div className="text-[11px] font-mono font-normal text-slate-400">
                    {mod.key}
                  </div>
                </th>
                {roles.map((role) => {
                  const p = getPerm(role, mod.key);
                  if (!p) return <td key={role}>—</td>;
                  return (
                    <td key={role} data-label={ROLE_LABELS[role].title}>
                      <div className="flex flex-wrap gap-2">
                        {(
                          [
                            { key: 'canView', short: 'V', label: 'View' },
                            { key: 'canCreate', short: 'C', label: 'Create' },
                            { key: 'canEdit', short: 'E', label: 'Edit' },
                            { key: 'canDelete', short: 'D', label: 'Delete' },
                          ] as const
                        ).map((perm) => (
                          <label
                            key={perm.key}
                            title={`${ROLE_LABELS[role].title}: ${perm.label} ${mod.label}`}
                            className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold border cursor-pointer select-none ${
                              p[perm.key]
                                ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                                : 'bg-slate-50 text-slate-400 border-slate-200'
                            }`}
                          >
                            <input
                              type="checkbox"
                              disabled={!isAdmin}
                              checked={p[perm.key]}
                              onChange={() => togglePerm(role, mod.key, perm.key)}
                              className="accent-indigo-600 w-3.5 h-3.5"
                            />
                            <span>{perm.short}</span>
                          </label>
                        ))}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </ResponsiveTable>
        )}

        {/* Team Role Assignment */}
        {isAdmin && users.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-base font-semibold text-slate-900">
              Portal User Role Assignments
            </h2>
            <ResponsiveTable
              caption="Portal user role assignments"
              headers={['Name', 'Email', 'Assigned Role', 'Status']}
            >
              {users.map((u) => (
                <tr key={u.id}>
                  <th>{u.name}</th>
                  <td data-label="Email">{u.email}</td>
                  <td data-label="Assigned Role">
                    <select
                      aria-label={`Role for ${u.name}`}
                      className="erp-input py-1 min-h-9 text-xs max-w-44"
                      value={u.role}
                      onChange={(e) => handleRoleChange(u.id, e.target.value as RoleType)}
                    >
                      {roles.map((r) => (
                        <option key={r} value={r}>
                          {ROLE_LABELS[r].title}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td data-label="Status">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {u.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                </tr>
              ))}
            </ResponsiveTable>
          </div>
        )}

        {/* Roles Master (Single source of truth for multi-role employees & descriptions) */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Organization Roles &amp; Descriptions ({roleDefs.length})
              </h2>
              <p className="text-xs text-slate-500">
                Central role definitions used across HR multi-role employee assignments, Sales Team, and Support.
              </p>
            </div>
            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setEditingRole(null);
                  setRKey('');
                  setRName('');
                  setRDesc('');
                  setRoleModalOpen(true);
                }}
                className="px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" /> Add Role
              </button>
            )}
          </div>
          <ResponsiveTable
            caption="Organization role definitions"
            headers={['Role Name', 'Key', 'Description', 'Actions']}
          >
            {roleDefs.map((rd) => (
              <tr key={rd.id}>
                <th>{rd.name}</th>
                <td data-label="Key" className="font-mono text-xs text-slate-600">{rd.key}</td>
                <td data-label="Description" className="text-xs text-slate-700 whitespace-normal">{rd.description}</td>
                <td data-label="Actions">
                  {isAdmin ? (
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingRole(rd);
                          setRKey(rd.key);
                          setRName(rd.name);
                          setRDesc(rd.description);
                          setRoleModalOpen(true);
                        }}
                        className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteRoleDef(rd)}
                        className="p-1.5 rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    '—'
                  )}
                </td>
              </tr>
            ))}
          </ResponsiveTable>
        </div>
      </div>

      <ModalDialog
        open={roleModalOpen}
        onClose={() => setRoleModalOpen(false)}
        title={editingRole ? `Edit Role — ${editingRole.name}` : 'Add Organization Role'}
      >
        <form onSubmit={handleSaveRoleDef} className="space-y-4">
          {!editingRole && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Role Key *</label>
              <input className="erp-input" required placeholder="e.g. sales_trainer" value={rKey} onChange={(e) => setRKey(e.target.value)} />
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Role Name *</label>
            <input className="erp-input" required placeholder="e.g. Sales Trainer" value={rName} onChange={(e) => setRName(e.target.value)} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Role Description *</label>
            <textarea className="erp-input" rows={3} required value={rDesc} onChange={(e) => setRDesc(e.target.value)} />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setRoleModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm">Cancel</button>
            <button type="submit" className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold">Save Role</button>
          </div>
        </form>
      </ModalDialog>
    </AppShell>
  );
}
