"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError } from "@/lib/api";
import {
    questionnaireApi,
    type QuestionnaireResponse,
    type QuestionnaireSummaryResponse,
} from "@/lib/questionnaire-api";
import { QuestionnaireEditor } from "@/components/QuestionnaireEditor";
import { useAuth } from "../providers";

function formatDate(value: string | null) {
    if (!value) {
        return "Not published";
    }

    return new Intl.DateTimeFormat(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
    }).format(new Date(value));
}

function statusStyle(status: QuestionnaireSummaryResponse["status"]) {
    if (status === "OPEN") {
        return "bg-green-100 text-green-700";
    }

    if (status === "CLOSED") {
        return "bg-slate-200 text-slate-700";
    }

    return "bg-amber-100 text-amber-700";
}

export default function Dashboard() {
    const { idToken, signOut } = useAuth();
    const router = useRouter();
    const [questionnaires, setQuestionnaires] = useState<
        QuestionnaireSummaryResponse[]
    >([]);
    const [selected, setSelected] =
        useState<QuestionnaireSummaryResponse | null>(null);
    const [expandedId, setExpandedId] = useState<string | null>(null);
    const [fullQuestionnaire, setFullQuestionnaire] =
        useState<QuestionnaireResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [busyId, setBusyId] = useState<string | null>(null);
    const [error, setError] = useState("");

    const loadQuestionnaires = useCallback(async () => {
        if (!idToken) {
            return;
        }

        setError("");

        try {
            setQuestionnaires(
                await questionnaireApi.list({ idToken }),
            );
        } catch (requestError) {
            setError(
                requestError instanceof ApiError
                    ? requestError.message
                    : "Questionnaires could not be loaded.",
            );
        } finally {
            setLoading(false);
        }
    }, [idToken]);

    useEffect(() => {
        if (!idToken) {
            router.replace("/");
            return;
        }

        void Promise.resolve().then(loadQuestionnaires);
    }, [idToken, loadQuestionnaires, router]);

    async function createQuestionnaire() {
        if (!idToken) {
            return;
        }

        setBusyId("new");
        setError("");

        try {
            const created = await questionnaireApi.create(
                { idToken },
                {
                    title: "Untitled questionnaire",
                    description: "",
                    responseEditing: false,
                    questions: [],
                },
            );

            setQuestionnaires((current) => [
                {
                    id: created.id,
                    title: created.title,
                    status: created.status,
                    responseEditing: created.responseEditing,
                    createdAt: created.createdAt,
                    publishedAt: created.publishedAt,
                },
                ...current,
            ]);
            setFullQuestionnaire(created);
            setSelected({
                id: created.id,
                title: created.title,
                status: created.status,
                responseEditing: created.responseEditing,
                createdAt: created.createdAt,
                publishedAt: created.publishedAt,
            });
        } catch (requestError) {
            setError(
                requestError instanceof ApiError
                    ? requestError.message
                    : "The questionnaire could not be created.",
            );
        } finally {
            setBusyId(null);
        }
    }

    async function openQuestionnaire(
        questionnaire: QuestionnaireSummaryResponse,
    ) {
        if (!idToken) {
            return;
        }

        setBusyId(questionnaire.id);
        setError("");

        try {
            const full = await questionnaireApi.get(
                { idToken },
                questionnaire.id,
            );

            setSelected(questionnaire);
            setFullQuestionnaire(full);
        } catch (requestError) {
            setError(
                requestError instanceof ApiError
                    ? requestError.message
                    : "The questionnaire could not be loaded.",
            );
        } finally {
            setBusyId(null);
        }
    }

    async function changeStatus(
        questionnaire: QuestionnaireSummaryResponse,
        action: "publish" | "close",
    ) {
        if (!idToken) {
            return;
        }

        setBusyId(questionnaire.id);
        setError("");

        try {
            const updated =
                action === "publish"
                    ? await questionnaireApi.publish(
                          { idToken },
                          questionnaire.id,
                      )
                    : await questionnaireApi.close(
                          { idToken },
                          questionnaire.id,
                      );

            setQuestionnaires((current) =>
                current.map((item) =>
                    item.id === updated.id
                        ? {
                              id: updated.id,
                              title: updated.title,
                              status: updated.status,
                              responseEditing:
                                  updated.responseEditing,
                              createdAt: updated.createdAt,
                              publishedAt: updated.publishedAt,
                          }
                        : item,
                ),
            );
        } catch (requestError) {
            setError(
                requestError instanceof ApiError
                    ? requestError.message
                    : "The questionnaire status could not be changed.",
            );
        } finally {
            setBusyId(null);
        }
    }

    async function deleteQuestionnaire(
        questionnaire: QuestionnaireSummaryResponse,
    ) {
        if (
            !idToken ||
            !window.confirm(
                `Delete "${questionnaire.title}"? This cannot be undone.`,
            )
        ) {
            return;
        }

        setBusyId(questionnaire.id);
        setError("");

        try {
            await questionnaireApi.delete(
                { idToken },
                questionnaire.id,
            );
            setQuestionnaires((current) =>
                current.filter(
                    (item) => item.id !== questionnaire.id,
                ),
            );
        } catch (requestError) {
            setError(
                requestError instanceof ApiError
                    ? requestError.message
                    : "The questionnaire could not be deleted.",
            );
        } finally {
            setBusyId(null);
        }
    }

    async function copyPublicLink(
        questionnaire: QuestionnaireSummaryResponse,
    ) {
        const url = `${window.location.origin}/q/${questionnaire.id}`;

        try {
            await navigator.clipboard.writeText(url);
        } catch {
            window.prompt("Copy this questionnaire link:", url);
        }
    }

    function savedQuestionnaire(updated: QuestionnaireResponse) {
        setFullQuestionnaire(updated);
        setSelected({
            id: updated.id,
            title: updated.title,
            status: updated.status,
            responseEditing: updated.responseEditing,
            createdAt: updated.createdAt,
            publishedAt: updated.publishedAt,
        });
        setQuestionnaires((current) =>
            current.map((item) =>
                item.id === updated.id
                    ? {
                          id: updated.id,
                          title: updated.title,
                          status: updated.status,
                          responseEditing: updated.responseEditing,
                          createdAt: updated.createdAt,
                          publishedAt: updated.publishedAt,
                      }
                    : item,
            ),
        );
    }

    if (!idToken) {
        return null;
    }

    return (
        <main className="min-h-screen bg-slate-50 px-4 py-10 sm:px-6">
            <div className="mx-auto max-w-6xl">
                <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <p className="text-sm font-medium text-blue-600">
                            Questionnaire platform
                        </p>
                        <h1 className="text-3xl font-bold">
                            My questionnaires
                        </h1>
                    </div>

                    <div className="flex gap-3">
                        <button
                            className="rounded-lg bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                            disabled={busyId === "new"}
                            onClick={() => void createQuestionnaire()}
                            type="button"
                        >
                            New questionnaire
                        </button>
                        <button
                            className="rounded-lg border bg-white px-4 py-2 hover:bg-slate-100"
                            onClick={signOut}
                            type="button"
                        >
                            Sign out
                        </button>
                    </div>
                </div>

                {error && (
                    <p
                        className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-red-700"
                        role="alert"
                    >
                        {error}
                    </p>
                )}

                {loading ? (
                    <p className="text-slate-600">
                        Loading questionnaires...
                    </p>
                ) : questionnaires.length === 0 ? (
                    <div className="rounded-2xl border border-dashed bg-white p-10 text-center">
                        <h2 className="text-xl font-semibold">
                            No questionnaires yet
                        </h2>
                        <p className="mt-2 text-slate-600">
                            Create your first questionnaire to get started.
                        </p>
                    </div>
                ) : (
                    <div className="grid gap-5 md:grid-cols-2">
                        {questionnaires.map((questionnaire) => {
                            const expanded =
                                expandedId === questionnaire.id;

                            return (
                                <article
                                    className="rounded-2xl border bg-white shadow-sm"
                                    key={questionnaire.id}
                                >
                                    <div className="p-5">
                                        <div className="flex items-start justify-between gap-3">
                                            <div>
                                                <h2 className="text-lg font-semibold">
                                                    {questionnaire.title}
                                                </h2>
                                                <p className="mt-1 text-sm text-slate-500">
                                                    Created{" "}
                                                    {formatDate(
                                                        questionnaire.createdAt,
                                                    )}
                                                </p>
                                            </div>
                                            <span
                                                className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle(questionnaire.status)}`}
                                            >
                                                {questionnaire.status}
                                            </span>
                                        </div>

                                        <div className="mt-5 flex flex-wrap gap-2">
                                            <button
                                                className="rounded-lg bg-slate-900 px-3 py-2 text-sm text-white hover:bg-slate-700 disabled:opacity-50"
                                                disabled={
                                                    busyId ===
                                                    questionnaire.id
                                                }
                                                onClick={() =>
                                                    void openQuestionnaire(
                                                        questionnaire,
                                                    )
                                                }
                                                type="button"
                                            >
                                                {questionnaire.status ===
                                                "DRAFT"
                                                    ? "Edit"
                                                    : "View"}
                                            </button>
                                            <button
                                                className="rounded-lg border px-3 py-2 text-sm hover:bg-slate-50"
                                                onClick={() =>
                                                    setExpandedId(
                                                        expanded
                                                            ? null
                                                            : questionnaire.id,
                                                    )
                                                }
                                                type="button"
                                            >
                                                {expanded
                                                    ? "Hide details"
                                                    : "Details"}
                                            </button>
                                            {questionnaire.status ===
                                                "OPEN" && (
                                                <button
                                                    className="rounded-lg border px-3 py-2 text-sm hover:bg-slate-50"
                                                    onClick={() =>
                                                        void copyPublicLink(
                                                            questionnaire,
                                                        )
                                                    }
                                                    type="button"
                                                >
                                                    Copy link
                                                </button>
                                            )}
                                        </div>
                                    </div>

                                    {expanded && (
                                        <div className="border-t px-5 py-4 text-sm">
                                            <dl className="grid gap-3 sm:grid-cols-2">
                                                <div>
                                                    <dt className="text-slate-500">
                                                        Published
                                                    </dt>
                                                    <dd>
                                                        {formatDate(
                                                            questionnaire.publishedAt,
                                                        )}
                                                    </dd>
                                                </div>
                                                <div>
                                                    <dt className="text-slate-500">
                                                        Response editing
                                                    </dt>
                                                    <dd>
                                                        {questionnaire.responseEditing
                                                            ? "Allowed"
                                                            : "Not allowed"}
                                                    </dd>
                                                </div>
                                            </dl>

                                            <div className="mt-4 flex flex-wrap gap-2">
                                                {questionnaire.status ===
                                                    "DRAFT" && (
                                                    <button
                                                        className="rounded-lg bg-blue-600 px-3 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
                                                        disabled={
                                                            busyId ===
                                                            questionnaire.id
                                                        }
                                                        onClick={() =>
                                                            void changeStatus(
                                                                questionnaire,
                                                                "publish",
                                                            )
                                                        }
                                                        type="button"
                                                    >
                                                        Publish
                                                    </button>
                                                )}
                                                {questionnaire.status ===
                                                    "OPEN" && (
                                                    <button
                                                        className="rounded-lg border px-3 py-2 hover:bg-slate-50 disabled:opacity-50"
                                                        disabled={
                                                            busyId ===
                                                            questionnaire.id
                                                        }
                                                        onClick={() =>
                                                            void changeStatus(
                                                                questionnaire,
                                                                "close",
                                                            )
                                                        }
                                                        type="button"
                                                    >
                                                        Close
                                                    </button>
                                                )}
                                                <button
                                                    className="rounded-lg border border-red-200 px-3 py-2 text-red-600 hover:bg-red-50 disabled:opacity-50"
                                                    disabled={
                                                        busyId ===
                                                        questionnaire.id
                                                    }
                                                    onClick={() =>
                                                        void deleteQuestionnaire(
                                                            questionnaire,
                                                        )
                                                    }
                                                    type="button"
                                                >
                                                    Delete
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </article>
                            );
                        })}
                    </div>
                )}
            </div>

            {fullQuestionnaire && selected && (
                <QuestionnaireEditor
                    idToken={idToken}
                    questionnaire={fullQuestionnaire}
                    onClose={() => {
                        setFullQuestionnaire(null);
                        setSelected(null);
                    }}
                    onSaved={(updated) => {
                        savedQuestionnaire(updated);
                        if (updated.status !== "DRAFT") {
                            setFullQuestionnaire(null);
                            setSelected(null);
                        }
                    }}
                />
            )}
        </main>
    );
}