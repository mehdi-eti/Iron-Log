/** @format */

"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import {
	Plus,
	Minus,
	Trash2,
	Check,
	CheckCheck,
	Trophy,
	RotateCcw,
	NotebookText,
	Upload,
	Sparkles,
	Search,
	X,
	Zap,
	Copy,
	ChevronDown,
	Flame,
	ArrowLeftRight,
	Info,
	TrendingUp,
	TrendingDown,
	BarChart3,
	Save,
} from "lucide-react";
import type { BootstrapPayload, Exercise, ParsedNoteResult, SetStatus, SetType, TrainingDay, WeightUnit } from "@/types/ironlog";
import type { AppTab } from "@/components/shared/AppShell";
import { calculateEpley1RM, convertFromKg, convertToKg, unitLabel } from "@/lib/fitness-math";
import { formatDate, formatNumber, getTodayISO } from "@/lib/jalali";
import { useToast } from "@/components/shared/ToastProvider";
import { triggerHaptic } from "@/components/shared/HapticFeedback";
import { AppleNotesModal } from "@/features/notes/AppleNotesModal";
import { DatePickerField } from "@/components/shared/DatePickerField";

interface WorkoutViewProps {
	data: BootstrapPayload;
	initialDay: TrainingDay | null;
	onRefreshData: (nextData: BootstrapPayload) => void;
	onNavigate?: (tab: AppTab) => void;
	onInspectExercise?: (exerciseId: number) => void;
}

interface DraftSet {
	id: string;
	weight: number | null; // null = blank until user enters or applies
	reps: number | null;
	rpe: number;
	status: SetStatus;
	setType: SetType;
	notes: string;
}

interface DraftExerciseBlock {
	uid: string;
	exercise: Exercise;
	targetSets: number;
	targetReps: string;
	restSec: number;
	programNote?: string;
	sets: DraftSet[];
}

interface StoredDraftBlock {
	uid: string;
	exerciseId: number;
	targetSets: number;
	targetReps: string;
	restSec: number;
	programNote?: string;
	sets: DraftSet[];
}

interface StoredWorkoutDraft {
	dayId: number;
	programId?: number;
	freestyleTitle?: string;
	displayUnit: WeightUnit;
	sessionDate: string;
	sessionDuration: number;
	sessionNotes: string;
	blocks: StoredDraftBlock[];
	updatedAt: string;
}

interface SavedSummaryExercise {
	exerciseId: number;
	nameFa: string;
	bestWeight: number;
	bestReps: number;
	outcome: "pr" | "improved" | "plateau" | "declined" | "new";
	deltaWeight: number;
}

interface SavedWorkoutSummary {
	dayName: string;
	sessionDate: string;
	totalWorkingSets: number;
	totalVolume: number;
	unit: WeightUnit;
	prCount: number;
	improvedCount: number;
	plateauCount: number;
	declinedCount: number;
	primaryExerciseId: number | null;
	exercises: SavedSummaryExercise[];
}

const FREESTYLE_DAY_ID = -1;
const MUSCLE_FILTERS = ["همه", "سینه", "پشت", "سرشانه", "جلو بازو", "پشت بازو", "پا", "همسترینگ", "ساق", "شکم", "کاردیو"];
// Bumped to v2 so stale pre-ticked v1 drafts are cleared cleanly
const LEGACY_DRAFTS_KEY = "ironlog_workout_drafts_v1";
const WORKOUT_DRAFTS_KEY = "ironlog_workout_drafts_v2";
const WORKOUT_ACTIVE_DAY_KEY = "ironlog_workout_active_day_v1";

function readStoredDrafts(): Record<string, StoredWorkoutDraft> {
	if (typeof window === "undefined") return {};
	try {
		const raw = window.localStorage.getItem(WORKOUT_DRAFTS_KEY);
		if (!raw) return {};
		const parsed = JSON.parse(raw);
		return parsed && typeof parsed === "object" ? (parsed as Record<string, StoredWorkoutDraft>) : {};
	} catch {
		return {};
	}
}

function writeStoredDrafts(drafts: Record<string, StoredWorkoutDraft>) {
	if (typeof window === "undefined") return;
	try {
		window.localStorage.setItem(WORKOUT_DRAFTS_KEY, JSON.stringify(drafts));
	} catch {
		// Ignore storage quota errors
	}
}

function buildDraftBlocks(day: TrainingDay | null): DraftExerciseBlock[] {
	if (!day) return [];
	return day.exercises
		.filter((pe) => pe.exercise)
		.map((pe, idx) => {
			const ex = pe.exercise!;
			const sets: DraftSet[] = Array.from({ length: Math.max(1, pe.target_sets) }).map((_, sIdx) => ({
				id: `${pe.id}-${sIdx}-${idx}`,
				weight: null,
				reps: null,
				rpe: 8,
				status: "incomplete",
				setType: "normal",
				notes: "",
			}));

			return {
				uid: `blk-${pe.id}-${idx}`,
				exercise: ex,
				targetSets: pe.target_sets,
				targetReps: pe.target_reps,
				restSec: pe.rest_sec || ex.default_rest_sec || 90,
				programNote: pe.notes || "",
				sets,
			};
		});
}

export function WorkoutView({ data, initialDay, onRefreshData, onNavigate, onInspectExercise }: WorkoutViewProps) {
	const { showToast } = useToast();
	const { profile, programs, exercises, sessions, personalRecords } = data;

	const initialProg = useMemo(() => {
		if (initialDay) {
			const owner = programs.find((p) => p.days.some((d) => d.id === initialDay.id));
			if (owner) return owner;
		}
		return programs.find((p) => p.is_active) ?? programs[0];
	}, [programs, initialDay]);

	const [selectedProgramId, setSelectedProgramId] = useState<number>(initialProg?.id ?? 0);
	const selectedProgram = useMemo(
		() => programs.find((p) => p.id === selectedProgramId) ?? programs.find((p) => p.is_active) ?? programs[0],
		[programs, selectedProgramId],
	);

	const [selectedDayId, setSelectedDayId] = useState<number>(initialDay?.id ?? initialProg?.days[0]?.id ?? FREESTYLE_DAY_ID);
	const [freestyleTitle, setFreestyleTitle] = useState<string>("تمرین آزاد");
	const [displayUnit, setDisplayUnit] = useState<WeightUnit>(profile.unit);
	const [sessionDate, setSessionDate] = useState<string>(getTodayISO());
	const [sessionDuration, setSessionDuration] = useState<number>(50);
	const [sessionNotes, setSessionNotes] = useState<string>("");
	const [detailsOpen, setDetailsOpen] = useState<boolean>(false);
	const [blocks, setBlocks] = useState<DraftExerciseBlock[]>(() => buildDraftBlocks(initialDay ?? initialProg?.days[0] ?? null));
	const [saving, setSaving] = useState(false);
	const [notesModalState, setNotesModalState] = useState<{
		open: boolean;
		mode: "generate" | "parse";
	}>({ open: false, mode: "generate" });
	const [draftRestored, setDraftRestored] = useState(false);
	const [savedSummary, setSavedSummary] = useState<SavedWorkoutSummary | null>(null);
	const hydratedRef = useRef(false);

	// Quick bulk builder & inline form tips per exercise
	const [bulkOpenUid, setBulkOpenUid] = useState<string | null>(null);
	const [openTipsUid, setOpenTipsUid] = useState<string | null>(null);
	const [bulkSets, setBulkSets] = useState<number>(4);
	const [bulkReps, setBulkReps] = useState<number>(8);
	const [bulkWeight, setBulkWeight] = useState<number>(60);
	const [expandedSetId, setExpandedSetId] = useState<string | null>(null);

	// Add / Swap exercise modal
	const [showAddEx, setShowAddEx] = useState(false);
	const [pickerMode, setPickerMode] = useState<"add" | { swapUid: string }>("add");
	const [exQuery, setExQuery] = useState("");
	const [exMuscleFilter, setExMuscleFilter] = useState<string>("همه");

	const exerciseMap = useMemo(() => new Map(exercises.map((e) => [e.id, e])), [exercises]);

	const findDayById = (dayId: number): { day: TrainingDay; programId: number } | null => {
		for (const p of programs) {
			const found = p.days.find((d) => d.id === dayId);
			if (found) return { day: found, programId: p.id };
		}
		return null;
	};

	const restoreStoredDraft = (stored: StoredWorkoutDraft | undefined): DraftExerciseBlock[] | null => {
		if (!stored || !Array.isArray(stored.blocks) || stored.blocks.length === 0) return null;
		const restored: DraftExerciseBlock[] = [];
		for (const blk of stored.blocks) {
			const ex = exerciseMap.get(blk.exerciseId);
			if (!ex) continue;
			const cleanSets: DraftSet[] = (blk.sets || []).map((st, idx) => ({
				id: st.id || `restored-${blk.exerciseId}-${idx}`,
				weight: typeof st.weight === "number" ? st.weight : null,
				reps: typeof st.reps === "number" ? st.reps : null,
				rpe: Number(st.rpe) || 8,
				status: st.status === "incomplete" || st.status === "failed" ? st.status : "completed",
				setType: st.setType === "warmup" ? "warmup" : "normal",
				notes: typeof st.notes === "string" ? st.notes : "",
			}));
			restored.push({
				uid: blk.uid || `blk-${blk.exerciseId}`,
				exercise: ex,
				targetSets: Number(blk.targetSets) || cleanSets.length || 3,
				targetReps: blk.targetReps || "8-12",
				restSec: Number(blk.restSec) || ex.default_rest_sec || 90,
				programNote: typeof blk.programNote === "string" ? blk.programNote : "",
				sets: cleanSets,
			});
		}
		return restored.length > 0 ? restored : null;
	};

	const draftKeyForDay = (dayId: number) => (dayId === FREESTYLE_DAY_ID ? "freestyle" : String(dayId));

	// Restore saved browser draft once on mount & purge legacy v1 pre-ticked drafts
	useEffect(() => {
		if (hydratedRef.current) return;
		if (typeof window !== "undefined") {
			window.localStorage.removeItem(LEGACY_DRAFTS_KEY);
		}

		const drafts = readStoredDrafts();
		let targetDayId = initialDay?.id ?? initialProg?.days[0]?.id ?? FREESTYLE_DAY_ID;

		if (!initialDay && typeof window !== "undefined") {
			const savedDayRaw = window.localStorage.getItem(WORKOUT_ACTIVE_DAY_KEY);
			const savedDayId = savedDayRaw ? Number(savedDayRaw) : 0;
			if (savedDayId === FREESTYLE_DAY_ID || (savedDayId && findDayById(savedDayId))) {
				targetDayId = savedDayId;
			}
		}

		if (targetDayId !== FREESTYLE_DAY_ID) {
			const found = findDayById(targetDayId);
			if (found) setSelectedProgramId(found.programId);
		}

		const stored = targetDayId ? drafts[draftKeyForDay(targetDayId)] : undefined;
		const restoredBlocks = restoreStoredDraft(stored);
		if (stored && restoredBlocks) {
			setSelectedDayId(targetDayId);
			if (stored.freestyleTitle) setFreestyleTitle(stored.freestyleTitle);
			setDisplayUnit(stored.displayUnit === "lb" ? "lb" : "kg");
			setSessionDate(stored.sessionDate || getTodayISO());
			setSessionDuration(stored.sessionDuration || 50);
			setSessionNotes(stored.sessionNotes || "");
			setBlocks(restoredBlocks);
			setDraftRestored(true);
		} else if (targetDayId !== selectedDayId) {
			const found = targetDayId === FREESTYLE_DAY_ID ? null : findDayById(targetDayId);
			setSelectedDayId(targetDayId);
			setBlocks(buildDraftBlocks(found?.day ?? null));
		}

		hydratedRef.current = true;
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	// Auto-save active workout draft (only if at least one set was touched or blocks changed)
	useEffect(() => {
		if (!hydratedRef.current || !selectedDayId || typeof window === "undefined") return;
		window.localStorage.setItem(WORKOUT_ACTIVE_DAY_KEY, String(selectedDayId));
		const drafts = readStoredDrafts();
		const hasUserInput = blocks.some((b) => b.sets.some((s) => s.status !== "incomplete" || s.weight !== null || s.reps !== null));
		if (hasUserInput || (selectedDayId === FREESTYLE_DAY_ID && blocks.length > 0)) {
			drafts[draftKeyForDay(selectedDayId)] = {
				dayId: selectedDayId,
				programId: selectedProgramId,
				freestyleTitle: selectedDayId === FREESTYLE_DAY_ID ? freestyleTitle : undefined,
				displayUnit,
				sessionDate,
				sessionDuration,
				sessionNotes,
				blocks: blocks.map((blk) => ({
					uid: blk.uid,
					exerciseId: blk.exercise.id,
					targetSets: blk.targetSets,
					targetReps: blk.targetReps,
					restSec: blk.restSec,
					programNote: blk.programNote,
					sets: blk.sets,
				})),
				updatedAt: new Date().toISOString(),
			};
			writeStoredDrafts(drafts);
		} else if (drafts[draftKeyForDay(selectedDayId)]) {
			delete drafts[draftKeyForDay(selectedDayId)];
			writeStoredDrafts(drafts);
		}
	}, [selectedDayId, selectedProgramId, freestyleTitle, blocks, displayUnit, sessionDate, sessionDuration, sessionNotes]);

	const isFreestyle = selectedDayId === FREESTYLE_DAY_ID;

	const selectedDay = useMemo(() => {
		if (selectedDayId === FREESTYLE_DAY_ID) return null;
		for (const p of programs) {
			const found = p.days.find((d) => d.id === selectedDayId);
			if (found) return found;
		}
		return selectedProgram?.days[0] ?? null;
	}, [programs, selectedDayId, selectedProgram]);

	const prMap = useMemo(() => new Map(personalRecords.map((pr) => [pr.exercise_id, pr])), [personalRecords]);

	// Find previous session working sets for any exercise
	const getPreviousSetsForExercise = (exerciseId: number) => {
		for (const sess of sessions) {
			const exSets = sess.sets.filter((st) => st.exercise_id === exerciseId);
			if (exSets.length > 0) {
				const workingSets = exSets.filter((st) => st.set_type !== "warmup" && st.reps > 0);
				const refSets = workingSets.length > 0 ? workingSets : exSets;
				const maxWeightKg = Math.max(...refSets.map((s) => s.weight_kg));
				const repsAtMax = Math.max(...refSets.filter((s) => Math.abs(s.weight_kg - maxWeightKg) < 0.05).map((s) => s.reps));
				const bestE1rmKg = Math.max(...refSets.map((s) => calculateEpley1RM(s.weight_kg, s.reps)));
				return {
					date: sess.session_date,
					sets: exSets,
					workingSets: refSets,
					maxWeightKg,
					repsAtMax,
					bestE1rmKg,
				};
			}
		}
		return null;
	};

	const loadDayIntoDraft = (day: TrainingDay | null, dayIdForDraft: number, forceFresh = false) => {
		if (!forceFresh) {
			const drafts = readStoredDrafts();
			const stored = drafts[draftKeyForDay(dayIdForDraft)];
			const restored = restoreStoredDraft(stored);
			if (stored && restored) {
				if (stored.freestyleTitle) setFreestyleTitle(stored.freestyleTitle);
				setDisplayUnit(stored.displayUnit === "lb" ? "lb" : "kg");
				setSessionDate(stored.sessionDate || getTodayISO());
				setSessionDuration(stored.sessionDuration || 50);
				setSessionNotes(stored.sessionNotes || "");
				setBlocks(restored);
				setDraftRestored(true);
				return;
			}
		}
		setBlocks(buildDraftBlocks(day));
		setSessionNotes("");
		setDraftRestored(false);
	};

	const handleSelectProgram = (progId: number) => {
		setSelectedProgramId(progId);
		const prog = programs.find((p) => p.id === progId);
		const firstDay = prog?.days[0] ?? null;
		const nextDayId = firstDay?.id ?? FREESTYLE_DAY_ID;
		setSelectedDayId(nextDayId);
		loadDayIntoDraft(firstDay, nextDayId, false);
	};

	const handleSelectDay = (dayId: number) => {
		setSelectedDayId(dayId);
		const found = dayId === FREESTYLE_DAY_ID ? null : findDayById(dayId);
		if (found) setSelectedProgramId(found.programId);
		loadDayIntoDraft(found?.day ?? null, dayId, false);
	};

	const handleResetDayDraft = () => {
		const drafts = readStoredDrafts();
		delete drafts[draftKeyForDay(selectedDayId)];
		writeStoredDrafts(drafts);
		setSessionDate(getTodayISO());
		setSessionDuration(50);
		setSessionNotes("");
		if (isFreestyle) {
			setFreestyleTitle("تمرین آزاد");
			setBlocks([]);
		} else {
			setBlocks(buildDraftBlocks(selectedDay));
		}
		setDraftRestored(false);
		showToast("فرم تمرین امروز پاک و آماده ورود مجدد شد.", "info");
	};

	const handleToggleUnit = (nextUnit: WeightUnit) => {
		if (nextUnit === displayUnit) return;
		setBlocks((prev) =>
			prev.map((blk) => ({
				...blk,
				sets: blk.sets.map((st) => {
					if (st.weight === null) return st;
					const kg = convertToKg(st.weight, displayUnit);
					return { ...st, weight: convertFromKg(kg, nextUnit) };
				}),
			})),
		);
		setDisplayUnit(nextUnit);
	};

	const updateSet = (blockUid: string, setId: string, patch: Partial<DraftSet>) => {
		setBlocks((prev) =>
			prev.map((blk) =>
				blk.uid !== blockUid
					? blk
					: {
							...blk,
							sets: blk.sets.map((s) => (s.id === setId ? { ...s, ...patch } : s)),
						},
			),
		);
	};

	const toggleSingleSetConfirm = (
		blk: DraftExerciseBlock,
		st: DraftSet,
		workingNumber: number,
		prevSetWeight: number | null,
		prevSetReps: number | null,
	) => {
		triggerHaptic("light", profile.haptic_enabled);
		if (st.status === "completed") {
			updateSet(blk.uid, st.id, { status: "incomplete" });
			return;
		}

		const defaultReps = parseInt(blk.targetReps, 10) || 10;
		const resolvedWeight = st.weight ?? prevSetWeight;
		const resolvedReps = st.reps ?? prevSetReps ?? defaultReps;

		if (resolvedWeight === null) {
			showToast(`برای ست ${formatNumber(workingNumber || 1, profile.number_locale)} ابتدا وزنه را وارد کنید.`, "warning");
			return;
		}

		updateSet(blk.uid, st.id, {
			weight: resolvedWeight,
			reps: resolvedReps,
			status: "completed",
		});
	};

	const toggleAllBlockSetsStatus = (blockUid: string) => {
		const targetBlk = blocks.find((b) => b.uid === blockUid);
		if (!targetBlk) return;
		triggerHaptic("light", profile.haptic_enabled);

		const prev = getPreviousSetsForExercise(targetBlk.exercise.id);
		const allConfirmed = targetBlk.sets.every((s) => s.status !== "incomplete");
		if (allConfirmed) {
			setBlocks((prevBlks) =>
				prevBlks.map((blk) => (blk.uid !== blockUid ? blk : { ...blk, sets: blk.sets.map((s) => ({ ...s, status: "incomplete" })) })),
			);
			return;
		}

		const defaultReps = parseInt(targetBlk.targetReps, 10) || 10;
		let workingCounter = 0;
		let filledAny = false;

		const updatedSets = targetBlk.sets.map((s) => {
			const isWarmup = s.setType === "warmup";
			if (!isWarmup) workingCounter++;
			const prevSet = isWarmup ? undefined : prev?.workingSets[workingCounter - 1];
			const prevW = prevSet ? convertFromKg(prevSet.weight_kg, displayUnit) : null;
			const w = s.weight ?? prevW;
			const r = s.reps ?? prevSet?.reps ?? (w !== null ? defaultReps : null);
			if (w !== null && r !== null && r > 0) {
				filledAny = true;
				return { ...s, weight: w, reps: r, status: "completed" as SetStatus };
			}
			return s;
		});

		if (!filledAny) {
			setBulkOpenUid(blockUid);
			setBulkSets(targetBlk.targetSets || 3);
			setBulkReps(defaultReps);
			setBulkWeight(displayUnit === "kg" ? 20 : 45);
			showToast("وزنه و تکرار را در کادر بالا وارد و یکجا اعمال کنید.", "info");
			return;
		}

		setBlocks((prevBlks) => prevBlks.map((blk) => (blk.uid === blockUid ? { ...blk, sets: updatedSets } : blk)));
	};

	const addSetToBlock = (blockUid: string) => {
		triggerHaptic("light", profile.haptic_enabled);
		setBlocks((prev) =>
			prev.map((blk) => {
				if (blk.uid !== blockUid) return blk;
				const working = blk.sets.filter((s) => s.setType === "normal");
				const last = working[working.length - 1] ?? blk.sets[blk.sets.length - 1];
				const hasValues = last?.weight !== null && (last?.reps ?? 0) > 0;
				return {
					...blk,
					sets: [
						...blk.sets,
						{
							id: `set-${Date.now()}-${Math.random()}`,
							weight: last?.weight ?? null,
							reps: last?.reps ?? null,
							rpe: last?.rpe ?? 8,
							status: hasValues ? "completed" : "incomplete",
							setType: "normal",
							notes: "",
						},
					],
				};
			}),
		);
	};

	const addWarmupSetToBlock = (blockUid: string) => {
		triggerHaptic("light", profile.haptic_enabled);
		setBlocks((prev) =>
			prev.map((blk) => {
				if (blk.uid !== blockUid) return blk;
				const firstWorking = blk.sets.find((s) => s.setType === "normal" && s.weight !== null);
				const suggestedWeight =
					firstWorking && firstWorking.weight !== null
						? Math.max(0, Math.round((firstWorking.weight * 0.5) / 2.5) * 2.5)
						: displayUnit === "kg"
							? 20
							: 45;
				const warmupSet: DraftSet = {
					id: `warmup-${Date.now()}-${Math.random()}`,
					weight: suggestedWeight,
					reps: 10,
					rpe: 6,
					status: "completed",
					setType: "warmup",
					notes: "",
				};
				const firstNormalIdx = blk.sets.findIndex((s) => s.setType === "normal");
				if (firstNormalIdx === -1) {
					return { ...blk, sets: [...blk.sets, warmupSet] };
				}
				const nextSets = [...blk.sets];
				nextSets.splice(firstNormalIdx, 0, warmupSet);
				return { ...blk, sets: nextSets };
			}),
		);
	};

	const removeSetFromBlock = (blockUid: string, setId: string) => {
		setBlocks((prev) => prev.map((blk) => (blk.uid !== blockUid ? blk : { ...blk, sets: blk.sets.filter((s) => s.id !== setId) })));
	};

	const copySetToFollowing = (blockUid: string, fromIdx: number) => {
		triggerHaptic("light", profile.haptic_enabled);
		setBlocks((prev) =>
			prev.map((blk) => {
				if (blk.uid !== blockUid) return blk;
				const source = blk.sets[fromIdx];
				if (!source || source.weight === null || source.reps === null) return blk;
				return {
					...blk,
					sets: blk.sets.map((s, idx) =>
						idx > fromIdx && s.setType === source.setType
							? {
									...s,
									weight: source.weight,
									reps: source.reps,
									rpe: source.rpe,
									status: "completed",
								}
							: s,
					),
				};
			}),
		);
		showToast("وزنه و تکرار روی ست‌های بعدی اعمال شد.", "info");
	};

	const applyBulkSets = (blockUid: string) => {
		triggerHaptic("medium", profile.haptic_enabled);
		setBlocks((prev) =>
			prev.map((blk) => {
				if (blk.uid !== blockUid) return blk;
				const existingWarmups = blk.sets.filter((s) => s.setType === "warmup");
				const generated: DraftSet[] = Array.from({ length: Math.max(1, bulkSets) }).map((_, idx) => ({
					id: `bulk-${Date.now()}-${idx}`,
					weight: Math.max(0, bulkWeight),
					reps: Math.max(1, bulkReps),
					rpe: 8,
					status: "completed",
					setType: "normal",
					notes: "",
				}));
				return { ...blk, sets: [...existingWarmups, ...generated] };
			}),
		);
		setBulkOpenUid(null);
		showToast(`${formatNumber(bulkSets, profile.number_locale)} ست آماده ذخیره شد.`, "success");
	};

	const repeatLastSessionForBlock = (blockUid: string, exerciseId: number) => {
		const prev = getPreviousSetsForExercise(exerciseId);
		if (!prev) {
			showToast("سابقه‌ای از این حرکت ثبت نشده است.", "info");
			return;
		}
		triggerHaptic("medium", profile.haptic_enabled);
		setBlocks((prevBlks) =>
			prevBlks.map((blk) => {
				if (blk.uid !== blockUid) return blk;
				return {
					...blk,
					sets: prev.sets.map((st, idx) => ({
						id: `rep-${Date.now()}-${idx}`,
						weight: convertFromKg(st.weight_kg, displayUnit),
						reps: st.reps,
						rpe: st.rpe ?? 8,
						status: "completed",
						setType: st.set_type === "warmup" ? "warmup" : "normal",
						notes: "",
					})),
				};
			}),
		);
		showToast("مقادیر آخرین جلسه پر شد — حالا می‌توانید تغییرات امروز را اعمال و ذخیره کنید.", "success");
	};

	const handleApplyParsedNote = (parsed: ParsedNoteResult) => {
		if (parsed.detectedDateISO) {
			setSessionDate(parsed.detectedDateISO);
		}
		if (isFreestyle && parsed.title) {
			setFreestyleTitle(parsed.title);
		}

		const dayExById = new Map((selectedDay?.exercises ?? []).map((pe) => [pe.exercise_id, pe]));

		const newBlocks: DraftExerciseBlock[] = [];
		parsed.exercises.forEach((pEx, idx) => {
			if (!pEx.matchedExerciseId) return;
			const exObj = exerciseMap.get(pEx.matchedExerciseId);
			if (!exObj) return;

			const validSets = pEx.sets.filter((s) => s.weight !== null && s.reps !== null && s.reps > 0);
			if (validSets.length === 0) return;

			const peMeta = dayExById.get(exObj.id);
			newBlocks.push({
				uid: `note-${exObj.id}-${idx}-${Date.now()}`,
				exercise: exObj,
				targetSets: peMeta?.target_sets ?? validSets.filter((s) => s.set_type !== "warmup").length,
				targetReps: peMeta?.target_reps ?? "8-12",
				restSec: peMeta?.rest_sec ?? exObj.default_rest_sec ?? 90,
				programNote: peMeta?.notes ?? "",
				sets: validSets.map((s, sIdx) => ({
					id: `note-st-${idx}-${sIdx}-${Date.now()}`,
					weight: s.unit === displayUnit ? s.weight! : convertFromKg(convertToKg(s.weight!, s.unit), displayUnit),
					reps: s.reps!,
					rpe: 8,
					status: s.status === "failed" ? "failed" : "completed",
					setType: s.set_type === "warmup" ? "warmup" : "normal",
					notes: "",
				})),
			});
		});

		if (newBlocks.length === 0) {
			showToast("ست معتبری برای بارگذاری در فرم یافت نشد.", "warning");
			return;
		}

		setBlocks(newBlocks);
		setSessionNotes((prev) => prev || "واردشده از Apple Notes");
		showToast(
			`${formatNumber(newBlocks.length, profile.number_locale)} حرکت از نوت وارد فرم شد — پس از بررسی دکمه «ذخیره تمرین» را بزنید.`,
			"success",
		);
	};

	// Only confirmed sets (status !== 'incomplete' with valid weight & reps) count toward volume & saving
	const totalDraftVolume = useMemo(() => {
		let sum = 0;
		for (const blk of blocks) {
			for (const st of blk.sets) {
				if (st.status === "incomplete" || st.setType === "warmup") continue;
				if (st.weight === null || st.reps === null || st.reps <= 0) continue;
				sum += Math.max(0, st.weight) * Math.max(0, st.reps);
			}
		}
		return Math.round(sum);
	}, [blocks]);

	const totalConfirmedWorkingSets = useMemo(
		() =>
			blocks.reduce(
				(acc, b) =>
					acc +
					b.sets.filter((s) => s.status !== "incomplete" && s.setType !== "warmup" && s.weight !== null && s.reps !== null && s.reps > 0)
						.length,
				0,
			),
		[blocks],
	);

	const totalConfirmedWarmupSets = useMemo(
		() =>
			blocks.reduce(
				(acc, b) =>
					acc +
					b.sets.filter((s) => s.status !== "incomplete" && s.setType === "warmup" && s.weight !== null && s.reps !== null && s.reps > 0)
						.length,
				0,
			),
		[blocks],
	);

	const handleSaveSession = async () => {
		const payloadSets: {
			exercise_id: number;
			set_number: number;
			weight_kg: number;
			reps: number;
			rpe: number;
			rest_sec: number;
			status: SetStatus;
			set_type: SetType;
			notes: string;
		}[] = [];

		const summaryExercises: SavedSummaryExercise[] = [];
		let prCount = 0;
		let improvedCount = 0;
		let plateauCount = 0;
		let declinedCount = 0;

		for (const blk of blocks) {
			const confirmedSets = blk.sets.filter((st) => st.status !== "incomplete" && st.weight !== null && st.reps !== null && st.reps > 0);
			if (confirmedSets.length === 0) continue;

			confirmedSets.forEach((st, idx) => {
				payloadSets.push({
					exercise_id: blk.exercise.id,
					set_number: idx + 1,
					weight_kg: convertToKg(st.weight!, displayUnit),
					reps: st.reps!,
					rpe: st.rpe,
					rest_sec: blk.restSec,
					status: st.status,
					set_type: st.setType,
					notes: st.notes,
				});
			});

			const workingConfirmed = confirmedSets.filter((s) => s.setType !== "warmup");
			if (workingConfirmed.length > 0) {
				const bestWeight = Math.max(...workingConfirmed.map((s) => s.weight!));
				const bestRepsAtMax = Math.max(...workingConfirmed.filter((s) => Math.abs(s.weight! - bestWeight) < 0.05).map((s) => s.reps!));
				const bestE1rmKg = Math.max(...workingConfirmed.map((s) => calculateEpley1RM(convertToKg(s.weight!, displayUnit), s.reps!)));

				const pr = prMap.get(blk.exercise.id);
				const prev = getPreviousSetsForExercise(blk.exercise.id);
				const bestWeightKg = convertToKg(bestWeight, displayUnit);

				let outcome: SavedSummaryExercise["outcome"] = "new";
				let deltaWeight = 0;

				if (pr && bestE1rmKg > pr.best_e1rm_kg) {
					outcome = "pr";
					prCount++;
					if (prev) {
						deltaWeight = Math.round((bestWeight - convertFromKg(prev.maxWeightKg, displayUnit)) * 10) / 10;
					}
				} else if (prev) {
					const prevWeightDisplay = convertFromKg(prev.maxWeightKg, displayUnit);
					deltaWeight = Math.round((bestWeight - prevWeightDisplay) * 10) / 10;
					const weightDeltaKg = bestWeightKg - prev.maxWeightKg;
					const e1rmDeltaKg = bestE1rmKg - prev.bestE1rmKg;
					const repsDelta = Math.abs(weightDeltaKg) < 0.25 ? bestRepsAtMax - prev.repsAtMax : 0;

					if (weightDeltaKg >= 0.5 || e1rmDeltaKg >= 0.5 || repsDelta > 0) {
						outcome = "improved";
						improvedCount++;
					} else if (weightDeltaKg <= -0.5 || e1rmDeltaKg <= -1) {
						outcome = "declined";
						declinedCount++;
					} else {
						outcome = "plateau";
						plateauCount++;
					}
				}

				summaryExercises.push({
					exerciseId: blk.exercise.id,
					nameFa: blk.exercise.name_fa,
					bestWeight,
					bestReps: bestRepsAtMax,
					outcome,
					deltaWeight,
				});
			}
		}

		if (payloadSets.length === 0) {
			showToast("حداقل یک ست را با وزنه و تکرار وارد کنید.", "warning");
			return;
		}

		const chosenDayName = isFreestyle ? freestyleTitle.trim() || "تمرین آزاد" : (selectedDay?.name ?? "تمرین آزاد");

		setSaving(true);
		try {
			const res = await fetch("/api/sessions", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					program_id: isFreestyle ? null : (selectedProgram?.id ?? null),
					training_day_id: isFreestyle ? null : (selectedDay?.id ?? null),
					day_name: chosenDayName,
					session_date: sessionDate,
					duration_min: sessionDuration,
					notes: sessionNotes,
					sets: payloadSets,
				}),
			});
			const json = await res.json();
			if (!res.ok) throw new Error(json.error);

			const drafts = readStoredDrafts();
			delete drafts[draftKeyForDay(selectedDayId)];
			writeStoredDrafts(drafts);

			onRefreshData(json);
			triggerHaptic("success", profile.haptic_enabled);

			const primaryExId = summaryExercises[0]?.exerciseId ?? payloadSets[0]?.exercise_id ?? null;

			setSavedSummary({
				dayName: chosenDayName,
				sessionDate,
				totalWorkingSets: payloadSets.filter((s) => s.set_type !== "warmup").length,
				totalVolume: totalDraftVolume,
				unit: displayUnit,
				prCount,
				improvedCount,
				plateauCount,
				declinedCount,
				primaryExerciseId: primaryExId,
				exercises: summaryExercises,
			});

			setDraftRestored(false);
			setSessionNotes("");
			setBlocks(isFreestyle ? [] : buildDraftBlocks(selectedDay));
			showToast("تمرین امروز با موفقیت در تاریخچه و صفحه پیشرفت ثبت شد!", "success");
		} catch (err) {
			showToast(err instanceof Error ? err.message : "خطا در ثبت تمرین", "error");
		} finally {
			setSaving(false);
		}
	};

	const filteredAddExercises = useMemo(() => {
		const q = exQuery.trim().toLowerCase();
		return exercises.filter((e) => {
			const matchesMuscle = exMuscleFilter === "همه" || e.primary_muscle === exMuscleFilter;
			if (!matchesMuscle) return false;
			if (!q) return true;
			return (
				e.name_fa.toLowerCase().includes(q) ||
				e.name_en.toLowerCase().includes(q) ||
				e.primary_muscle.toLowerCase().includes(q) ||
				e.equipment.toLowerCase().includes(q)
			);
		});
	}, [exercises, exQuery, exMuscleFilter]);

	const totalConfirmedAny = totalConfirmedWorkingSets + totalConfirmedWarmupSets;

	return (
		<div className='w-full space-y-5 pb-24'>
			{/* Top Bar */}
			<div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4'>
				<div>
					<h1 className='text-2xl font-black text-slate-900 dark:text-white'>ثبت تمرین در خانه</h1>
					<p className='text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1'>
						روز تمرین را انتخاب کنید، ست‌ها و وزنه‌ها را دستی یا از نوت آپلود کنید و سپس دکمه ذخیره را بزنید
					</p>
				</div>

				<div className='flex flex-wrap items-center gap-2'>
					{/* Unit toggle */}
					<div className='flex items-center p-1 rounded-xl bg-white dark:bg-[#131720] border border-slate-200 dark:border-slate-800'>
						<button
							type='button'
							onClick={() => handleToggleUnit("kg")}
							className={`min-h-[36px] px-3 rounded-lg text-xs font-bold ${
								displayUnit === "kg" ? "bg-[var(--accent)] text-[var(--accent-fg)]" : "text-slate-500"
							}`}>
							کیلو (kg)
						</button>
						<button
							type='button'
							onClick={() => handleToggleUnit("lb")}
							className={`min-h-[36px] px-3 rounded-lg text-xs font-bold ${
								displayUnit === "lb" ? "bg-[var(--accent)] text-[var(--accent-fg)]" : "text-slate-500"
							}`}>
							پوند (lb)
						</button>
					</div>

					<button
						type='button'
						onClick={() => setNotesModalState({ open: true, mode: "parse" })}
						className='min-h-[42px] px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap'>
						<Upload className='w-4 h-4' />
						<span>آپلود / ورود از نوت</span>
					</button>

					{!isFreestyle && selectedDay && (
						<button
							type='button'
							onClick={() => setNotesModalState({ open: true, mode: "generate" })}
							className='min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131720] text-xs font-bold flex items-center gap-1.5 hover:border-[var(--accent)] whitespace-nowrap'>
							<NotebookText className='w-4 h-4 text-[var(--accent)]' />
							<span>گرفتن نوت برای باشگاه</span>
						</button>
					)}
				</div>
			</div>

			{/* Program, Day & Date Selector */}
			<div className='rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131720] p-4 space-y-3'>
				{programs.length > 1 && (
					<div className='flex flex-col sm:flex-row sm:items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800'>
						<span className='text-xs font-bold text-slate-500 dark:text-slate-400 shrink-0'>انتخاب برنامه تمرینی:</span>
						<select
							value={selectedProgram?.id ?? ""}
							onChange={(e) => handleSelectProgram(Number(e.target.value))}
							className='min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 text-xs font-bold text-slate-900 dark:text-white'>
							{programs.map((p) => (
								<option key={p.id} value={p.id}>
									{p.name} {p.is_active ? "(برنامه فعال)" : ""}
								</option>
							))}
						</select>
					</div>
				)}

				<div className='flex flex-wrap items-center gap-2'>
					{selectedProgram?.days.map((d) => (
						<button
							key={d.id}
							type='button'
							onClick={() => handleSelectDay(d.id)}
							className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
								selectedDay?.id === d.id
									? "bg-[var(--accent)] text-[var(--accent-fg)]"
									: "bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300"
							}`}>
							{d.name}
						</button>
					))}
					<button
						type='button'
						onClick={() => handleSelectDay(FREESTYLE_DAY_ID)}
						className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 ${
							isFreestyle
								? "bg-[var(--accent)] text-[var(--accent-fg)]"
								: "border border-dashed border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-[var(--accent)]"
						}`}>
						<Sparkles className='w-3.5 h-3.5' />
						<span>تمرین آزاد</span>
					</button>

					<div className='flex items-center gap-2 mr-auto'>
						<button
							type='button'
							onClick={handleResetDayDraft}
							title='پاک کردن فرم این روز و شروع مجدد'
							className='min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white flex items-center gap-1.5 whitespace-nowrap'>
							<RotateCcw className='w-3.5 h-3.5' />
							<span>پاک کردن فرم</span>
						</button>
					</div>
				</div>

				{isFreestyle && (
					<div className='flex flex-col sm:flex-row sm:items-center gap-2 pt-1'>
						<span className='text-xs font-bold text-slate-600 dark:text-slate-300 shrink-0'>عنوان تمرین آزاد:</span>
						<input
							type='text'
							value={freestyleTitle}
							onChange={(e) => setFreestyleTitle(e.target.value)}
							placeholder='مثلاً: بالاتنه ترکیبی، تمرین سریع...'
							className='flex-1 min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 text-xs font-bold'
						/>
					</div>
				)}

				{/* Program Day Notes Banner (Warmup & Coaching Notes) */}
				{!isFreestyle && selectedDay?.notes && (
					<div className='px-3.5 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 flex items-start gap-2'>
						<Info className='w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5' />
						<span className='leading-relaxed'>{selectedDay.notes}</span>
					</div>
				)}

				{/* Compact Collapsible Metadata Summary Row */}
				<div className='flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs'>
					<div className='flex flex-wrap items-center gap-2 text-slate-600 dark:text-slate-300'>
						<span className='font-mono-num font-bold text-slate-900 dark:text-white'>
							{formatDate(sessionDate, profile.calendar_type, profile.number_locale)}
						</span>
						<span className='text-slate-400'>·</span>
						<span className='font-mono-num'>{formatNumber(sessionDuration, profile.number_locale)} دقیقه</span>
						{sessionNotes.trim() && (
							<>
								<span className='text-slate-400'>·</span>
								<span className='text-slate-500 dark:text-slate-400 max-w-[200px] truncate'>{sessionNotes}</span>
							</>
						)}
						{draftRestored && (
							<>
								<span className='text-slate-400'>·</span>
								<span className='text-[11px] text-[var(--accent)] font-bold'>پیش‌نویس ناتمام بازیابی شد</span>
							</>
						)}
					</div>

					<button
						type='button'
						onClick={() => setDetailsOpen((o) => !o)}
						className='min-h-[34px] px-3 rounded-xl border border-slate-200 dark:border-slate-800 text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:border-[var(--accent)] flex items-center gap-1.5 whitespace-nowrap'>
						<span>{detailsOpen ? "بستن جزئیات" : "تاریخ / مدت / یادداشت"}</span>
						<ChevronDown className={`w-3.5 h-3.5 transition-transform ${detailsOpen ? "rotate-180" : ""}`} />
					</button>
				</div>

				{detailsOpen && (
					<div className='grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800'>
						<div className='block'>
							<span className='text-[11px] font-semibold text-slate-500 block mb-1'>تاریخ جلسه</span>
							<DatePickerField
								value={sessionDate}
								onChange={setSessionDate}
								calendarType={profile.calendar_type}
								locale={profile.number_locale}
							/>
						</div>
						<label className='block'>
							<span className='text-[11px] font-semibold text-slate-500'>مدت تمرین (دقیقه)</span>
							<input
								type='number'
								min={5}
								max={300}
								value={sessionDuration}
								onChange={(e) => setSessionDuration(Number(e.target.value) || 45)}
								className='mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 text-xs font-mono-num'
							/>
						</label>
						<label className='block'>
							<span className='text-[11px] font-semibold text-slate-500'>یادداشت جلسه</span>
							<input
								type='text'
								value={sessionNotes}
								onChange={(e) => setSessionNotes(e.target.value)}
								placeholder='انرژی، کیفیت خواب یا فرم...'
								className='mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 text-xs'
							/>
						</label>
					</div>
				)}
			</div>

			{/* Empty Freestyle CTA */}
			{blocks.length === 0 && (
				<div className='rounded-3xl border border-dashed border-slate-300 dark:border-slate-800 bg-white/60 dark:bg-[#131720]/60 p-8 text-center space-y-3'>
					<p className='text-sm font-bold text-slate-700 dark:text-slate-200'>
						{isFreestyle
							? "حالت تمرین آزاد فعال است — حرکات دلخواهت را انتخاب کن یا فایل/متن نوت باشگاه را وارد کن."
							: "این روز تمرینی هنوز حرکتی ندارد."}
					</p>
					<div className='flex flex-wrap items-center justify-center gap-2.5'>
						<button
							type='button'
							onClick={() => {
								setPickerMode("add");
								setExMuscleFilter("همه");
								setShowAddEx(true);
							}}
							className='min-h-[44px] px-5 rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-extrabold text-xs inline-flex items-center gap-2'>
							<Plus className='w-4 h-4' />
							<span>افزودن اولین حرکت</span>
						</button>
						<button
							type='button'
							onClick={() => setNotesModalState({ open: true, mode: "parse" })}
							className='min-h-[44px] px-5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131720] font-bold text-xs inline-flex items-center gap-2 hover:border-[var(--accent)]'>
							<Upload className='w-4 h-4 text-[var(--accent)]' />
							<span>آپلود / ورود از نوت</span>
						</button>
					</div>
				</div>
			)}

			{/* Exercise Blocks */}
			<div className='grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-6 items-stretch'>
				{blocks.map((blk, bIdx) => {
					const pr = prMap.get(blk.exercise.id);
					const prev = getPreviousSetsForExercise(blk.exercise.id);
					const workingSets = blk.sets.filter((s) => s.setType !== "warmup");
					const confirmedWorkingSets = workingSets.filter(
						(s) => s.status !== "incomplete" && s.weight !== null && s.reps !== null && s.reps > 0,
					);
					const warmupSetsCount = blk.sets.length - workingSets.length;
					const blockVolume = Math.round(
						confirmedWorkingSets.reduce((acc, s) => acc + Math.max(0, s.weight ?? 0) * Math.max(0, s.reps ?? 0), 0),
					);
					const bestDraftE1RM = confirmedWorkingSets.reduce((best, s) => {
						const e1 = calculateEpley1RM(convertToKg(s.weight!, displayUnit), s.reps!);
						return e1 > best ? e1 : best;
					}, 0);
					const bestDraftWeightKg = confirmedWorkingSets.reduce((best, s) => {
						const kg = convertToKg(s.weight!, displayUnit);
						return kg > best ? kg : best;
					}, 0);
					const isNewPr = confirmedWorkingSets.length > 0 && (pr ? bestDraftE1RM > pr.best_e1rm_kg : bestDraftE1RM > 0);

					// Live progression trend comparison vs previous session
					let liveTrendBadge: {
						label: string;
						cls: string;
						type: "up" | "down" | "flat";
					} | null = null;
					if (confirmedWorkingSets.length > 0 && prev) {
						const weightDeltaKg = Math.round((bestDraftWeightKg - prev.maxWeightKg) * 10) / 10;
						const e1rmDeltaKg = Math.round((bestDraftE1RM - prev.bestE1rmKg) * 10) / 10;
						const bestRepsAtMax = Math.max(
							...confirmedWorkingSets
								.filter((s) => Math.abs(convertToKg(s.weight!, displayUnit) - bestDraftWeightKg) < 0.05)
								.map((s) => s.reps!),
						);
						const repsDelta = Math.abs(weightDeltaKg) < 0.25 ? bestRepsAtMax - prev.repsAtMax : 0;
						const deltaDisplay = convertFromKg(Math.abs(weightDeltaKg), displayUnit);

						if (weightDeltaKg >= 0.5) {
							liveTrendBadge = {
								type: "up",
								label: `+${formatNumber(deltaDisplay, profile.number_locale)} ${unitLabel(displayUnit)} ↑`,
								cls: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
							};
						} else if (e1rmDeltaKg >= 0.5 || repsDelta > 0) {
							liveTrendBadge = {
								type: "up",
								label: "تکرار / توان بیشتر ↑",
								cls: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
							};
						} else if (weightDeltaKg <= -0.5 || e1rmDeltaKg <= -1) {
							liveTrendBadge = {
								type: "down",
								label:
									weightDeltaKg <= -0.5
										? `-${formatNumber(deltaDisplay, profile.number_locale)} ${unitLabel(displayUnit)} ↓`
										: "کمتر از قبل ↓",
								cls: "bg-rose-500/12 text-rose-600 dark:text-rose-400 border-rose-500/30",
							};
						} else {
							liveTrendBadge = {
								type: "flat",
								label: "مشابه قبل —",
								cls: "bg-amber-500/12 text-amber-600 dark:text-amber-400 border-amber-500/30",
							};
						}
					}

					const confirmedWorkingCount = confirmedWorkingSets.length;
					const allSetsDone = workingSets.length > 0 && confirmedWorkingCount === workingSets.length;

					let runningWorkingIdx = 0;

					return (
						<motion.section
							key={blk.uid}
							initial={{ opacity: 0, y: 12 }}
							animate={{ opacity: 1, y: 0 }}
							transition={{ duration: 0.22, delay: bIdx * 0.03 }}
							className={`h-full flex flex-col relative rounded-2xl sm:rounded-3xl border backdrop-blur-xl bg-white/80 dark:bg-[#131720]/75 overflow-hidden transition-all shadow-[0_12px_32px_-16px_rgba(15,23,42,0.14),inset_0_1px_0_0_rgba(255,255,255,0.8)] dark:shadow-[0_18px_40px_-18px_rgba(0,0,0,0.65),inset_0_1px_0_0_rgba(255,255,255,0.07)] ${
								allSetsDone
									? "border-[var(--accent)]/45 dark:border-[var(--accent)]/40"
									: "border-slate-200/85 dark:border-white/[0.08]"
							}`}>
							{/* Header */}
							<div className='p-4 sm:p-5 sm:pb-4 space-y-3 bg-gradient-to-b from-white/60 to-transparent dark:from-white/[0.03] dark:to-transparent'>
								<div className='flex items-start justify-between gap-3'>
									<div className='min-w-0'>
										<div className='flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] sm:text-xs text-slate-500 dark:text-slate-400'>
											<span className='font-bold text-slate-700 dark:text-slate-200 tabular-nums'>
												حرکت {formatNumber(bIdx + 1, profile.number_locale)}
											</span>
											<span aria-hidden='true'>·</span>
											<span>{blk.exercise.primary_muscle}</span>
											<span aria-hidden='true'>·</span>
											<span
												className={`font-mono-num tabular-nums ${
													confirmedWorkingCount > 0 ? "text-[var(--accent)] font-bold" : "text-slate-400"
												}`}>
												{formatNumber(confirmedWorkingCount, profile.number_locale)} از{" "}
												{formatNumber(workingSets.length, profile.number_locale)} آماده ذخیره
											</span>
											{warmupSetsCount > 0 && (
												<>
													<span aria-hidden='true'>·</span>
													<span className='font-bold text-amber-600 dark:text-amber-300 tabular-nums'>
														{formatNumber(warmupSetsCount, profile.number_locale)} گرم‌کردن
													</span>
												</>
											)}
											{isNewPr && (
												<span className='px-2 py-0.5 rounded-lg bg-[var(--accent-soft)] font-extrabold text-[var(--accent)] inline-flex items-center gap-1'>
													<Trophy className='w-3 h-3' />
													PR جدید
												</span>
											)}
											{liveTrendBadge && (
												<span
													className={`px-2 py-0.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 ${liveTrendBadge.cls}`}>
													{liveTrendBadge.type === "up" && <TrendingUp className='w-3 h-3' />}
													{liveTrendBadge.type === "down" && <TrendingDown className='w-3 h-3' />}
													{liveTrendBadge.type === "flat" && <Minus className='w-3 h-3' />}
													<span>{liveTrendBadge.label}</span>
												</span>
											)}
										</div>

										<h3 className='text-base sm:text-lg font-black text-slate-900 dark:text-white leading-snug mt-1.5'>
											{blk.exercise.name_fa}
										</h3>

										<div className='flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400 mt-1'>
											<span>{blk.exercise.name_en}</span>
											<span aria-hidden='true'>·</span>
											<span className='font-mono-num tabular-nums text-slate-700 dark:text-slate-200 font-semibold'>
												هدف: {formatNumber(blk.targetSets, profile.number_locale)} × {blk.targetReps}
											</span>
											{prev && (
												<>
													<span aria-hidden='true'>·</span>
													<span>
														جلسه قبل:{" "}
														{formatNumber(convertFromKg(prev.maxWeightKg, displayUnit), profile.number_locale)}×
														{formatNumber(prev.repsAtMax, profile.number_locale)} (
														{formatDate(prev.date, profile.calendar_type, profile.number_locale, "short")})
													</span>
												</>
											)}
										</div>

										{blk.programNote && (
											<p className='mt-1.5 text-[11px] text-[var(--accent)] font-semibold leading-relaxed'>
												نکته برنامه: {blk.programNote}
											</p>
										)}
									</div>

									<div className='flex items-center gap-1.5 shrink-0'>
										{onInspectExercise && (
											<button
												type='button'
												onClick={() => onInspectExercise(blk.exercise.id)}
												aria-label='نمودار پیشرفت این حرکت'
												title='مشاهده تاریخچه و نمودار پیشرفت این حرکت'
												className='min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl border border-slate-200/80 dark:border-white/[0.09] bg-white/70 dark:bg-white/[0.04] backdrop-blur-md text-slate-500 hover:text-[var(--accent)] hover:border-[var(--accent)]/50 transition-colors'>
												<BarChart3 className='w-4 h-4' />
											</button>
										)}
										<button
											type='button'
											onClick={() => {
												setPickerMode({ swapUid: blk.uid });
												setExMuscleFilter(blk.exercise.primary_muscle || "همه");
												setExQuery("");
												setShowAddEx(true);
											}}
											aria-label='تعویض سریع حرکت'
											title='تعویض سریع با حرکت هم‌گروه'
											className='min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl border border-slate-200/80 dark:border-white/[0.09] bg-white/70 dark:bg-white/[0.04] backdrop-blur-md text-slate-500 hover:text-[var(--accent)] hover:border-[var(--accent)]/50 transition-colors'>
											<ArrowLeftRight className='w-4 h-4' />
										</button>
										<button
											type='button'
											onClick={() => setBlocks((prevBlks) => prevBlks.filter((x) => x.uid !== blk.uid))}
											aria-label='حذف حرکت'
											title='حذف حرکت'
											className='min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl border border-slate-200/80 dark:border-white/[0.09] bg-white/70 dark:bg-white/[0.04] backdrop-blur-md text-slate-400 hover:text-rose-500 hover:border-rose-500/40 hover:bg-rose-500/10 transition-colors'>
											<Trash2 className='w-4 h-4' />
										</button>
									</div>
								</div>

								<div className='flex flex-wrap items-center gap-2 pt-0.5'>
									<button
										type='button'
										onClick={() => toggleAllBlockSetsStatus(blk.uid)}
										title={allSetsDone ? "برداشتن تیک همه ست‌ها" : "پرکردن/تیک زدن یکجای ست‌ها"}
										className={`min-h-[36px] px-3 rounded-xl border backdrop-blur-md text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
											allSetsDone
												? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]"
												: "border-slate-200/80 dark:border-white/[0.09] bg-white/75 dark:bg-white/[0.04] hover:border-[var(--accent)]"
										}`}>
										<CheckCheck className='w-3.5 h-3.5' />
										<span>{allSetsDone ? "همه تیک خورد" : "تیک همه ست‌ها"}</span>
									</button>
									{prev && (
										<button
											type='button'
											onClick={() => repeatLastSessionForBlock(blk.uid, blk.exercise.id)}
											title='کپی وزنه‌ها و تکرارهای آخرین جلسه'
											className='min-h-[36px] px-3 rounded-xl border border-slate-200/80 dark:border-white/[0.09] bg-white/75 dark:bg-white/[0.04] backdrop-blur-md text-xs font-bold flex items-center gap-1.5 hover:border-[var(--accent)] hover:bg-white dark:hover:bg-white/[0.08] transition-colors whitespace-nowrap'>
											<RotateCcw className='w-3.5 h-3.5' />
											<span>کپی جلسه قبل</span>
										</button>
									)}
									<button
										type='button'
										onClick={() => {
											const prevBest = prev ? convertFromKg(prev.maxWeightKg, displayUnit) : 60;
											setBulkOpenUid(bulkOpenUid === blk.uid ? null : blk.uid);
											setBulkSets(blk.targetSets || 4);
											setBulkReps(parseInt(blk.targetReps, 10) || 8);
											setBulkWeight(blk.sets[0]?.weight ?? prevBest);
										}}
										title='تنظیم یکجای تعداد ست، تکرار و وزنه'
										className={`min-h-[36px] px-3 rounded-xl border backdrop-blur-md text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
											bulkOpenUid === blk.uid
												? "border-[var(--accent)] bg-[var(--accent-soft)] text-slate-900 dark:text-white"
												: "border-slate-200/80 dark:border-white/[0.09] bg-white/75 dark:bg-white/[0.04] hover:border-[var(--accent)] hover:bg-white dark:hover:bg-white/[0.08]"
										}`}>
										<Zap className='w-3.5 h-3.5 text-[var(--accent)]' />
										<span>ثبت یکجا</span>
									</button>
									{blk.exercise.form_tips && (
										<button
											type='button'
											onClick={() => setOpenTipsUid(openTipsUid === blk.uid ? null : blk.uid)}
											title='نمایش نکات فرم اجرایی حرکت'
											className={`min-h-[36px] px-3 rounded-xl border backdrop-blur-md text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
												openTipsUid === blk.uid
													? "border-[var(--accent)] bg-[var(--accent-soft)] text-slate-900 dark:text-white"
													: "border-slate-200/80 dark:border-white/[0.09] bg-white/75 dark:bg-white/[0.04] hover:border-[var(--accent)] hover:bg-white dark:hover:bg-white/[0.08]"
											}`}>
											<Info className='w-3.5 h-3.5 text-[var(--accent)]' />
											<span>نکته فرم</span>
										</button>
									)}
								</div>
							</div>

							{/* Inline Collapsible Form Tips */}
							{openTipsUid === blk.uid && blk.exercise.form_tips && (
								<div className='px-4 sm:px-5 py-3 bg-slate-50/90 dark:bg-white/[0.04] border-t border-slate-200/65 dark:border-white/[0.07] text-xs space-y-1.5'>
									<div className='font-bold text-slate-900 dark:text-white flex items-center gap-1.5'>
										<Info className='w-3.5 h-3.5 text-[var(--accent)]' />
										<span>نکته اجرای صحیح</span>
									</div>
									<p className='text-slate-600 dark:text-slate-300 leading-relaxed'>{blk.exercise.form_tips}</p>
									<div className='flex flex-wrap items-center gap-3 text-[11px] text-slate-500 pt-0.5'>
										<span>تجهیزات: {blk.exercise.equipment}</span>
										{blk.exercise.secondary_muscles && <span>عضلات کمکی: {blk.exercise.secondary_muscles}</span>}
									</div>
								</div>
							)}

							{/* Bulk Set Builder */}
							{bulkOpenUid === blk.uid && (
								<div className='px-4 sm:px-5 py-3.5 bg-[var(--accent-soft)] backdrop-blur-md border-t border-[var(--accent)]/25 grid grid-cols-2 sm:grid-cols-4 gap-2.5 items-end'>
									<label className='block'>
										<span className='text-[11px] font-bold text-slate-700 dark:text-slate-200'>تعداد ست</span>
										<input
											type='number'
											min={1}
											max={15}
											value={bulkSets}
											onFocus={(e) => e.currentTarget.select()}
											onChange={(e) => setBulkSets(Number(e.target.value) || 1)}
											className='mt-1 w-full min-h-[40px] rounded-xl bg-white/90 dark:bg-slate-950/90 border border-slate-200/90 dark:border-white/10 px-3 text-sm font-mono-num font-bold tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none'
										/>
									</label>
									<label className='block'>
										<span className='text-[11px] font-bold text-slate-700 dark:text-slate-200'>تکرار</span>
										<input
											type='number'
											min={1}
											max={100}
											value={bulkReps}
											onFocus={(e) => e.currentTarget.select()}
											onChange={(e) => setBulkReps(Number(e.target.value) || 1)}
											className='mt-1 w-full min-w-0 min-h-[40px] rounded-xl bg-white/90 dark:bg-slate-950/90 border border-slate-200/90 dark:border-white/10 px-3 text-sm font-mono-num font-bold tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none'
										/>
									</label>
									<label className='block'>
										<span className='text-[11px] font-bold text-slate-700 dark:text-slate-200'>
											وزنه ({unitLabel(displayUnit)})
										</span>
										<input
											type='number'
											inputMode='decimal'
											step='1.25'
											value={bulkWeight}
											onFocus={(e) => e.currentTarget.select()}
											onChange={(e) => setBulkWeight(Number(e.target.value) || 0)}
											className='mt-1 w-full min-h-[40px] rounded-xl bg-white/90 dark:bg-slate-950/90 border border-slate-200/90 dark:border-white/10 px-3 text-sm font-mono-num font-bold tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none'
										/>
									</label>
									<button
										type='button'
										onClick={() => applyBulkSets(blk.uid)}
										className='min-h-[40px] rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] font-extrabold text-xs whitespace-nowrap shadow-sm'>
										اعمال {formatNumber(bulkSets, profile.number_locale)}×{formatNumber(bulkReps, profile.number_locale)}
									</button>
								</div>
							)}

							{/* Tabular Set Header */}
							<div className='grid grid-cols-[44px_minmax(48px,0.85fr)_minmax(62px,1.2fr)_minmax(52px,1fr)_48px_40px] gap-2 px-3.5 sm:px-5 py-2.5 bg-slate-100/75 dark:bg-white/[0.035] backdrop-blur-sm border-y border-slate-200/65 dark:border-white/[0.07] text-[11px] font-bold text-slate-500 dark:text-slate-400 text-center items-center'>
								<span>ست</span>
								<span>قبلی</span>
								<span>وزنه ({unitLabel(displayUnit)})</span>
								<span>تکرار</span>
								<span>RPE</span>
								<span>تأیید</span>
							</div>

							{/* Clean Tabular Set Rows */}
							<div className='divide-y divide-slate-200/55 dark:divide-white/[0.06]'>
								{blk.sets.map((st, sIdx) => {
									const isWarmup = st.setType === "warmup";
									const workingNumber = isWarmup ? 0 : ++runningWorkingIdx;
									const hasValidVals = st.weight !== null && st.reps !== null && st.reps > 0;
									const stE1RM =
										isWarmup || !hasValidVals ? 0 : calculateEpley1RM(convertToKg(st.weight!, displayUnit), st.reps!);
									const stBeatPr =
										st.status !== "incomplete" && !isWarmup && hasValidVals && pr ? stE1RM > pr.best_e1rm_kg : false;
									const weightStep = displayUnit === "kg" ? 2.5 : 5;
									const isCompleted = st.status === "completed";
									const isFailed = st.status === "failed";
									const isExpanded = expandedSetId === st.id;
									const prevSet = isWarmup ? undefined : prev?.workingSets[workingNumber - 1];
									const prevSetWeight = prevSet ? convertFromKg(prevSet.weight_kg, displayUnit) : null;
									const defaultRepsNum = parseInt(blk.targetReps, 10) || 10;

									return (
										<div
											key={st.id}
											className={`transition-colors ${
												isWarmup
													? "bg-amber-500/[0.07] dark:bg-amber-400/[0.05]"
													: isFailed
														? "bg-rose-500/[0.05]"
														: !isCompleted
															? "bg-slate-50/40 dark:bg-white/[0.01]"
															: "bg-transparent"
											}`}>
											<div className='grid grid-cols-[44px_minmax(48px,0.85fr)_minmax(62px,1.2fr)_minmax(52px,1fr)_48px_40px] gap-2 px-3.5 sm:px-5 py-3 items-center'>
												{/* Set Number + Expand Quick Tools */}
												<button
													type='button'
													onClick={() => setExpandedSetId(isExpanded ? null : st.id)}
													aria-label={isWarmup ? "ابزارهای ست گرم‌کردن" : `ابزارهای ست ${workingNumber}`}
													title='تنظیم سریع ±، نوع ست (اصلی / گرم‌کردن) یا حذف'
													className={`min-h-[42px] w-full rounded-xl flex items-center justify-center gap-0.5 text-xs font-mono-num font-black tabular-nums transition-colors ${
														isExpanded
															? "bg-slate-900 text-white dark:bg-white dark:text-slate-950 shadow-xs"
															: isWarmup
																? "bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/35"
																: stBeatPr
																	? "bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent)]/40"
																	: "bg-slate-100/85 dark:bg-white/[0.05] border border-slate-200/70 dark:border-white/[0.07] text-slate-700 dark:text-slate-200 hover:bg-slate-200/75 dark:hover:bg-white/[0.09]"
													}`}>
													<span className={isWarmup ? "text-[10px] font-sans font-extrabold" : ""}>
														{isWarmup ? "گرم" : formatNumber(workingNumber, profile.number_locale)}
													</span>
													<ChevronDown
														className={`w-3 h-3 opacity-60 transition-transform ${
															isExpanded ? "rotate-180" : ""
														}`}
													/>
												</button>

												{/* Previous Set Reference (1-tap apply & confirm) */}
												{isWarmup ? (
													<span className='text-center text-[10px] font-bold text-amber-600/80 dark:text-amber-300/80 select-none'>
														گرم‌کردن
													</span>
												) : prevSet && prevSetWeight !== null ? (
													<button
														type='button'
														onClick={() => {
															triggerHaptic("light", profile.haptic_enabled);
															updateSet(blk.uid, st.id, {
																weight: prevSetWeight,
																reps: prevSet.reps,
																rpe: prevSet.rpe ?? st.rpe,
																status: "completed",
															});
														}}
														title='اعمال مقدار جلسه قبل روی این ست'
														className='min-h-[42px] w-full rounded-xl px-1 text-[11px] font-mono-num font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/80 dark:hover:bg-white/[0.06] transition-colors flex items-center justify-center'>
														<span dir='ltr' className='tabular-nums truncate'>
															{formatNumber(prevSetWeight, profile.number_locale)}×
															{formatNumber(prevSet.reps, profile.number_locale)}
														</span>
													</button>
												) : (
													<span className='text-center text-xs text-slate-300 dark:text-slate-700 select-none'>
														—
													</span>
												)}

												{/* Weight Input */}
												<input
													type='number'
													inputMode='decimal'
													step='0.5'
													min={0}
													value={st.weight ?? ""}
													placeholder={prevSetWeight !== null ? String(prevSetWeight) : "وزنه"}
													onFocus={(e) => e.currentTarget.select()}
													onChange={(e) => {
														const raw = e.target.value;
														const nextWeight = raw === "" ? null : Math.max(0, Number(raw));
														const nextStatus: SetStatus =
															nextWeight !== null && (st.reps ?? 0) > 0
																? st.status === "failed"
																	? "failed"
																	: "completed"
																: "incomplete";
														updateSet(blk.uid, st.id, {
															weight: nextWeight,
															status: nextStatus,
														});
													}}
													aria-label={`وزنه ست ${sIdx + 1}`}
													className='w-full min-w-0 min-h-[42px] rounded-xl border border-slate-200/90 dark:border-white/[0.09] bg-white/85 dark:bg-[#0B0E14]/70 shadow-[inset_0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-[inset_0_1px_2px_rgba(0,0,0,0.35)] px-1.5 text-center text-sm sm:text-base font-mono-num font-black text-slate-900 dark:text-white placeholder:font-normal placeholder:text-xs placeholder:text-slate-400/70 focus:bg-white dark:focus:bg-[#0B0E14] focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/20 tabular-nums transition-all [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none'
												/>

												{/* Reps Input */}
												<input
													type='number'
													inputMode='numeric'
													min={0}
													value={st.reps ?? ""}
													placeholder={prevSet ? String(prevSet.reps) : String(defaultRepsNum)}
													onFocus={(e) => e.currentTarget.select()}
													onChange={(e) => {
														const raw = e.target.value;
														const nextReps = raw === "" ? null : Math.max(0, Number(raw));
														const nextStatus: SetStatus =
															st.weight !== null && (nextReps ?? 0) > 0
																? st.status === "failed"
																	? "failed"
																	: "completed"
																: "incomplete";
														updateSet(blk.uid, st.id, {
															reps: nextReps,
															status: nextStatus,
														});
													}}
													aria-label={`تکرار ست ${sIdx + 1}`}
													className='w-full min-w-0 min-h-[42px] rounded-xl border border-slate-200/90 dark:border-white/[0.09] bg-white/85 dark:bg-[#0B0E14]/70 shadow-[inset_0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-[inset_0_1px_2px_rgba(0,0,0,0.35)] px-1.5 text-center text-sm sm:text-base font-mono-num font-black text-slate-900 dark:text-white placeholder:font-normal placeholder:text-xs placeholder:text-slate-400/70 focus:bg-white dark:focus:bg-[#0B0E14] focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/20 tabular-nums transition-all [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none'
												/>

												{/* RPE Select */}
												<select
													aria-label={`RPE ست ${sIdx + 1}`}
													value={st.rpe}
													onChange={(e) =>
														updateSet(blk.uid, st.id, {
															rpe: Number(e.target.value),
														})
													}
													className='w-full min-h-[42px] appearance-none cursor-pointer rounded-xl border border-slate-200/90 dark:border-white/[0.09] bg-white/85 dark:bg-[#0B0E14]/70 shadow-[inset_0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-[inset_0_1px_2px_rgba(0,0,0,0.35)] px-1 text-center text-xs font-mono-num font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[var(--accent)] tabular-nums'>
													{[6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10].map((r) => (
														<option key={r} value={r}>
															{formatNumber(r, profile.number_locale)}
														</option>
													))}
												</select>

												{/* 1-Tap Confirm Toggle */}
												<button
													type='button'
													aria-label={`وضعیت ست ${sIdx + 1}`}
													title={
														isCompleted
															? "تأیید شده (برای لغو کلیک کنید)"
															: isFailed
																? "تا ناتوانی (برای تغییر کلیک کنید)"
																: "تأیید این ست"
													}
													onClick={() =>
														toggleSingleSetConfirm(blk, st, workingNumber, prevSetWeight, prevSet?.reps ?? null)
													}
													className={`min-h-[42px] w-10 rounded-xl flex items-center justify-center transition-all active:scale-95 ${
														isCompleted
															? "bg-[var(--accent)] text-[var(--accent-fg)] shadow-sm"
															: isFailed
																? "bg-rose-500/15 border border-rose-500/40 text-rose-600 dark:text-rose-400"
																: "border border-dashed border-slate-300 dark:border-white/15 bg-white/60 dark:bg-white/[0.02] text-slate-400 hover:border-[var(--accent)] hover:text-[var(--accent)]"
													}`}>
													{isFailed ? (
														<X className='w-4 h-4 stroke-[2.5]' />
													) : (
														<Check className='w-4 h-4 stroke-[2.5]' />
													)}
												</button>
											</div>

											{/* Expandable Set Quick-Adjust & Tools Strip */}
											{isExpanded && (
												<div className='px-3.5 sm:px-5 py-3 bg-slate-100/75 dark:bg-[#0A0D12]/80 backdrop-blur-md border-t border-slate-200/70 dark:border-white/[0.08] space-y-2.5'>
													<div className='grid grid-cols-2 gap-2.5'>
														<div className='grid grid-cols-[44px_1fr_44px] items-center rounded-xl bg-white/90 dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/[0.08] p-1 shadow-2xs'>
															<button
																type='button'
																aria-label='کاهش وزنه'
																onClick={() => {
																	const baseW = st.weight ?? prevSetWeight ?? 20;
																	const nextW = Math.max(0, Math.round((baseW - weightStep) * 10) / 10);
																	const nextR = st.reps ?? prevSet?.reps ?? defaultRepsNum;
																	triggerHaptic("light", profile.haptic_enabled);
																	updateSet(blk.uid, st.id, {
																		weight: nextW,
																		reps: nextR,
																		status: "completed",
																	});
																}}
																className='min-h-[36px] rounded-lg bg-slate-100/90 dark:bg-white/[0.07] text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-white/[0.12] flex items-center justify-center text-xs font-mono-num font-bold active:scale-95 transition-all'>
																−{formatNumber(weightStep, profile.number_locale)}
															</button>
															<div className='text-center px-1'>
																<div className='text-[10px] text-slate-400 leading-none'>
																	وزنه ({unitLabel(displayUnit)})
																</div>
																<div className='text-xs font-mono-num font-black text-slate-900 dark:text-white tabular-nums mt-1'>
																	{st.weight !== null
																		? formatNumber(st.weight, profile.number_locale)
																		: "—"}
																</div>
															</div>
															<button
																type='button'
																aria-label='افزایش وزنه'
																onClick={() => {
																	const baseW = st.weight ?? prevSetWeight ?? 20;
																	const nextW = Math.round((baseW + weightStep) * 10) / 10;
																	const nextR = st.reps ?? prevSet?.reps ?? defaultRepsNum;
																	triggerHaptic("light", profile.haptic_enabled);
																	updateSet(blk.uid, st.id, {
																		weight: nextW,
																		reps: nextR,
																		status: "completed",
																	});
																}}
																className='min-h-[36px] rounded-lg bg-slate-100/90 dark:bg-white/[0.07] text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-white/[0.12] flex items-center justify-center text-xs font-mono-num font-bold active:scale-95 transition-all'>
																+{formatNumber(weightStep, profile.number_locale)}
															</button>
														</div>

														<div className='grid grid-cols-[40px_1fr_40px] items-center rounded-xl bg-white/90 dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/[0.08] p-1 shadow-2xs'>
															<button
																type='button'
																aria-label='کاهش تکرار'
																onClick={() => {
																	const baseR = st.reps ?? prevSet?.reps ?? defaultRepsNum;
																	const nextR = Math.max(1, baseR - 1);
																	const nextW = st.weight ?? prevSetWeight;
																	triggerHaptic("light", profile.haptic_enabled);
																	updateSet(blk.uid, st.id, {
																		reps: nextR,
																		weight: nextW,
																		status: nextW !== null ? "completed" : "incomplete",
																	});
																}}
																className='min-h-[36px] rounded-lg bg-slate-100/90 dark:bg-white/[0.07] text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-white/[0.12] flex items-center justify-center active:scale-95 transition-all'>
																<Minus className='w-3.5 h-3.5' />
															</button>
															<div className='text-center px-1'>
																<div className='text-[10px] text-slate-400 leading-none'>تکرار</div>
																<div className='text-xs font-mono-num font-black text-slate-900 dark:text-white tabular-nums mt-1'>
																	{st.reps !== null
																		? formatNumber(st.reps, profile.number_locale)
																		: "—"}
																</div>
															</div>
															<button
																type='button'
																aria-label='افزایش تکرار'
																onClick={() => {
																	const baseR = st.reps ?? prevSet?.reps ?? defaultRepsNum;
																	const nextR = baseR + 1;
																	const nextW = st.weight ?? prevSetWeight;
																	triggerHaptic("light", profile.haptic_enabled);
																	updateSet(blk.uid, st.id, {
																		reps: nextR,
																		weight: nextW,
																		status: nextW !== null ? "completed" : "incomplete",
																	});
																}}
																className='min-h-[36px] rounded-lg bg-slate-100/90 dark:bg-white/[0.07] text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-white/[0.12] flex items-center justify-center active:scale-95 transition-all'>
																<Plus className='w-3.5 h-3.5' />
															</button>
														</div>
													</div>

													<div className='flex flex-wrap items-center justify-between gap-2'>
														<div className='flex items-center p-0.5 rounded-xl bg-white/90 dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/[0.08]'>
															{(
																[
																	{ value: "normal", label: "ست اصلی" },
																	{ value: "warmup", label: "گرم‌کردن" },
																] as const
															).map((t) => (
																<button
																	key={t.value}
																	type='button'
																	onClick={() => updateSet(blk.uid, st.id, { setType: t.value })}
																	className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-bold transition-colors whitespace-nowrap ${
																		st.setType === t.value
																			? t.value === "warmup"
																				? "bg-amber-500/20 text-amber-700 dark:text-amber-300"
																				: "bg-slate-900 text-white dark:bg-white dark:text-slate-950"
																			: "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
																	}`}>
																	{t.label}
																</button>
															))}
														</div>

														<div className='flex items-center p-0.5 rounded-xl bg-white/90 dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/[0.08]'>
															{(
																[
																	{ value: "completed", label: "تأیید" },
																	{ value: "incomplete", label: "نادیده" },
																	{ value: "failed", label: "ناتوانی" },
																] as const
															).map((opt) => (
																<button
																	key={opt.value}
																	type='button'
																	onClick={() => {
																		if (
																			opt.value !== "incomplete" &&
																			(st.weight === null || !st.reps)
																		) {
																			updateSet(blk.uid, st.id, {
																				weight: st.weight ?? prevSetWeight ?? 20,
																				reps: st.reps ?? prevSet?.reps ?? defaultRepsNum,
																				status: opt.value,
																			});
																		} else {
																			updateSet(blk.uid, st.id, { status: opt.value });
																		}
																	}}
																	className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-bold transition-colors whitespace-nowrap ${
																		st.status === opt.value
																			? opt.value === "failed"
																				? "bg-rose-500/15 text-rose-600 dark:text-rose-400"
																				: "bg-[var(--accent)] text-[var(--accent-fg)]"
																			: "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
																	}`}>
																	{opt.label}
																</button>
															))}
														</div>

														<div className='flex items-center gap-1.5 mr-auto'>
															{sIdx < blk.sets.length - 1 && st.weight !== null && st.reps !== null && (
																<button
																	type='button'
																	onClick={() => copySetToFollowing(blk.uid, sIdx)}
																	className='min-h-[34px] px-2.5 rounded-xl border border-slate-200/80 dark:border-white/[0.09] bg-white/90 dark:bg-white/[0.05] text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:border-[var(--accent)] flex items-center gap-1 whitespace-nowrap'>
																	<Copy className='w-3 h-3 text-[var(--accent)]' />
																	<span>کپی به بعدی‌ها</span>
																</button>
															)}

															<button
																type='button'
																aria-label='حذف ست'
																onClick={() => {
																	removeSetFromBlock(blk.uid, st.id);
																	setExpandedSetId(null);
																}}
																className='min-h-[34px] px-2.5 rounded-xl border border-rose-200/80 dark:border-rose-500/25 bg-white/90 dark:bg-rose-500/[0.06] text-[11px] font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-500/15 flex items-center gap-1 whitespace-nowrap'>
																<Trash2 className='w-3.5 h-3.5' />
																<span>حذف ست</span>
															</button>
														</div>
													</div>
												</div>
											)}
										</div>
									);
								})}
							</div>

							{/* Footer stats & Add Set */}
							<div className='mt-auto px-4 sm:px-5 py-3.5 bg-slate-50/75 dark:bg-white/[0.025] backdrop-blur-sm border-t border-slate-200/65 dark:border-white/[0.07] flex flex-wrap items-center justify-between gap-2.5 text-xs'>
								<div className='flex flex-wrap items-center gap-2'>
									<button
										type='button'
										onClick={() => addSetToBlock(blk.uid)}
										className='min-h-[38px] px-3 rounded-xl border border-dashed border-slate-300/90 dark:border-white/[0.14] bg-white/80 dark:bg-white/[0.04] font-bold text-slate-800 dark:text-slate-100 hover:border-[var(--accent)] hover:bg-white dark:hover:bg-white/[0.08] transition-colors flex items-center gap-1'>
										<Plus className='w-3.5 h-3.5 text-[var(--accent)]' />
										<span>افزودن ست</span>
									</button>
									<button
										type='button'
										onClick={() => addWarmupSetToBlock(blk.uid)}
										className='min-h-[38px] px-3 rounded-xl border border-amber-500/35 bg-amber-500/10 font-bold text-amber-700 dark:text-amber-300 hover:bg-amber-500/15 transition-colors flex items-center gap-1'>
										<Flame className='w-3.5 h-3.5' />
										<span>+ ست گرم‌کردن</span>
									</button>
								</div>

								<div className='flex items-center gap-2.5 text-slate-500 dark:text-slate-400 tabular-nums'>
									<span>
										حجم:{" "}
										<strong className='font-mono-num text-slate-900 dark:text-white'>
											{formatNumber(blockVolume, profile.number_locale)} {unitLabel(displayUnit)}
										</strong>
									</span>
									<span aria-hidden='true'>·</span>
									<span>
										1RM:{" "}
										<strong className='font-mono-num text-[var(--accent)]'>
											{formatNumber(convertFromKg(bestDraftE1RM, displayUnit), profile.number_locale)}{" "}
											{unitLabel(displayUnit)}
										</strong>
									</span>
								</div>
							</div>
						</motion.section>
					);
				})}
			</div>

			{/* Add Exercise + Save Session CTA */}
			<div className='flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2'>
				<button
					type='button'
					onClick={() => {
						setPickerMode("add");
						setExMuscleFilter("همه");
						setShowAddEx(true);
					}}
					className='min-h-[48px] px-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131720] font-bold text-sm flex items-center justify-center gap-2 hover:border-[var(--accent)]'>
					<Plus className='w-4 h-4 text-[var(--accent)]' />
					<span>افزودن حرکت به تمرین امروز</span>
				</button>

				<button
					type='button'
					disabled={saving || blocks.length === 0 || totalConfirmedAny === 0}
					onClick={handleSaveSession}
					className='min-h-[52px] px-8 rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-black text-sm flex items-center justify-center gap-2 shadow-lg active:scale-[0.99] disabled:opacity-50 transition-all'>
					<Save className='w-5 h-5' />
					<span>
						{saving
							? "در حال ذخیره..."
							: totalConfirmedAny === 0
								? "وزنه‌ها را وارد کنید تا ذخیره شود"
								: `ذخیره تمرین و ثبت در پیشرفت (${formatNumber(totalConfirmedWorkingSets, profile.number_locale)} ست اصلی${
										totalConfirmedWarmupSets > 0
											? ` · ${formatNumber(totalConfirmedWarmupSets, profile.number_locale)} گرم‌کردن`
											: ""
									} · ${formatNumber(totalDraftVolume, profile.number_locale)} ${unitLabel(displayUnit)})`}
					</span>
				</button>
			</div>

			{/* Sticky Bottom Save Bar when sets are ready */}
			{totalConfirmedAny > 0 && !savedSummary && (
				<div className='fixed bottom-16 lg:bottom-4 left-4 right-4 lg:right-72 z-40 pointer-events-none'>
					<div className='max-w-3xl mx-auto pointer-events-auto rounded-2xl border border-[var(--accent)]/40 bg-white/95 dark:bg-[#131720]/95 backdrop-blur-xl px-4 py-3 shadow-2xl flex items-center justify-between gap-3'>
						<div className='text-xs sm:text-sm min-w-0'>
							<div className='font-black text-slate-900 dark:text-white truncate'>
								{formatNumber(totalConfirmedWorkingSets, profile.number_locale)} ست اصلی آماده ذخیره در تاریخچه و پیشرفت
							</div>
							<div className='text-[11px] text-slate-500 dark:text-slate-400'>
								حجم کل: {formatNumber(totalDraftVolume, profile.number_locale)} {unitLabel(displayUnit)}
							</div>
						</div>
						<button
							type='button'
							disabled={saving}
							onClick={handleSaveSession}
							className='min-h-[42px] px-4 sm:px-6 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] font-black text-xs sm:text-sm flex items-center gap-1.5 shrink-0 shadow-md active:scale-95 transition-transform'>
							<Save className='w-4 h-4' />
							<span>{saving ? "در حال ثبت..." : "ذخیره نهایی"}</span>
						</button>
					</div>
				</div>
			)}

			{/* Add / Swap Exercise Picker Modal */}
			{showAddEx && (
				<div
					className='fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4'
					onClick={() => setShowAddEx(false)}>
					<div
						onClick={(e) => e.stopPropagation()}
						className='w-full max-w-lg rounded-3xl bg-white dark:bg-[#131720] border border-slate-200 dark:border-slate-800 p-5 shadow-2xl space-y-3'>
						<div className='flex items-center justify-between'>
							<h3 className='text-base font-black'>{pickerMode === "add" ? "انتخاب حرکت" : "تعویض سریع حرکت"}</h3>
							<button
								type='button'
								aria-label='بستن'
								onClick={() => setShowAddEx(false)}
								className='min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl'>
								<X className='w-5 h-5' />
							</button>
						</div>

						<div className='relative'>
							<Search className='w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400' />
							<input
								type='text'
								value={exQuery}
								onChange={(e) => setExQuery(e.target.value)}
								placeholder='جستجو نام فارسی، انگلیسی یا وسیله...'
								className='w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 pr-9 pl-3 text-sm'
							/>
						</div>

						{/* Muscle group filter chips */}
						<div className='flex items-center gap-1.5 overflow-x-auto pb-1'>
							{MUSCLE_FILTERS.map((m) => (
								<button
									key={m}
									type='button'
									onClick={() => setExMuscleFilter(m)}
									className={`min-h-[32px] px-3 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors ${
										exMuscleFilter === m
											? "bg-[var(--accent)] text-[var(--accent-fg)]"
											: "bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300"
									}`}>
									{m}
								</button>
							))}
						</div>

						<div className='max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800'>
							{filteredAddExercises.length === 0 ? (
								<div className='py-8 text-center text-xs text-slate-400'>حرکتی با این فیلتر پیدا نشد.</div>
							) : (
								filteredAddExercises.map((ex) => (
									<button
										key={ex.id}
										type='button'
										onClick={() => {
											const prevEx = getPreviousSetsForExercise(ex.id);
											const initialCount = Math.max(3, prevEx?.workingSets.length || 3);
											const initialSets: DraftSet[] = Array.from({ length: initialCount }).map((_, idx) => ({
												id: `s-${Date.now()}-${idx}`,
												weight: null,
												reps: null,
												rpe: 8,
												status: "incomplete",
												setType: "normal",
												notes: "",
											}));

											if (pickerMode === "add") {
												setBlocks((prev) => [
													...prev,
													{
														uid: `extra-${ex.id}-${Date.now()}`,
														exercise: ex,
														targetSets: initialCount,
														targetReps: "8-12",
														restSec: ex.default_rest_sec || 90,
														sets: initialSets,
													},
												]);
											} else {
												const swapUid = pickerMode.swapUid;
												setBlocks((prev) =>
													prev.map((blk) =>
														blk.uid !== swapUid
															? blk
															: {
																	...blk,
																	exercise: ex,
																	restSec: ex.default_rest_sec || blk.restSec,
																	programNote: "",
																	sets: initialSets,
																},
													),
												);
												showToast(`حرکت به «${ex.name_fa}» تغییر یافت.`, "success");
											}
											setShowAddEx(false);
											setExQuery("");
										}}
										className='w-full py-3 px-2 text-right flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/70 rounded-xl'>
										<div>
											<div className='text-sm font-bold'>{ex.name_fa}</div>
											<div className='text-xs text-slate-500'>
												{ex.name_en} · {ex.primary_muscle} · {ex.equipment}
											</div>
										</div>
										{pickerMode === "add" ? (
											<Plus className='w-4 h-4 text-[var(--accent)] shrink-0' />
										) : (
											<ArrowLeftRight className='w-4 h-4 text-[var(--accent)] shrink-0' />
										)}
									</button>
								))
							)}
						</div>
					</div>
				</div>
			)}

			{/* Post-Workout Summary Modal */}
			{savedSummary && (
				<div
					className='fixed inset-0 z-[70] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4'
					onClick={() => setSavedSummary(null)}>
					<div
						onClick={(e) => e.stopPropagation()}
						className='w-full max-w-lg rounded-3xl bg-white dark:bg-[#131720] border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto'>
						<div className='flex items-start justify-between gap-3'>
							<div>
								<div className='text-xs font-bold text-[var(--accent)]'>تمرین در تاریخچه و صفحه پیشرفت ذخیره شد</div>
								<h3 className='text-xl font-black text-slate-900 dark:text-white mt-0.5'>{savedSummary.dayName}</h3>
								<p className='text-xs text-slate-500 dark:text-slate-400 mt-0.5'>
									{formatDate(savedSummary.sessionDate, profile.calendar_type, profile.number_locale, "long")}
								</p>
							</div>
							<button
								type='button'
								aria-label='بستن'
								onClick={() => setSavedSummary(null)}
								className='min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800'>
								<X className='w-5 h-5' />
							</button>
						</div>

						<div className='grid grid-cols-3 gap-2.5'>
							<div className='p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/70 text-center'>
								<div className='text-[11px] text-slate-500'>ست اصلی</div>
								<div className='text-lg font-black font-mono-num mt-0.5'>
									{formatNumber(savedSummary.totalWorkingSets, profile.number_locale)}
								</div>
							</div>
							<div className='p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/70 text-center'>
								<div className='text-[11px] text-slate-500'>حجم کل</div>
								<div className='text-lg font-black font-mono-num mt-0.5'>
									{formatNumber(savedSummary.totalVolume, profile.number_locale)}{" "}
									<span className='text-xs'>{unitLabel(savedSummary.unit)}</span>
								</div>
							</div>
							<div className='p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/70 text-center'>
								<div className='text-[11px] text-slate-500'>پیشرفت / PR</div>
								<div className='text-lg font-black font-mono-num text-[var(--accent)] mt-0.5'>
									{formatNumber(savedSummary.improvedCount + savedSummary.prCount, profile.number_locale)}
								</div>
							</div>
						</div>

						{savedSummary.exercises.length > 0 && (
							<div className='space-y-2'>
								<div className='text-xs font-extrabold text-slate-700 dark:text-slate-300'>
									روی هر حرکت کلیک کنید تا نمودار پیشرفتش را ببینید:
								</div>
								<div className='space-y-1.5 max-h-56 overflow-y-auto'>
									{savedSummary.exercises.map((ex) => (
										<button
											key={ex.exerciseId}
											type='button'
											onClick={() => {
												setSavedSummary(null);
												if (onInspectExercise) {
													onInspectExercise(ex.exerciseId);
												} else {
													onNavigate?.("progress");
												}
											}}
											className='w-full text-right p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 hover:border-[var(--accent)] flex items-center justify-between gap-2 text-xs transition-colors'>
											<div className='min-w-0'>
												<div className='font-bold text-slate-900 dark:text-white truncate'>{ex.nameFa}</div>
												<div className='text-[11px] font-mono-num text-slate-500 mt-0.5' dir='ltr'>
													{formatNumber(ex.bestWeight, profile.number_locale)} {unitLabel(savedSummary.unit)} ×{" "}
													{formatNumber(ex.bestReps, profile.number_locale)}
												</div>
											</div>

											<span
												className={`px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0 ${
													ex.outcome === "pr"
														? "bg-[var(--accent-soft)] text-[var(--accent)]"
														: ex.outcome === "improved"
															? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
															: ex.outcome === "declined"
																? "bg-rose-500/15 text-rose-600 dark:text-rose-400"
																: ex.outcome === "plateau"
																	? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
																	: "bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
												}`}>
												{ex.outcome === "pr"
													? "🏆 PR جدید"
													: ex.outcome === "improved"
														? ex.deltaWeight > 0
															? `+${formatNumber(ex.deltaWeight, profile.number_locale)} ${unitLabel(savedSummary.unit)} ↑`
															: "پیشرفت ↑"
														: ex.outcome === "declined"
															? "افت ↓"
															: ex.outcome === "plateau"
																? "ثابت —"
																: "ثبت اول"}
											</span>
										</button>
									))}
								</div>
							</div>
						)}

						<div className='flex flex-col sm:flex-row gap-2.5 pt-1'>
							{(onInspectExercise || onNavigate) && (
								<button
									type='button'
									onClick={() => {
										const targetExId = savedSummary.primaryExerciseId;
										setSavedSummary(null);
										if (targetExId && onInspectExercise) {
											onInspectExercise(targetExId);
										} else {
											onNavigate?.("progress");
										}
									}}
									className='flex-1 min-h-[46px] rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-extrabold text-xs flex items-center justify-center gap-1.5'>
									<BarChart3 className='w-4 h-4' />
									<span>مشاهده در صفحه پیشرفت</span>
								</button>
							)}
							<button
								type='button'
								onClick={() => setSavedSummary(null)}
								className='min-h-[46px] px-5 rounded-2xl border border-slate-200 dark:border-slate-700 font-bold text-xs'>
								بستن
							</button>
						</div>
					</div>
				</div>
			)}

			{/* Day-Scoped Apple Notes Modal */}
			<AppleNotesModal
				key={`${selectedDay?.id ?? "freestyle"}-${notesModalState.mode}`}
				isOpen={notesModalState.open}
				onClose={() => setNotesModalState((prev) => ({ ...prev, open: false }))}
				day={selectedDay}
				initialMode={notesModalState.mode}
				defaultDateISO={sessionDate}
				data={data}
				onRefreshData={onRefreshData}
				onApplyToWorkout={handleApplyParsedNote}
				onSavedToHistory={(firstExId) => {
					if (firstExId && onInspectExercise) {
						onInspectExercise(firstExId);
					} else {
						onNavigate?.("progress");
					}
				}}
			/>
		</div>
	);
}
