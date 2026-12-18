/** @format */

"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { BootstrapPayload, TrainingDay } from "@/types/ironlog";
import { AppShell, type AppTab } from "@/components/shared/AppShell";
import { ToastProvider, useToast } from "@/components/shared/ToastProvider";
import { playTimerChime, triggerHaptic } from "@/components/shared/HapticFeedback";
import { OnboardingModal } from "@/features/onboarding/OnboardingModal";
import { DashboardView } from "@/features/dashboard/DashboardView";
import { ProgramsView } from "@/features/programs/ProgramsView";
import { WorkoutView } from "@/features/workout/WorkoutView";
import { ExercisesView } from "@/features/exercises/ExercisesView";
import { HistoryView } from "@/features/history/HistoryView";
import { ProgressView } from "@/features/progress/ProgressView";
import { SettingsView } from "@/features/settings/SettingsView";
import { GymToolsModal } from "@/features/workout/GymToolsModal";
import { AiCoachView } from "@/features/ai-coach/AiCoachView";
import { AppleNotesModal } from "@/features/notes/AppleNotesModal";
import { getTodayISO } from "@/lib/jalali";

function IronLogInner({ initialData }: { initialData: BootstrapPayload }) {
	const { showToast } = useToast();
	const [data, setData] = useState<BootstrapPayload>(initialData);
	const [activeTab, setActiveTab] = useState<AppTab>("dashboard");
	const [selectedWorkoutDay, setSelectedWorkoutDay] = useState<TrainingDay | null>(null);
	const [focusedProgressExerciseId, setFocusedProgressExerciseId] = useState<number | null>(null);
	const [globalNotesModal, setGlobalNotesModal] = useState<{
		day: TrainingDay | null;
		mode: "generate" | "parse";
	} | null>(null);
	const [aiCoachPreviewActive, setAiCoachPreviewActive] = useState(false);

	// Global Rest Timer & Tools Modal
	const [toolsOpen, setToolsOpen] = useState(false);
	const [timerDuration, setTimerDuration] = useState<number>(initialData.profile.default_rest_sec || 90);
	const [timerRemaining, setTimerRemaining] = useState<number | null>(null);
	const [timerRunning, setTimerRunning] = useState(false);

	// Sync theme & accent attributes on <html>
	useEffect(() => {
		const root = document.documentElement;
		if (data.profile.theme === "dark") {
			root.classList.add("dark");
		} else {
			root.classList.remove("dark");
		}
		root.setAttribute("data-accent", data.profile.accent || "lime");
	}, [data.profile.theme, data.profile.accent]);

	// Countdown tick
	useEffect(() => {
		if (!timerRunning || timerRemaining === null) return;

		const id = setTimeout(() => {
			if (timerRemaining <= 1) {
				setTimerRunning(false);
				setTimerRemaining(null);
				playTimerChime(data.profile.sound_enabled);
				triggerHaptic("success", data.profile.haptic_enabled);
				showToast("زمان استراحت تمام شد! آماده ست بعدی باشید.", "success");
			} else {
				setTimerRemaining((prev) => (prev !== null ? prev - 1 : null));
			}
		}, 1000);
		return () => clearTimeout(id);
	}, [timerRunning, timerRemaining, data.profile.sound_enabled, data.profile.haptic_enabled, showToast]);

	const startRestTimer = (sec: number) => {
		setTimerDuration(sec);
		setTimerRemaining(sec);
		setTimerRunning(true);
		triggerHaptic("light", data.profile.haptic_enabled);
		showToast(`تایمر استراحت روی ${sec} ثانیه تنظیم شد.`, "info");
	};

	const pauseRestTimer = () => {
		setTimerRunning(false);
	};

	const resetRestTimer = () => {
		setTimerRunning(false);
		setTimerRemaining(null);
	};

	const handleToggleTheme = async () => {
		const nextTheme = data.profile.theme === "dark" ? "light" : "dark";
		setData((prev) => ({
			...prev,
			profile: { ...prev.profile, theme: nextTheme },
		}));
		try {
			const res = await fetch("/api/profile", {
				method: "PUT",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ theme: nextTheme }),
			});
			if (res.ok) {
				const json = await res.json();
				setData(json);
			}
		} catch {
			// Keep local optimistic update
		}
	};

	const handleCompleteOnboarding = async (payload: Record<string, unknown>) => {
		try {
			const res = await fetch("/api/profile", {
				method: "PUT",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(payload),
			});
			const json = await res.json();
			if (!res.ok) throw new Error(json.error);
			setData(json);
			showToast("پروفایل شما ذخیره شد!", "success");
		} catch (err) {
			showToast(err instanceof Error ? err.message : "خطا در ذخیره پروفایل", "error");
		}
	};

	const handleSelectTab = (tab: AppTab) => {
		if (tab !== "workout") {
			setSelectedWorkoutDay(null);
		}
		setActiveTab(tab);
	};

	const handleStartDayWorkout = (day: TrainingDay) => {
		setSelectedWorkoutDay(day);
		setActiveTab("workout");
	};

	const handleDataUpdate = (nextData: BootstrapPayload) => {
		if (nextData.sessions.length > data.sessions.length && nextData.sessions[0]?.sets?.length > 0) {
			const firstWorking = nextData.sessions[0].sets.find((s) => s.set_type !== "warmup") ?? nextData.sessions[0].sets[0];
			if (firstWorking?.exercise_id) {
				setFocusedProgressExerciseId(firstWorking.exercise_id);
			}
		}
		setData(nextData);
	};

	return (
		<>
			{!data.profile.onboarded && <OnboardingModal profile={data.profile} onComplete={handleCompleteOnboarding} />}

			<AppShell
				activeTab={activeTab}
				onSelectTab={handleSelectTab}
				theme={data.profile.theme}
				accent={data.profile.accent}
				onToggleTheme={handleToggleTheme}
				restRemainingSec={timerRemaining}
				onOpenTools={() => setToolsOpen(true)}
				hideMobileBottomNav={activeTab === "ai-coach" && aiCoachPreviewActive}>
				<AnimatePresence mode='wait'>
					<motion.div
						key={activeTab}
						className='w-full'
						initial={{ opacity: 0, y: 8 }}
						animate={{ opacity: 1, y: 0 }}
						exit={{ opacity: 0, y: -6 }}
						transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}>
						{activeTab === "dashboard" && (
							<DashboardView
								data={data}
								onNavigate={handleSelectTab}
								onStartDayWorkout={handleStartDayWorkout}
								onOpenTools={() => setToolsOpen(true)}
								onOpenNotes={(day, mode = "generate") => setGlobalNotesModal({ day, mode })}
								onInspectExercise={(exId) => {
									setFocusedProgressExerciseId(exId);
									setActiveTab("progress");
								}}
							/>
						)}

						{activeTab === "ai-coach" && (
							<AiCoachView
								data={data}
								onRefreshData={handleDataUpdate}
								onNavigate={handleSelectTab}
								onStartDayWorkout={handleStartDayWorkout}
								onPreviewActiveChange={setAiCoachPreviewActive}
							/>
						)}

						{activeTab === "programs" && (
							<ProgramsView
								data={data}
								onRefreshData={handleDataUpdate}
								onStartDayWorkout={handleStartDayWorkout}
								onOpenAiCoach={() => handleSelectTab("ai-coach")}
								onOpenNotes={(day) => setGlobalNotesModal({ day, mode: "generate" })}
							/>
						)}

						{activeTab === "workout" && (
							<WorkoutView
								key={`workout-${selectedWorkoutDay?.id ?? "draft"}`}
								data={data}
								initialDay={selectedWorkoutDay}
								onRefreshData={handleDataUpdate}
								onNavigate={handleSelectTab}
								onInspectExercise={(exId) => {
									setFocusedProgressExerciseId(exId);
									setActiveTab("progress");
								}}
							/>
						)}

						{activeTab === "exercises" && <ExercisesView data={data} onRefreshData={handleDataUpdate} />}

						{activeTab === "history" && <HistoryView data={data} onRefreshData={handleDataUpdate} />}

						{activeTab === "progress" && (
							<ProgressView
								key={`progress-${focusedProgressExerciseId ?? "all"}`}
								data={data}
								onRefreshData={handleDataUpdate}
								initialExerciseId={focusedProgressExerciseId}
							/>
						)}

						{activeTab === "settings" && <SettingsView data={data} onRefreshData={handleDataUpdate} />}
					</motion.div>
				</AnimatePresence>
			</AppShell>

			<GymToolsModal
				isOpen={toolsOpen}
				onClose={() => setToolsOpen(false)}
				unit={data.profile.unit}
				locale={data.profile.number_locale}
				timerRemaining={timerRemaining}
				timerDuration={timerDuration}
				timerRunning={timerRunning}
				onStartTimer={startRestTimer}
				onPauseTimer={pauseRestTimer}
				onResetTimer={resetRestTimer}
			/>

			{globalNotesModal && (
				<AppleNotesModal
					key={`global-notes-${globalNotesModal.day?.id ?? "freestyle"}-${globalNotesModal.mode}`}
					isOpen={true}
					onClose={() => setGlobalNotesModal(null)}
					day={globalNotesModal.day}
					initialMode={globalNotesModal.mode}
					defaultDateISO={getTodayISO()}
					data={data}
					onRefreshData={handleDataUpdate}
					onSavedToHistory={(firstExId) => {
						if (firstExId) setFocusedProgressExerciseId(firstExId);
						setActiveTab("progress");
					}}
				/>
			)}
		</>
	);
}

export function IronLogApp({ initialData }: { initialData: BootstrapPayload }) {
	return (
		<ToastProvider>
			<IronLogInner initialData={initialData} />
		</ToastProvider>
	);
}
