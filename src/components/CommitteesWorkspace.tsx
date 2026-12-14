/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Dasinya Private School — School Committees Workspace (لجنة)
 * Exam Committee, Checking Committee, Registration Committee, Discipline & Safety Committees.
 * Admin: Create/edit committees, assign Chairperson & Teachers, add action tasks & guidelines.
 * Teachers: View & follow assigned committees, duties, meeting schedule, and checklist progress.
 */

import React, { useMemo, useState } from 'react';
import {
  COMMITTEE_CATEGORY_LABELS,
  CommitteeCategory,
  CommitteeMember,
  CommitteeMemberRole,
  CommitteeTask,
  SchoolCommittee,
} from '../data/committees';
import { TEACHER_ACCOUNTS } from '../data/teacherPortal';
import { Language } from '../lib/translations';
import {
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  Eye,
  EyeOff,
  Plus,
  Printer,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';

interface CommitteesWorkspaceProps {
  committees: SchoolCommittee[];
  isAdmin: boolean;
  language: Language;
  teacherId?: string;
  teacherName?: string;
  onSaveCommittees?: (next: SchoolCommittee[]) => void;
}

export const CommitteesWorkspace: React.FC<CommitteesWorkspaceProps> = ({
  committees,
  isAdmin,
  language,
  teacherId,
  teacherName,
  onSaveCommittees,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | CommitteeCategory>('ALL');
  const [onlyMine, setOnlyMine] = useState<boolean>(false);
  const [editingCommittee, setEditingCommittee] = useState<SchoolCommittee | null>(null);
  const [newTaskDraftById, setNewTaskDraftById] = useState<Record<string, string>>({});

  const visibleCommittees = useMemo(() => {
    return committees.filter((c) => {
      if (!isAdmin && (!c.visibleToTeachers || c.status === 'archived')) return false;
      if (categoryFilter !== 'ALL' && c.category !== categoryFilter) return false;
      if (!isAdmin && onlyMine && teacherId) {
        return c.members.some((m) => m.teacherId === teacherId);
      }
      return true;
    });
  }, [committees, isAdmin, categoryFilter, onlyMine, teacherId]);

  const myCommittees = useMemo(() => {
    if (!teacherId) return [];
    return committees.filter(
      (c) =>
        c.status === 'active' &&
        c.visibleToTeachers &&
        c.members.some((m) => m.teacherId === teacherId)
    );
  }, [committees, teacherId]);

  const commit = (next: SchoolCommittee[]) => {
    if (onSaveCommittees) onSaveCommittees(next);
  };

  const handleToggleTask = (committeeId: string, taskId: string) => {
    const target = committees.find((c) => c.id === committeeId);
    if (!target) return;
    // Teachers can check off tasks on committees they are members of; Admin can check off any task
    const isMember = Boolean(teacherId && target.members.some((m) => m.teacherId === teacherId));
    if (!isAdmin && !isMember) return;

    commit(
      committees.map((c) =>
        c.id !== committeeId
          ? c
          : {
              ...c,
              updatedAt: new Date().toISOString(),
              tasks: c.tasks.map((t) =>
                t.id === taskId ? { ...t, completed: !t.completed } : t
              ),
            }
      )
    );
  };

  const handleAddQuickTask = (committeeId: string) => {
    if (!isAdmin) return;
    const text = (newTaskDraftById[committeeId] || '').trim();
    if (!text) return;
    const newTask: CommitteeTask = {
      id: `ct-${Date.now()}`,
      titleEn: text,
      titleKu: text,
      titleAr: text,
      dueDate: new Date().toISOString().slice(0, 10),
      completed: false,
    };
    commit(
      committees.map((c) =>
        c.id === committeeId
          ? { ...c, updatedAt: new Date().toISOString(), tasks: [...c.tasks, newTask] }
          : c
      )
    );
    setNewTaskDraftById((prev) => ({ ...prev, [committeeId]: '' }));
  };

  const handleOpenCreateModal = () => {
    if (!isAdmin) return;
    setEditingCommittee({
      id: `com-${Date.now()}`,
      category: 'exam',
      nameEn: '',
      nameKu: '',
      nameAr: '',
      descriptionEn: '',
      descriptionKu: '',
      descriptionAr: '',
      academicYear: '2026–2027',
      status: 'active',
      visibleToTeachers: true,
      meetingSchedule: 'Weekly • 10:00 AM',
      members: [],
      tasks: [],
      guidelinesEn: [],
      updatedAt: new Date().toISOString(),
    });
  };

  const handleSaveCommitteeModal = () => {
    if (!isAdmin || !editingCommittee || !editingCommittee.nameEn.trim()) return;
    const cleaned: SchoolCommittee = {
      ...editingCommittee,
      nameKu: editingCommittee.nameKu.trim() || editingCommittee.nameEn.trim(),
      nameAr: editingCommittee.nameAr.trim() || editingCommittee.nameEn.trim(),
      descriptionKu:
        editingCommittee.descriptionKu.trim() || editingCommittee.descriptionEn.trim(),
      descriptionAr:
        editingCommittee.descriptionAr.trim() || editingCommittee.descriptionEn.trim(),
      updatedAt: new Date().toISOString(),
    };

    const exists = committees.some((c) => c.id === cleaned.id);
    commit(
      exists
        ? committees.map((c) => (c.id === cleaned.id ? cleaned : c))
        : [cleaned, ...committees]
    );
    setEditingCommittee(null);
  };

  const formatCommitteeName = (c: SchoolCommittee) =>
    language === 'ku' ? c.nameKu : language === 'ar' ? c.nameAr : c.nameEn;

  const formatCommitteeDesc = (c: SchoolCommittee) =>
    language === 'ku'
      ? c.descriptionKu
      : language === 'ar'
      ? c.descriptionAr
      : c.descriptionEn;

  const formatTaskTitle = (t: CommitteeTask) =>
    language === 'ku' ? t.titleKu : language === 'ar' ? t.titleAr : t.titleEn;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white border border-[#E1E9FF] rounded-3xl p-5 sm:p-6 shadow-[0_6px_22px_rgba(0,135,165,0.06)] space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#1A1D4E] to-[#0087A5] text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6 text-[#FF7F2A]" />
            </div>
            <div>
              <h3 className="text-lg sm:text-xl font-black text-[#1A1D4E]">
                {language === 'ku'
                  ? 'لژنەیێن قوتابخانێ (لجنة)'
                  : language === 'ar'
                  ? 'اللجان المدرسية الرسمية (لجنة)'
                  : 'School Committees (لجنة) — Oversight & Duties'}
              </h3>
              <p className="text-xs text-[#6B70A6] mt-0.5">
                {isAdmin
                  ? 'Manage Exam, Checking, Registration, Discipline & Safety committees, assign teachers, and publish duties.'
                  : `View official school committees, assigned members, guidelines, and follow your committee tasks${
                      teacherName ? ` (${teacherName})` : ''
                    }.`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 print:hidden">
            {!isAdmin && teacherId && (
              <button
                type="button"
                onClick={() => setOnlyMine((v) => !v)}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border cursor-pointer transition-all ${
                  onlyMine
                    ? 'bg-[#1A1D4E] text-white border-[#1A1D4E]'
                    : 'bg-[#EEF0FF] text-[#1A1D4E] border-[#D8E1FF]'
                }`}
              >
                {onlyMine
                  ? `Showing My Committees (${myCommittees.length})`
                  : `My Assigned Committees (${myCommittees.length})`}
              </button>
            )}

            {isAdmin && (
              <button
                type="button"
                onClick={handleOpenCreateModal}
                className="px-4 py-2 rounded-xl bg-[#0087A5] hover:bg-[#00738D] text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Plus className="w-4 h-4" />
                <span>Create Committee</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => window.print()}
              className="px-3 py-2 rounded-xl bg-[#F5F6FF] hover:bg-[#E1E9FF] text-[#1A1D4E] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print</span>
            </button>
          </div>
        </div>

        {/* Category Filter Chips */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E1E9FF]">
          <button
            type="button"
            onClick={() => setCategoryFilter('ALL')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              categoryFilter === 'ALL'
                ? 'bg-[#1A1D4E] text-white'
                : 'bg-[#F5F6FF] text-[#454A87] hover:bg-[#E1E9FF]'
            }`}
          >
            All Committees ({committees.length})
          </button>
          {(Object.keys(COMMITTEE_CATEGORY_LABELS) as CommitteeCategory[]).map((cat) => {
            const meta = COMMITTEE_CATEGORY_LABELS[cat];
            const active = categoryFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                  active
                    ? 'bg-[#0087A5] text-white'
                    : 'bg-[#F5F6FF] text-[#454A87] hover:bg-[#E1E9FF]'
                }`}
              >
                {language === 'ku' ? meta.ku : language === 'ar' ? meta.ar : meta.en}
              </button>
            );
          })}
        </div>
      </div>

      {/* Teacher Highlight Strip: My Committees */}
      {!isAdmin && myCommittees.length > 0 && (
        <div className="bg-gradient-to-r from-[#EEF0FF] via-[#F0F8FA] to-[#E6FAF6] border-2 border-[#0087A5]/35 rounded-3xl p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-black text-[#1A1D4E]">
            <Sparkles className="w-4 h-4 text-[#FF7F2A]" />
            <span>
              {language === 'ku'
                ? 'لژنەیێن من یێن فەرمی'
                : language === 'ar'
                ? 'اللجان المكلف بها حالياً'
                : 'Your Assigned School Committees'}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {myCommittees.map((c) => {
              const myMembership = c.members.find((m) => m.teacherId === teacherId);
              return (
                <div
                  key={c.id}
                  className="px-3.5 py-2 rounded-2xl bg-white border border-[#C8E5EC] shadow-2xs flex items-center gap-2 text-xs"
                >
                  <UserCheck className="w-4 h-4 text-[#00A887]" />
                  <div>
                    <span className="font-black text-[#1A1D4E] block">
                      {formatCommitteeName(c)}
                    </span>
                    <span className="text-[11px] font-bold text-[#0087A5]">
                      {myMembership?.role}
                      {myMembership?.responsibilityNote
                        ? ` • ${myMembership.responsibilityNote}`
                        : ''}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Committee Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {visibleCommittees.map((committee) => {
          const catMeta = COMMITTEE_CATEGORY_LABELS[committee.category];
          const myMember = teacherId
            ? committee.members.find((m) => m.teacherId === teacherId)
            : undefined;
          const completedCount = committee.tasks.filter((t) => t.completed).length;
          const canCheckTasks = isAdmin || Boolean(myMember);

          return (
            <div
              key={committee.id}
              className={`bg-white border-2 rounded-3xl overflow-hidden shadow-[0_6px_22px_rgba(0,135,165,0.06)] flex flex-col ${
                myMember ? 'border-[#00A887]' : 'border-[#E1E9FF]'
              }`}
            >
              {/* Card Header */}
              <div className={`bg-gradient-to-r ${catMeta.color} text-white p-5 space-y-2`}>
                <div className="flex items-start justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-[10px] font-extrabold uppercase tracking-wider">
                    {language === 'ku'
                      ? catMeta.ku
                      : language === 'ar'
                      ? catMeta.ar
                      : catMeta.en}
                  </span>

                  <div className="flex items-center gap-1.5">
                    {myMember && (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#FF7F2A] text-white text-[10px] font-black">
                        My Role: {myMember.role}
                      </span>
                    )}
                    {isAdmin && (
                      <div className="flex items-center gap-1 print:hidden">
                        <button
                          type="button"
                          onClick={() =>
                            commit(
                              committees.map((c) =>
                                c.id === committee.id
                                  ? { ...c, visibleToTeachers: !c.visibleToTeachers }
                                  : c
                              )
                            )
                          }
                          className="p-1.5 rounded-lg bg-white/20 hover:bg-white/30 cursor-pointer"
                          title={
                            committee.visibleToTeachers
                              ? 'Visible to Teachers (click to hide)'
                              : 'Hidden from Teachers'
                          }
                        >
                          {committee.visibleToTeachers ? (
                            <Eye className="w-3.5 h-3.5" />
                          ) : (
                            <EyeOff className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingCommittee(committee)}
                          className="p-1.5 rounded-lg bg-white/20 hover:bg-white/30 cursor-pointer"
                          title="Edit committee & members"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            commit(committees.filter((c) => c.id !== committee.id))
                          }
                          className="p-1.5 rounded-lg bg-rose-500/80 hover:bg-rose-600 cursor-pointer"
                          title="Delete committee"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <h4 className="text-base sm:text-lg font-black leading-snug">
                  {formatCommitteeName(committee)}
                </h4>
                <p className="text-xs text-white/90">{formatCommitteeDesc(committee)}</p>
                <div className="text-[11px] font-mono text-white/85 flex items-center gap-1.5 pt-1">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>{committee.meetingSchedule}</span>
                </div>
              </div>

              {/* Card Body */}
              <div className="p-5 space-y-5 flex-1">
                {/* Members */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-black text-[#1A1D4E]">
                    <span className="flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-[#0087A5]" />
                      Committee Members ({committee.members.length})
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {committee.members.map((m) => {
                      const isMe = teacherId && m.teacherId === teacherId;
                      return (
                        <div
                          key={`${committee.id}-${m.teacherId}`}
                          className={`p-2.5 rounded-xl border text-xs ${
                            isMe
                              ? 'bg-[#E6FAF6] border-[#00A887]'
                              : 'bg-[#F8FAFF] border-[#E1E9FF]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-extrabold text-[#1A1D4E] truncate">
                              {m.teacherName}
                            </span>
                            <span
                              className={`shrink-0 px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${
                                m.role === 'Chairperson'
                                  ? 'bg-[#1A1D4E] text-white'
                                  : m.role === 'Deputy Chair'
                                  ? 'bg-[#0087A5] text-white'
                                  : 'bg-[#EEF0FF] text-[#454A87]'
                              }`}
                            >
                              {m.role}
                            </span>
                          </div>
                          {m.responsibilityNote && (
                            <div className="text-[10px] text-[#6B70A6] mt-0.5 truncate">
                              {m.responsibilityNote}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Action Checklist */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-black text-[#1A1D4E]">
                    <span className="flex items-center gap-1.5">
                      <ClipboardCheck className="w-3.5 h-3.5 text-[#00A887]" />
                      Action Checklist ({completedCount}/{committee.tasks.length})
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {committee.tasks.map((task) => (
                      <label
                        key={task.id}
                        className={`p-2.5 rounded-xl border flex items-start gap-2.5 text-xs transition-all ${
                          canCheckTasks ? 'cursor-pointer hover:bg-[#F8FAFF]' : ''
                        } ${
                          task.completed
                            ? 'bg-emerald-50/60 border-emerald-200 text-emerald-900'
                            : 'bg-white border-[#E1E9FF] text-[#1A1D4E]'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={task.completed}
                          disabled={!canCheckTasks}
                          onChange={() => handleToggleTask(committee.id, task.id)}
                          className="mt-0.5 accent-[#00A887]"
                        />
                        <div className="flex-1">
                          <span
                            className={`font-semibold block ${
                              task.completed ? 'line-through opacity-75' : ''
                            }`}
                          >
                            {formatTaskTitle(task)}
                          </span>
                          <span className="text-[10px] font-mono text-[#6B70A6]">
                            Target: {task.dueDate}
                          </span>
                        </div>
                      </label>
                    ))}
                  </div>

                  {isAdmin && (
                    <div className="flex items-center gap-2 pt-1 print:hidden">
                      <input
                        type="text"
                        value={newTaskDraftById[committee.id] || ''}
                        onChange={(e) =>
                          setNewTaskDraftById((prev) => ({
                            ...prev,
                            [committee.id]: e.target.value,
                          }))
                        }
                        placeholder="Add new committee task..."
                        className="flex-1 px-3 py-1.5 rounded-xl border border-[#D8E1FF] bg-[#F8FAFF] text-xs font-medium"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddQuickTask(committee.id)}
                        className="px-3 py-1.5 rounded-xl bg-[#0087A5] text-white text-xs font-bold cursor-pointer"
                      >
                        Add
                      </button>
                    </div>
                  )}
                </div>

                {/* Guidelines */}
                {committee.guidelinesEn.length > 0 && (
                  <div className="p-3 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-1">
                    <div className="text-[11px] font-black text-amber-900">
                      Committee Guidelines &amp; Protocol
                    </div>
                    {committee.guidelinesEn.map((g, idx) => (
                      <div key={idx} className="text-[11px] text-amber-950 flex gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                        <span>{g}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Admin Create / Edit Committee Modal */}
      {isAdmin && editingCommittee && (
        <div className="fixed inset-0 z-50 bg-[#1A1D4E]/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E1E9FF] rounded-3xl w-full max-w-3xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="bg-gradient-to-r from-[#1A1D4E] to-[#0087A5] text-white p-5 flex items-center justify-between">
              <h3 className="text-base sm:text-lg font-black">
                Configure School Committee &amp; Assign Teachers
              </h3>
              <button
                type="button"
                onClick={() => setEditingCommittee(null)}
                className="p-2 rounded-xl bg-white/15 hover:bg-white/25 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-[#454A87] mb-1">
                    Committee Category
                  </label>
                  <select
                    value={editingCommittee.category}
                    onChange={(e) =>
                      setEditingCommittee((prev) =>
                        prev
                          ? { ...prev, category: e.target.value as CommitteeCategory }
                          : prev
                      )
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#D8E1FF] bg-[#F8FAFF] text-xs font-bold"
                  >
                    {(Object.keys(COMMITTEE_CATEGORY_LABELS) as CommitteeCategory[]).map(
                      (k) => (
                        <option key={k} value={k}>
                          {COMMITTEE_CATEGORY_LABELS[k].en} (
                          {COMMITTEE_CATEGORY_LABELS[k].ar})
                        </option>
                      )
                    )}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#454A87] mb-1">
                    Meeting Schedule
                  </label>
                  <input
                    type="text"
                    value={editingCommittee.meetingSchedule}
                    onChange={(e) =>
                      setEditingCommittee((prev) =>
                        prev ? { ...prev, meetingSchedule: e.target.value } : prev
                      )
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#D8E1FF] bg-[#F8FAFF] text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#454A87] mb-1">
                    Committee Name (English) *
                  </label>
                  <input
                    type="text"
                    value={editingCommittee.nameEn}
                    onChange={(e) =>
                      setEditingCommittee((prev) =>
                        prev ? { ...prev, nameEn: e.target.value } : prev
                      )
                    }
                    placeholder="e.g., Examination Supervision Committee"
                    className="w-full px-3 py-2 rounded-xl border border-[#D8E1FF] bg-[#F8FAFF] text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#454A87] mb-1">
                    Committee Name (Kurdish / Arabic)
                  </label>
                  <input
                    type="text"
                    value={editingCommittee.nameKu}
                    onChange={(e) =>
                      setEditingCommittee((prev) =>
                        prev
                          ? {
                              ...prev,
                              nameKu: e.target.value,
                              nameAr: e.target.value,
                            }
                          : prev
                      )
                    }
                    placeholder="لژنەیا ..."
                    className="w-full px-3 py-2 rounded-xl border border-[#D8E1FF] bg-[#F8FAFF] text-xs font-bold"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-[#454A87] mb-1">
                    Mandate &amp; Responsibilities
                  </label>
                  <textarea
                    rows={2}
                    value={editingCommittee.descriptionEn}
                    onChange={(e) =>
                      setEditingCommittee((prev) =>
                        prev ? { ...prev, descriptionEn: e.target.value } : prev
                      )
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#D8E1FF] bg-[#F8FAFF] text-xs font-medium"
                  />
                </div>
              </div>

              {/* Assign Members from TEACHER_ACCOUNTS */}
              <div className="bg-[#F8FAFF] border border-[#E1E9FF] rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-[#1A1D4E]">
                    Assign Teachers &amp; Roles ({editingCommittee.members.length} assigned)
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      const tid = e.target.value;
                      if (!tid) return;
                      const t = TEACHER_ACCOUNTS.find((x) => x.id === tid);
                      if (!t) return;
                      if (editingCommittee.members.some((m) => m.teacherId === tid)) return;
                      const newMember: CommitteeMember = {
                        teacherId: t.id,
                        teacherName: t.name,
                        role:
                          editingCommittee.members.length === 0 ? 'Chairperson' : 'Member',
                        responsibilityNote: t.subjectLabel,
                      };
                      setEditingCommittee((prev) =>
                        prev ? { ...prev, members: [...prev.members, newMember] } : prev
                      );
                      e.target.value = '';
                    }}
                    className="px-3 py-2 rounded-xl border border-[#0087A5] bg-white text-xs font-bold text-[#1A1D4E]"
                  >
                    <option value="">+ Add Teacher to Committee...</option>
                    {TEACHER_ACCOUNTS.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.subjectLabel})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2 max-h-[200px] overflow-y-auto">
                  {editingCommittee.members.map((m) => (
                    <div
                      key={m.teacherId}
                      className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-white border border-[#E1E9FF] text-xs"
                    >
                      <span className="font-extrabold text-[#1A1D4E]">{m.teacherName}</span>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={m.responsibilityNote || ''}
                          onChange={(e) =>
                            setEditingCommittee((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    members: prev.members.map((x) =>
                                      x.teacherId === m.teacherId
                                        ? { ...x, responsibilityNote: e.target.value }
                                        : x
                                    ),
                                  }
                                : prev
                            )
                          }
                          placeholder="Duty note..."
                          className="w-36 px-2 py-1 rounded-lg border border-[#D8E1FF] text-[11px]"
                        />
                        <select
                          value={m.role}
                          onChange={(e) =>
                            setEditingCommittee((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    members: prev.members.map((x) =>
                                      x.teacherId === m.teacherId
                                        ? {
                                            ...x,
                                            role: e.target.value as CommitteeMemberRole,
                                          }
                                        : x
                                    ),
                                  }
                                : prev
                            )
                          }
                          className="px-2 py-1 rounded-lg border border-[#D8E1FF] text-[11px] font-bold"
                        >
                          <option value="Chairperson">Chairperson</option>
                          <option value="Deputy Chair">Deputy Chair</option>
                          <option value="Secretary">Secretary</option>
                          <option value="Member">Member</option>
                        </select>
                        <button
                          type="button"
                          onClick={() =>
                            setEditingCommittee((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    members: prev.members.filter(
                                      (x) => x.teacherId !== m.teacherId
                                    ),
                                  }
                                : prev
                            )
                          }
                          className="p-1 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-[#E1E9FF] bg-[#F8FAFF] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingCommittee(null)}
                className="px-4 py-2 rounded-xl bg-white border border-[#D8E1FF] text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveCommitteeModal}
                disabled={!editingCommittee.nameEn.trim()}
                className="px-5 py-2 rounded-xl bg-[#00A887] text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>Save Committee</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
