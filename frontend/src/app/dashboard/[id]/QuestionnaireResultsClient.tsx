"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { GoogleLogin } from "@react-oauth/google";
import { useParams } from "next/navigation";
import { ApiError } from "@/lib/api";
import {
    questionnaireApi,
    type QuestionnaireResponse,
} from "@/lib/questionnaire-api";
import {
    responseApi,
    type StatisticsResponse,
} from "@/lib/response-api";
import { useAuth } from "../../providers";

function percentage(value: number, total: number) {
    return total === 0 ? 0 : Math.round((value / total) * 100);
}

export default function QuestionnaireResultsPage() {
    const { id } = useParams<{ id: string }>();
    const { idToken, setIdToken } = useAuth();
    const [questionnaire, setQuestionnaire] =
        useState<QuestionnaireResponse | null>(null);
    const [statistics, setStatistics] = useState<StatisticsResponse | null>(null);
    const [loadedRequest, setLoadedRequest] = useState<string | null>(null);
    const [error, setError] = useState("");
    const requestKey = idToken ? `${id}:${idToken}` : "";
    const loading = Boolean(idToken) && loadedRequest !== requestKey;

    useEffect(() => {
        if (!idToken) {
            return;
        }

        let active = true;
        const key = `${id}:${idToken}`;

        Promise.all([
            questionnaireApi.get({ idToken }, id),
            responseApi.statistics({ idToken }, id),
        ])
            .then(([loadedQuestionnaire, loadedStatistics]) => {
                if (active) {
                    setQuestionnaire(loadedQuestionnaire);
                    setStatistics(loadedStatistics);
                    setError("");
                    setLoadedRequest(key);
                }
            })
            .catch((requestError) => {
                if (active) {
                    setError(
                        requestError instanceof ApiError
                            ? requestError.message
                            : "Questionnaire results could not be loaded.",
                    );
                    setLoadedRequest(key);
                }
            });

        return () => {
            active = false;
        };
    }, [id, idToken]);

    const statisticsByQuestion = useMemo(
        () =>
            new Map(
                (statistics?.questions ?? []).map((item) => [
                    item.questionId,
                    item,
                ]),
            ),
        [statistics],
    );

    async function copyPublicLink() {
        const url = `${window.location.origin}/q/${id}`;
        try {
            await navigator.clipboard.writeText(url);
        } catch {
            window.prompt("Copy this questionnaire link:", url);
        }
    }

    return (
        <main className="app-shell">
            <aside className="app-rail flex flex-col justify-between gap-10">
                <div className="relative z-10">
                    <p className="text-sm font-semibold tracking-[0.2em] uppercase text-sand">
                        {questionnaire?.status ?? "Results"}
                    </p>
                    <h1 className="mt-4 text-4xl leading-tight text-surface sm:text-5xl">
                        {questionnaire?.title ?? "Questionnaire results"}
                    </h1>
                    {questionnaire?.description && (
                        <p className="mt-5 max-w-md whitespace-pre-wrap text-sand/90">
                            {questionnaire.description}
                        </p>
                    )}
                </div>
                <div className="relative z-10 flex flex-col gap-3">
                    <Link className="btn btn-ghost w-full" href="/dashboard">
                        My questionnaires
                    </Link>
                    <Link className="btn btn-ghost w-full" href={`/dashboard/${id}/responses`}>
                        Individual responses
                    </Link>
                    <button
                        className="btn btn-surface w-full"
                        onClick={() => void copyPublicLink()}
                        type="button"
                    >
                        Copy public link
                    </button>
                </div>
            </aside>

            <section className="app-content">
                {!idToken && (
                    <section className="alert-warn mb-6">
                        <p className="mb-3 text-sm">
                            Sign in with Google to continue. Your page state is preserved.
                        </p>
                        <GoogleLogin
                            onError={() => setError("Google sign-in failed.")}
                            onSuccess={(result) => {
                                if (result.credential) {
                                    setIdToken(result.credential);
                                } else {
                                    setError("Google did not return an ID token.");
                                }
                            }}
                        />
                    </section>
                )}

                {error && (
                    <p className="alert-error mb-6" role="alert">
                        {error}
                    </p>
                )}

                {loading ? (
                    <p className="text-muted">Loading results...</p>
                ) : questionnaire && statistics ? (
                    <div className="stack">
                        <div className="card p-6 sm:p-7">
                            <p className="text-sm font-semibold tracking-wide text-teal uppercase">
                                Summary
                            </p>
                            <p className="mt-2 text-3xl text-ink">
                                {statistics.responseCount}{" "}
                                {statistics.responseCount === 1 ? "response" : "responses"}
                            </p>
                        </div>

                        {questionnaire.questions.map((question, index) => {
                            const result = statisticsByQuestion.get(question.id);
                            const peak = Math.max(
                                1,
                                ...Object.values(result?.optionCounts ?? {}),
                            );
                            return (
                                <section className="card p-6 sm:p-7" key={question.id}>
                                    <p className="text-xs font-semibold tracking-wide text-muted uppercase">
                                        Question {index + 1} · {question.type}
                                    </p>
                                    <h2 className="mt-1 text-xl text-ink">
                                        {question.text}
                                    </h2>

                                    {question.type === "TEXT" ? (
                                        <p className="mt-4 text-muted">
                                            {result?.textCount ?? 0} text answers
                                        </p>
                                    ) : question.type === "RATING" ? (
                                        <div className="mt-4">
                                            <p className="mb-3 text-ink">
                                                Average:{" "}
                                                {result?.ratingAverage == null
                                                    ? "No ratings"
                                                    : result.ratingAverage.toFixed(2)}
                                            </p>
                                            <div className="flex flex-wrap gap-3">
                                                {Object.entries(
                                                    result?.ratingDistribution ?? {},
                                                )
                                                    .sort(
                                                        ([left], [right]) =>
                                                            Number(left) - Number(right),
                                                    )
                                                    .map(([rating, count]) => (
                                                        <span
                                                            className="rounded-xl bg-teal-soft px-3 py-2 text-sm text-teal-dark"
                                                            key={rating}
                                                        >
                                                            {rating}: {count}
                                                        </span>
                                                    ))}
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="mt-4 space-y-3">
                                            {question.options.map((option) => {
                                                const count =
                                                    result?.optionCounts[option.id] ?? 0;
                                                return (
                                                    <div key={option.id}>
                                                        <div className="mb-1 flex justify-between gap-3 text-sm">
                                                            <span>{option.label}</span>
                                                            <span className="text-muted">
                                                                {count} ({percentage(
                                                                    count,
                                                                    statistics.responseCount,
                                                                )}%)
                                                            </span>
                                                        </div>
                                                        <div className="h-2.5 overflow-hidden rounded-full bg-surface-muted">
                                                            <div
                                                                className="h-full rounded-full bg-teal"
                                                                style={{
                                                                    width: `${percentage(
                                                                        count,
                                                                        peak,
                                                                    )}%`,
                                                                }}
                                                            />
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </section>
                            );
                        })}
                    </div>
                ) : !loading && !error ? (
                    <p className="text-muted">
                        Sign in to view this questionnaire&apos;s results.
                    </p>
                ) : null}
            </section>
        </main>
    );
}
