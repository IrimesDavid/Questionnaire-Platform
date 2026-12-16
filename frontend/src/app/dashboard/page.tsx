"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { GoogleLogin } from "@react-oauth/google";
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
        return "bg-teal-soft text-teal-dark";
    }

    if (status === "CLOSED") {
        return "bg-surface-muted text-muted";
    }

    return "bg-sand text-warn";
}

export default function Dashboard() {
    const { idToken, setIdToken, signOut } = useAuth();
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
            setQuestionnaires(await questionnaireApi.list({ idToken }));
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
            setLoading(false);
            return;
        }

        setLoading(true);
        void Promise.resolve().then(loadQuestionnaires);
    }, [idToken, loadQuestionnaires]);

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

        if (questionnaire.status !== "DRAFT") {
            router.push(`/dashboard/${questionnaire.id}`);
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
                              responseEditing: updated.responseEditing,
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
            await questionnaireApi.delete({ idToken }, questionnaire.id);
            setQuestionnaires((current) =>
                current.filter((item) => item.id !== questionnaire.id),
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

    async function wipeDashboard() {
        if (
            !idToken ||
            !window.confirm(
                "Wipe Dashboard will permanently delete all of your questionnaires. They will be lost forever, and you will be signed out.",
            )
        ) {
            return;
        }

        setBusyId("account");
        setError("");
        try {
            await questionnaireApi.deleteMyCreatorData({ idToken });
            setQuestionnaires([]);
            setFullQuestionnaire(null);
            setSelected(null);
            signOut();
            router.replace("/");
        } catch (requestError) {
            setError(
                requestError instanceof ApiError
                    ? requestError.message
                    : "Your account data could not be deleted.",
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

    const actions = idToken ? (
        <>
            <button
                className="btn btn-surface w-full"
                disabled={busyId === "new"}
                onClick={() => void createQuestionnaire()}
                type="button"
            >
                New questionnaire
            </button>
            <button
                className="btn btn-ghost w-full"
                onClick={signOut}
                type="button"
            >
                Sign out
            </button>
            <button
                className="btn btn-danger w-full"
                disabled={busyId === "account"}
                onClick={() => void wipeDashboard()}
                type="button"
            >
                Wipe Dashboard
            </button>
        </>
    ) : (
        <GoogleLogin
            onError={() => setError("Google sign-in failed.")}
            onSuccess={(result) => {
                if (result.credential) {
                    setIdToken(result.credential);
                    setError("");
                } else {
                    setError("Google did not return an ID token.");
                }
            }}
        />
    );

    return (
        <main className="app-shell">
            <aside className="app-rail">
                <div className="app-rail-inner flex flex-col justify-between gap-10">
                    <div className="relative z-10">
                        <p className="text-sm font-semibold tracking-[0.2em] uppercase text-sand">
                            Questionnaire platform
                        </p>
                        <h1 className="mt-4 text-4xl leading-tight text-surface sm:text-5xl">
                            My questionnaires
                        </h1>
                        <p className="mt-4 max-w-md text-sand/90">
                            Create drafts, publish when you are ready, and review answers from a single list.
                        </p>
                    </div>

                    <div className="relative z-10 flex flex-col gap-3">
                        {actions}
                    </div>
                </div>
            </aside>

            <section className="app-content">
                {!idToken && (
                    <p className="alert-warn mb-6">
                        Sign in again to continue. Your current dashboard state is preserved.
                    </p>
                )}

                {error && (
                    <p className="alert-error mb-6" role="alert">
                        {error}
                    </p>
                )}

                {loading ? (
                    <p className="text-muted">Loading questionnaires...</p>
                ) : questionnaires.length === 0 ? (
                    <div className="card border-dashed p-12 text-center">
                        <h2 className="text-2xl text-ink">No questionnaires yet</h2>
                        <p className="mt-2 text-muted">
                            Create your first questionnaire to get started.
                        </p>
                    </div>
                ) : (
                    <div className="stack">
                        {questionnaires.map((questionnaire) => {
                            const expanded = expandedId === questionnaire.id;

                            return (
                                <article
                                    className="card overflow-hidden"
                                    key={questionnaire.id}
                                >
                                    <div className="p-6 sm:p-7">
                                        <div className="flex items-start justify-between gap-3">
                                            <div>
                                                <h2 className="text-2xl text-ink">
                                                    {questionnaire.title}
                                                </h2>
                                                <p className="mt-1 text-sm text-muted">
                                                    Created {formatDate(questionnaire.createdAt)}
                                                </p>
                                            </div>
                                            <span
                                                className={`badge ${statusStyle(questionnaire.status)}`}
                                            >
                                                {questionnaire.status}
                                            </span>
                                        </div>

                                        <div className="mt-6 flex flex-wrap gap-2">
                                            <button
                                                className="btn btn-ink"
                                                disabled={busyId === questionnaire.id}
                                                onClick={() =>
                                                    void openQuestionnaire(questionnaire)
                                                }
                                                type="button"
                                            >
                                                {questionnaire.status === "DRAFT"
                                                    ? "Edit"
                                                    : "View results"}
                                            </button>
                                            <button
                                                className="btn btn-ghost"
                                                onClick={() =>
                                                    setExpandedId(
                                                        expanded ? null : questionnaire.id,
                                                    )
                                                }
                                                type="button"
                                            >
                                                {expanded ? "Hide details" : "Details"}
                                            </button>
                                            {questionnaire.status === "OPEN" && (
                                                <button
                                                    className="btn btn-ghost"
                                                    onClick={() =>
                                                        void copyPublicLink(questionnaire)
                                                    }
                                                    type="button"
                                                >
                                                    Copy link
                                                </button>
                                            )}
                                        </div>
                                    </div>

                                    {expanded && (
                                        <div className="border-t border-line bg-surface-muted px-6 py-5 text-sm sm:px-7">
                                            <dl className="grid gap-4">
                                                <div>
                                                    <dt className="text-muted">Published</dt>
                                                    <dd className="mt-1 font-medium">
                                                        {formatDate(questionnaire.publishedAt)}
                                                    </dd>
                                                </div>
                                                <div>
                                                    <dt className="text-muted">
                                                        Response editing
                                                    </dt>
                                                    <dd className="mt-1 font-medium">
                                                        {questionnaire.responseEditing
                                                            ? "Allowed"
                                                            : "Not allowed"}
                                                    </dd>
                                                </div>
                                            </dl>

                                            <div className="mt-5 flex flex-wrap gap-2">
                                                {questionnaire.status === "DRAFT" && (
                                                    <button
                                                        className="btn btn-primary"
                                                        disabled={
                                                            busyId === questionnaire.id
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
                                                {questionnaire.status === "OPEN" && (
                                                    <button
                                                        className="btn btn-ghost"
                                                        disabled={
                                                            busyId === questionnaire.id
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
                                                    className="btn btn-danger"
                                                    disabled={
                                                        busyId === questionnaire.id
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
            </section>

            {fullQuestionnaire && selected && (
                <QuestionnaireEditor
                    idToken={idToken}
                    onToken={setIdToken}
                    questionnaire={fullQuestionnaire}
                    onClose={() => {
                        setFullQuestionnaire(null);
                        setSelected(null);
                    }}
                    onSaved={(updated) => {
                        savedQuestionnaire(updated);
                        setFullQuestionnaire(null);
                        setSelected(null);
                    }}
                />
            )}
        </main>
    );
}
