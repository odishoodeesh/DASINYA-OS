/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  Bus,
  Check,
  ExternalLink,
  Filter,
  MapPin,
  Plus,
  RotateCcw,
  Search,
  Users,
} from 'lucide-react';
import { StudentRecord } from '../data/importedStudents';
import {
  BUS_DRIVER_ROUTES,
  BusAssignmentOverrides,
  BusDriverRoute,
  BusStop,
  NO_BUS_ASSIGNMENT,
  buildEffectiveBusDriverRoutes,
  findEffectiveBusForStudent,
  formatShortClassCode,
  getDefaultBusForStudent,
  resolveStopCoords,
} from '../data/busRoutes';
import { Language, formatGradeLabel } from '../lib/translations';

interface BusControlPanelProps {
  students: StudentRecord[];
  busAssignments: BusAssignmentOverrides;
  gradeKeys: string[];
  language: Language;
  onSelectModalStudent: (student: StudentRecord) => void;
  onChangeStudentBus: (studentId: string, driverId: string) => void;
  onBulkChangeStudentBus: (updates: Array<{ studentId: string; driverId: string }>) => void;
  onResetBusAssignments: () => void;
}

interface StudentBusRow {
  student: StudentRecord;
  effectiveDriver: BusDriverRoute | null;
  effectiveStop: BusStop | null;
  defaultDriver: BusDriverRoute | null;
  isModified: boolean;
}

export const BusControlPanel: React.FC<BusControlPanelProps> = ({
  students,
  busAssignments,
  gradeKeys,
  language,
  onSelectModalStudent,
  onChangeStudentBus,
  onBulkChangeStudentBus,
  onResetBusAssignments,
}) => {
  const [selectedBusFilter, setSelectedBusFilter] = useState<string>('ALL');
  const [gradeFilter, setGradeFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [bulkTargetBus, setBulkTargetBus] = useState<string>(BUS_DRIVER_ROUTES[0]?.id || NO_BUS_ASSIGNMENT);
  const [addStudentQuery, setAddStudentQuery] = useState<string>('');
  const [confirmReset, setConfirmReset] = useState<boolean>(false);

  const effectiveRoutes = useMemo(
    () => buildEffectiveBusDriverRoutes(students, busAssignments),
    [students, busAssignments]
  );

  // Compute every student's current effective bus, stop, default bus, and modification status
  const studentRows = useMemo<StudentBusRow[]>(() => {
    return students.map((student) => {
      const effective = findEffectiveBusForStudent(
        student.id,
        student.name,
        students,
        busAssignments
      );
      const def = getDefaultBusForStudent(student.id, student.name);
      const effectiveId = effective?.driver.id || NO_BUS_ASSIGNMENT;
      const defaultId = def?.driver.id || NO_BUS_ASSIGNMENT;
      return {
        student,
        effectiveDriver: effective?.driver || null,
        effectiveStop: effective?.stop || null,
        defaultDriver: def?.driver || null,
        isModified: effectiveId !== defaultId,
      };
    });
  }, [students, busAssignments]);

  // Per-bus student counts and overall summary counts
  const countsByDriverId = useMemo(() => {
    const map = new Map<string, number>();
    for (const d of BUS_DRIVER_ROUTES) {
      map.set(d.id, 0);
    }
    let unassignedCount = 0;
    let assignedCount = 0;
    let modifiedCount = 0;

    for (const row of studentRows) {
      if (row.isModified) modifiedCount++;
      if (row.effectiveDriver) {
        assignedCount++;
        map.set(
          row.effectiveDriver.id,
          (map.get(row.effectiveDriver.id) || 0) + 1
        );
      } else {
        unassignedCount++;
      }
    }

    return {
      map,
      unassignedCount,
      assignedCount,
      modifiedCount,
    };
  }, [studentRows]);

  const activeBusRoute = useMemo(
    () => effectiveRoutes.find((d) => d.id === selectedBusFilter) || null,
    [effectiveRoutes, selectedBusFilter]
  );

  // Quick-add candidates when viewing a specific bus (students NOT currently on this bus)
  const quickAddCandidates = useMemo(() => {
    if (!activeBusRoute) return [];
    const q = addStudentQuery.trim().toLowerCase();
    if (!q) return [];
    return studentRows
      .filter((row) => row.effectiveDriver?.id !== activeBusRoute.id)
      .filter(
        (row) =>
          row.student.name.toLowerCase().includes(q) ||
          row.student.id.toLowerCase().includes(q) ||
          row.student.rollNumber.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [activeBusRoute, addStudentQuery, studentRows]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return studentRows
      .filter((row) => {
        if (selectedBusFilter === 'UNASSIGNED') {
          if (row.effectiveDriver !== null) return false;
        } else if (selectedBusFilter !== 'ALL') {
          if (row.effectiveDriver?.id !== selectedBusFilter) return false;
        }

        if (gradeFilter !== 'ALL' && row.student.grade !== gradeFilter) {
          return false;
        }

        if (q) {
          const matchesName = row.student.name.toLowerCase().includes(q);
          const matchesId = row.student.id.toLowerCase().includes(q);
          const matchesRoll = row.student.rollNumber.toLowerCase().includes(q);
          const matchesBus =
            row.effectiveDriver?.code.toLowerCase().includes(q) ||
            row.effectiveDriver?.name.toLowerCase().includes(q) ||
            row.effectiveDriver?.nameEn.toLowerCase().includes(q) ||
            false;
          const matchesStop =
            row.effectiveStop?.studentNamesLabel.toLowerCase().includes(q) || false;
          if (!matchesName && !matchesId && !matchesRoll && !matchesBus && !matchesStop) {
            return false;
          }
        }

        return true;
      })
      .sort((a, b) => {
        if (selectedBusFilter !== 'ALL' && selectedBusFilter !== 'UNASSIGNED') {
          const ordA = a.effectiveStop?.order ?? 9999;
          const ordB = b.effectiveStop?.order ?? 9999;
          if (ordA !== ordB) return ordA - ordB;
        }
        return (a.student.serial ?? 9999) - (b.student.serial ?? 9999);
      });
  }, [studentRows, selectedBusFilter, gradeFilter, searchQuery]);

  const toggleSelectRow = (studentId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(studentId)) next.delete(studentId);
      else next.add(studentId);
      return next;
    });
  };

  const allVisibleSelected =
    filteredRows.length > 0 && filteredRows.every((r) => selectedIds.has(r.student.id));

  const toggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        for (const r of filteredRows) next.delete(r.student.id);
        return next;
      });
    } else {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        for (const r of filteredRows) next.add(r.student.id);
        return next;
      });
    }
  };

  const handleApplyBulkMove = () => {
    if (selectedIds.size === 0) return;
    const updates = Array.from(selectedIds).map((studentId) => ({
      studentId,
      driverId: bulkTargetBus,
    }));
    onBulkChangeStudentBus(updates);
    setSelectedIds(new Set());
  };

  return (
    <div className="space-y-6">
      {/* Main Header & Bus-by-Bus Selector */}
      <div className="bg-white border border-[#E1E9FF] rounded-3xl p-5 sm:p-6 shadow-[0_6px_20px_rgba(0,135,165,0.05)] space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#E1E9FF]">
          <div>
            <h3 className="text-lg font-black text-[#1A1D4E] flex items-center gap-2.5">
              <Bus className="w-5 h-5 text-[#0087A5]" />
              <span>
                {language === 'ku'
                  ? 'کۆنترۆلا باسان و ڕێکخستنا قوتابیان (باس ب باس)'
                  : language === 'ar'
                  ? 'إدارة وترتيب الحافلات (نقل الطلاب بين الحافلات)'
                  : 'Bus Arrangement & Bus Control'}
              </span>
            </h3>
            <p className="text-xs text-[#6B70A6] mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
              <span>{countsByDriverId.assignedCount} Assigned to Buses</span>
              <span aria-hidden="true">·</span>
              <span>{countsByDriverId.unassignedCount} Unassigned</span>
              <span aria-hidden="true">·</span>
              <span>{BUS_DRIVER_ROUTES.length} Bus Routes</span>
              {countsByDriverId.modifiedCount > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-bold text-[#0087A5]">
                    {countsByDriverId.modifiedCount} Reassigned
                  </span>
                </>
              )}
            </p>
          </div>

          {countsByDriverId.modifiedCount > 0 && (
            <div className="flex items-center gap-2">
              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="px-3.5 py-2 rounded-xl border border-[#E1E9FF] bg-[#F5F6FF] hover:bg-[#EAEFFF] text-xs font-bold text-[#454A87] flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>
                    {language === 'ku'
                      ? 'زڤراندن بۆ یێ سەرەکی'
                      : language === 'ar'
                      ? 'إعادة للوضع الافتراضي'
                      : 'Reset to Default Routes'}
                  </span>
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onResetBusAssignments();
                      setConfirmReset(false);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer transition-colors"
                  >
                    Confirm Reset ({countsByDriverId.modifiedCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="px-3 py-2 rounded-xl border border-[#E1E9FF] bg-white text-xs font-bold text-[#454A87] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Bus-by-Bus Filter Grid */}
        <div className="space-y-2.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#6B70A6]">
            {language === 'ku'
              ? 'باس ب باس هەلبژێرە'
              : language === 'ar'
              ? 'اختر الحافلة لعرض وترتيب طلابها'
              : 'Select Bus to Arrange (Bus by Bus)'}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
            <button
              type="button"
              onClick={() => {
                setSelectedBusFilter('ALL');
                setSelectedIds(new Set());
              }}
              className={`p-3 rounded-2xl border text-start transition-all cursor-pointer ${
                selectedBusFilter === 'ALL'
                  ? 'bg-[#1A1D4E] text-white border-[#1A1D4E] shadow-xs'
                  : 'bg-[#F5F6FF] text-[#1A1D4E] border-[#E1E9FF] hover:border-[#0087A5]'
              }`}
            >
              <div className="text-[11px] font-mono font-bold opacity-80">ALL ROSTER</div>
              <div className="text-xs font-extrabold mt-0.5 truncate">All Students</div>
              <div className="text-[11px] mt-1 opacity-85">{students.length} Students</div>
            </button>

            <button
              type="button"
              onClick={() => {
                setSelectedBusFilter('UNASSIGNED');
                setSelectedIds(new Set());
              }}
              className={`p-3 rounded-2xl border text-start transition-all cursor-pointer ${
                selectedBusFilter === 'UNASSIGNED'
                  ? 'bg-[#FF7F2A] text-white border-[#FF7F2A] shadow-xs'
                  : 'bg-[#FFF8F3] text-[#1A1D4E] border-[#FFE3D0] hover:border-[#FF7F2A]'
              }`}
            >
              <div className="text-[11px] font-mono font-bold opacity-80">NO BUS</div>
              <div className="text-xs font-extrabold mt-0.5 truncate">Unassigned</div>
              <div className="text-[11px] mt-1 opacity-85">
                {countsByDriverId.unassignedCount} Students
              </div>
            </button>

            {effectiveRoutes.map((drv) => {
              const riderCount = countsByDriverId.map.get(drv.id) || 0;
              const isSelected = selectedBusFilter === drv.id;
              return (
                <button
                  key={drv.id}
                  type="button"
                  onClick={() => {
                    setSelectedBusFilter(drv.id);
                    setSelectedIds(new Set());
                    setAddStudentQuery('');
                  }}
                  className={`p-3 rounded-2xl border text-start transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#0087A5] text-white border-[#0087A5] shadow-xs'
                      : 'bg-white text-[#1A1D4E] border-[#E1E9FF] hover:border-[#0087A5] hover:bg-[#F5F6FF]/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`text-[11px] font-mono font-black ${
                        isSelected ? 'text-white' : 'text-[#0087A5]'
                      }`}
                    >
                      {drv.code}
                    </span>
                    <span className="text-[10px] font-mono opacity-80">
                      {drv.stops.length} stops
                    </span>
                  </div>
                  <div className="text-xs font-bold mt-0.5 truncate" title={drv.name}>
                    {drv.name}
                  </div>
                  <div className="text-[11px] mt-1 opacity-85">{riderCount} Students</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Bus Context + Quick Add Student to This Bus */}
        {activeBusRoute && (
          <div className="p-4 rounded-2xl bg-[#F0F8FA] border border-[#C8E5EC] space-y-3">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <div className="text-xs font-black text-[#1A1D4E]">
                  {activeBusRoute.code} — {activeBusRoute.name} ({activeBusRoute.nameEn})
                </div>
                <div className="text-[11px] text-[#454A87] mt-0.5">
                  {activeBusRoute.routeLabel} · {countsByDriverId.map.get(activeBusRoute.id) || 0} students · {activeBusRoute.stops.length} stops
                </div>
              </div>

              <div className="relative w-full md:w-80">
                <Plus className="w-3.5 h-3.5 text-[#0087A5] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={addStudentQuery}
                  onChange={(e) => setAddStudentQuery(e.target.value)}
                  placeholder={`Add any student to ${activeBusRoute.code}...`}
                  className="w-full bg-white border border-[#C8E5EC] rounded-xl pl-8 pr-3 py-2 text-xs text-[#1A1D4E] placeholder:text-[#8C90C2] focus:outline-none focus:ring-2 focus:ring-[#0087A5]"
                />
              </div>
            </div>

            {quickAddCandidates.length > 0 && (
              <div className="bg-white border border-[#E1E9FF] rounded-xl divide-y divide-[#E1E9FF] max-h-56 overflow-y-auto">
                {quickAddCandidates.map((cand) => (
                  <div
                    key={cand.student.id}
                    className="flex items-center justify-between gap-3 px-3 py-2 text-xs hover:bg-[#F5F6FF]"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-[#1A1D4E] truncate">{cand.student.name}</div>
                      <div className="text-[11px] text-[#6B70A6]">
                        {cand.student.id} · {formatShortClassCode(cand.student.grade, cand.student.section)} · Currently:{' '}
                        <span className="font-semibold text-[#1A1D4E]">
                          {cand.effectiveDriver ? `${cand.effectiveDriver.code} (${cand.effectiveDriver.name})` : 'Unassigned'}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onChangeStudentBus(cand.student.id, activeBusRoute.id);
                        setAddStudentQuery('');
                      }}
                      className="shrink-0 px-3 py-1.5 rounded-lg bg-[#00A887] hover:bg-[#008E72] text-white text-[11px] font-bold cursor-pointer transition-colors"
                    >
                      Assign to {activeBusRoute.code}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Filter & Bulk Move Controls */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#8C90C2] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search student name, ID, bus, or stop..."
                className="bg-[#F5F6FF] border border-[#E1E9FF] rounded-xl pl-8 pr-3 py-2 text-xs w-64 text-[#1A1D4E] placeholder:text-[#A9ABD2] focus:outline-none focus:ring-2 focus:ring-[#0087A5]"
              />
            </div>

            <div className="flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-[#0087A5]" />
              <select
                value={gradeFilter}
                onChange={(e) => setGradeFilter(e.target.value)}
                className="bg-[#F5F6FF] border border-[#E1E9FF] rounded-xl px-3 py-2 text-xs font-bold text-[#1A1D4E] focus:outline-none focus:ring-2 focus:ring-[#0087A5]"
              >
                <option value="ALL">All Grades (1–9)</option>
                {gradeKeys.map((g) => (
                  <option key={g} value={g}>
                    {formatGradeLabel(g, language)}
                  </option>
                ))}
              </select>
            </div>

            <span className="text-xs text-[#6B70A6] flex items-center gap-1">
              <Users className="w-3.5 h-3.5 text-[#0087A5]" />
              <span>{filteredRows.length} shown</span>
            </span>
          </div>

          {selectedIds.size > 0 && (
            <div className="flex flex-wrap items-center gap-2 bg-[#EEF0FF] border border-[#C7CEFF] rounded-xl px-3 py-2">
              <span className="text-xs font-extrabold text-[#1A1D4E]">
                {selectedIds.size} selected
              </span>
              <select
                value={bulkTargetBus}
                onChange={(e) => setBulkTargetBus(e.target.value)}
                className="bg-white border border-[#0087A5] rounded-lg px-2.5 py-1.5 text-xs font-bold text-[#1A1D4E] focus:outline-none"
              >
                {BUS_DRIVER_ROUTES.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.code} — {d.name}
                  </option>
                ))}
                <option value={NO_BUS_ASSIGNMENT}>Unassigned (No School Bus)</option>
                <option value="DEFAULT">Restore Default Bus</option>
              </select>
              <button
                type="button"
                onClick={handleApplyBulkMove}
                className="px-3 py-1.5 rounded-lg bg-[#0087A5] hover:bg-[#00738D] text-white text-xs font-bold cursor-pointer transition-colors"
              >
                Move Selected
              </button>
              <button
                type="button"
                onClick={() => setSelectedIds(new Set())}
                className="px-2 py-1 text-xs font-semibold text-[#454A87] hover:text-[#1A1D4E] cursor-pointer"
              >
                Clear
              </button>
            </div>
          )}
        </div>

        {/* Bus Arrangement Assignment Table */}
        <div className="border border-[#E1E9FF] rounded-2xl overflow-x-auto touch-pan-x max-h-[640px]">
          <table className="w-full min-w-[860px] text-left text-xs">
            <thead className="bg-[#1A1D4E] text-white sticky top-0 z-10">
              <tr>
                <th className="py-3 px-3 w-9">
                  <input
                    type="checkbox"
                    checked={allVisibleSelected}
                    onChange={toggleSelectAllVisible}
                    aria-label="Select all visible students"
                    className="rounded border-white/40 cursor-pointer"
                  />
                </th>
                <th className="py-3 px-3">#</th>
                <th className="py-3 px-3">Student Name</th>
                <th className="py-3 px-3">Class</th>
                <th className="py-3 px-3">Home Pin</th>
                <th className="py-3 px-3">Current Bus</th>
                <th className="py-3 px-3">Change Bus (BUS CONTROL)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E1E9FF]">
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-xs text-[#6B70A6]">
                    No students match the current bus/search filter.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row, index) => {
                  const { student, effectiveDriver, effectiveStop, defaultDriver, isModified } = row;
                  const coords = effectiveStop ? resolveStopCoords(effectiveStop) : null;
                  const currentValue = effectiveDriver?.id || NO_BUS_ASSIGNMENT;

                  return (
                    <tr
                      key={student.id}
                      className={`transition-colors ${
                        isModified ? 'bg-[#F0F8FA]/65 hover:bg-[#E7F4F7]' : 'hover:bg-[#F5F6FF]/70'
                      }`}
                    >
                      <td className="py-2.5 px-3">
                        <input
                          type="checkbox"
                          checked={selectedIds.has(student.id)}
                          onChange={() => toggleSelectRow(student.id)}
                          aria-label={`Select ${student.name}`}
                          className="rounded border-[#C7CEFF] cursor-pointer"
                        />
                      </td>

                      <td className="py-2.5 px-3 font-mono text-[#6B70A6] whitespace-nowrap">
                        {effectiveStop ? (
                          <span className="font-bold text-[#1A1D4E]">#{effectiveStop.order}</span>
                        ) : (
                          <span>{index + 1}</span>
                        )}
                      </td>

                      <td className="py-2.5 px-3">
                        <button
                          type="button"
                          onClick={() => onSelectModalStudent(student)}
                          className="font-bold text-[#1A1D4E] hover:text-[#0087A5] underline decoration-[#0087A5]/30 cursor-pointer text-start block"
                        >
                          {student.name}
                        </button>
                        <span className="text-[11px] font-mono text-[#6B70A6]">
                          {student.id} · {student.rollNumber}
                        </span>
                      </td>

                      <td className="py-2.5 px-3 font-mono font-bold text-[#454A87] whitespace-nowrap">
                        {formatShortClassCode(student.grade, student.section)}
                      </td>

                      <td className="py-2.5 px-3 whitespace-nowrap">
                        {effectiveStop?.googleMapsUrl ? (
                          <a
                            href={effectiveStop.googleMapsUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0087A5] hover:underline"
                          >
                            <MapPin className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              {coords ? `${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}` : 'Maps Pin'}
                            </span>
                            <ExternalLink className="w-3 h-3 shrink-0" />
                          </a>
                        ) : coords ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[#454A87]">
                            <MapPin className="w-3.5 h-3.5 text-[#00A887]" />
                            {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}
                          </span>
                        ) : (
                          <span className="text-[11px] text-[#8C90C2]">No GPS pin</span>
                        )}
                      </td>

                      <td className="py-2.5 px-3 whitespace-nowrap">
                        {effectiveDriver ? (
                          <div>
                            <span className="font-mono font-black text-[#0087A5]">
                              {effectiveDriver.code}
                            </span>{' '}
                            <span className="font-semibold text-[#1A1D4E]">
                              {effectiveDriver.name}
                            </span>
                            {isModified && (
                              <span className="block text-[10px] text-[#0087A5] font-semibold">
                                Moved from {defaultDriver ? defaultDriver.code : 'Unassigned'}
                              </span>
                            )}
                          </div>
                        ) : (
                          <div>
                            <span className="text-[#8C90C2] font-semibold">Unassigned</span>
                            {isModified && defaultDriver && (
                              <span className="block text-[10px] text-[#FF7F2A] font-semibold">
                                Removed from {defaultDriver.code}
                              </span>
                            )}
                          </div>
                        )}
                      </td>

                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <select
                            value={currentValue}
                            onChange={(e) => {
                              const nextVal = e.target.value;
                              const defaultVal = defaultDriver?.id || NO_BUS_ASSIGNMENT;
                              onChangeStudentBus(
                                student.id,
                                nextVal === defaultVal ? 'DEFAULT' : nextVal
                              );
                            }}
                            aria-label={`Assign bus for ${student.name}`}
                            className={`bg-white border rounded-xl px-2.5 py-1.5 text-xs font-bold text-[#1A1D4E] focus:outline-none focus:ring-2 cursor-pointer ${
                              isModified
                                ? 'border-[#00A887] focus:ring-[#00A887]'
                                : 'border-[#0087A5] focus:ring-[#0087A5]'
                            }`}
                          >
                            <option value={NO_BUS_ASSIGNMENT}>No Bus (Unassigned)</option>
                            {BUS_DRIVER_ROUTES.map((d) => (
                              <option key={d.id} value={d.id}>
                                {d.code} — {d.name} ({d.nameEn})
                              </option>
                            ))}
                          </select>

                          {isModified && (
                            <button
                              type="button"
                              onClick={() => onChangeStudentBus(student.id, 'DEFAULT')}
                              title={`Restore default (${defaultDriver ? defaultDriver.code : 'Unassigned'})`}
                              className="p-1.5 rounded-lg border border-[#E1E9FF] bg-white hover:bg-[#F5F6FF] text-[#454A87] cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {!isModified && effectiveDriver && (
                            <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
