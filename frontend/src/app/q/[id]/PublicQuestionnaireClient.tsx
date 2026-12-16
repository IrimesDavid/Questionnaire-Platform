"use client";

import { useEffect, useRef, useState } from "react";
import { GoogleLogin } from "@react-oauth/google";
import { useParams } from "next/navigation";
import { ApiError } from "@/lib/api";
import {
    questionnaireApi,
    type PublicQuestionnaireResponse,
    type QuestionResponse,
} from "@/lib/questionnaire-api";
import {
    responseApi,
    type AnswerRequest,
    type ResponseRequest,
    type ResponseResponse,
} from "@/lib/response-api";
import { useAuth } from "../../providers";

type Answers = Record<string, string | string[]>;
type PendingAction = {
    type: "submit" | "edit";
    request: ResponseRequest;
};

function tokenSubject(token: string): string | null {
    try {
        const payload = token.split(".")[1];
        if (!payload) {
            return null;
        }
        const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
        return JSON.parse(atob(base64)).sub ?? null;
    } catch {
        return null;
    }
}

function toRequest(
    questions: QuestionResponse[],
    answers: Answers,
): ResponseRequest {
    const requestAnswers: AnswerRequest[] = [];
    for (const question of questions) {
        const value = answers[question.id];
        if (question.type === "TEXT") {
            const textValue = typeof value === "string" ? value : "";
            if (textValue.trim()) {
                requestAnswers.push({ questionId: question.id, textValue });
            }
        } else if (question.type === "SINGLE") {
            if (typeof value === "string" && value) {
                requestAnswers.push({
                    questionId: question.id,
                    optionIds: [value],
                });
            }
        } else if (question.type === "MULTIPLE") {
            if (Array.isArray(value) && value.length) {
                requestAnswers.push({
                    questionId: question.id,
                    optionIds: value,
                });
            }
        } else if (typeof value === "string" && value !== "") {
            requestAnswers.push({
                questionId: question.id,
                ratingValue: Number(value),
            });
        }
    }

    return { answers: requestAnswers };
}

function initialAnswers(
    questions: QuestionResponse[],
    response?: ResponseResponse | null,
): Answers {
    const values: Answers = {};
    for (const question of questions) {
        const answer = response?.answers.find(
            (item) => item.questionId === question.id,
        );
        if (!answer) {
            values[question.id] =
                question.type === "MULTIPLE" ? [] : "";
        } else if (question.type === "TEXT") {
            values[question.id] = answer.textValue ?? "";
        } else if (question.type === "RATING") {
            values[question.id] =
                answer.ratingValue == null ? "" : String(answer.ratingValue);
        } else if (question.type === "MULTIPLE") {
            values[question.id] = answer.optionIds ?? [];
        } else {
            values[question.id] = answer.optionIds?.[0] ?? "";
        }
    }
    return values;
}

export default function PublicQuestionnairePage() {
    const params = useParams<{ id: string }>();
    const { idToken, setIdToken } = useAuth();
    const [questionnaire, setQuestionnaire] =
        useState<PublicQuestionnaireResponse | null>(null);
    const [response, setResponse] = useState<ResponseResponse | null>(null);
    const [answers, setAnswers] = useState<Answers>({});
    const [loadingQuestionnaire, setLoadingQuestionnaire] = useState(true);
    const [loadingMine, setLoadingMine] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [pageError, setPageError] = useState("");
    const [authRequired, setAuthRequired] = useState(false);
    const [mineLoaded, setMineLoaded] = useState(false);
    const [editing, setEditing] = useState(false);
    const answersRef = useRef(answers);
    const previousTokenRef = useRef<string | null>(null);
    const pendingActionRef = useRef<PendingAction | null>(null);

    function updateAnswers(next: Answers | ((current: Answers) => Answers)) {
        setAnswers((current) => {
            const updated =
                typeof next === "function" ? next(current) : next;
            answersRef.current = updated;
            return updated;
        });
    }

    useEffect(() => {
        let active = true;
        questionnaireApi
            .getPublic(params.id)
            .then((loaded) => {
                if (active) {
                    setQuestionnaire(loaded);
                }
            })
            .catch((requestError) => {
                if (!active) {
                    return;
                }
                setPageError(
                    requestError instanceof ApiError &&
                        requestError.status === 404
                        ? "This questionnaire was not found."
                        : requestError instanceof ApiError
                          ? requestError.message
                          : "The questionnaire could not be loaded.",
                );
            })
            .finally(() => {
                if (active) {
                    setLoadingQuestionnaire(false);
                }
            });
        return () => {
            active = false;
        };
    }, [params.id]);

    useEffect(() => {
        if (!idToken || !questionnaire || questionnaire.status !== "OPEN") {
            return;
        }

        const currentQuestionnaire = questionnaire;
        let active = true;
        const token = idToken;
        const pending = pendingActionRef.current;
        pendingActionRef.current = null;
        const oldSubject = previousTokenRef.current
            ? tokenSubject(previousTokenRef.current)
            : null;
        const newSubject = tokenSubject(token);

        async function fetchMine(): Promise<ResponseResponse | null> {
            try {
                return await responseApi.mine({ idToken: token }, params.id);
            } catch (requestError) {
                if (requestError instanceof ApiError &&
                    requestError.status === 404) {
                    return null;
                }
                throw requestError;
            }
        }

        async function load() {
            setLoadingMine(true);
            setError("");
            setAuthRequired(false);
            try {
                if (
                    pending &&
                    oldSubject &&
                    newSubject &&
                    oldSubject !== newSubject
                ) {
                    const mine = await fetchMine();
                    if (!active) {
                        return;
                    }
                    if (mine) {
                        setResponse(mine);
                        previousTokenRef.current = token;
                        updateAnswers(initialAnswers(
                            currentQuestionnaire.questions ?? [],
                            mine,
                        ));
                        setMineLoaded(true);
                        return;
                    }
                }

                if (pending) {
                    const request = pending.request;
                    const saved =
                        pending.type === "edit"
                            ? await responseApi.edit(
                                  { idToken: token },
                                  params.id,
                                  request,
                              )
                            : await responseApi.submit(
                                  { idToken: token },
                                  params.id,
                                  request,
                              );
                    if (active) {
                        setResponse(saved);
                        setEditing(false);
                        setMineLoaded(true);
                        setAuthRequired(false);
                        setError("");
                    }
                } else {
                    const mine = await fetchMine();
                    if (active) {
                        setResponse(mine);
                        updateAnswers(initialAnswers(
                            currentQuestionnaire.questions ?? [],
                            mine,
                        ));
                        setMineLoaded(true);
                    }
                }
                previousTokenRef.current = token;
            } catch (requestError) {
                if (!active) {
                    return;
                }
                if (
                    requestError instanceof ApiError &&
                    requestError.status === 401
                ) {
                    if (pending) {
                        pendingActionRef.current = pending;
                    }
                    setAuthRequired(true);
                } else if (
                    requestError instanceof ApiError &&
                    requestError.status === 409
                ) {
                    try {
                        const mine = await fetchMine();
                        setResponse(mine);
                        if (mine) {
                            updateAnswers(initialAnswers(
                                currentQuestionnaire.questions ?? [],
                                mine,
                            ));
                        } else {
                            setError("This response was already submitted.");
                        }
                        setMineLoaded(true);
                    } catch (refreshError) {
                        setError(
                            refreshError instanceof ApiError
                                ? refreshError.message
                                : "Your response status could not be refreshed.",
                        );
                    }
                } else {
                    setError(
                        requestError instanceof ApiError
                            ? requestError.message
                            : "Your response could not be loaded or saved.",
                    );
                }
            } finally {
                if (active) {
                    setLoadingMine(false);
                    setBusy(false);
                }
            }
        }

        void load();
        return () => {
            active = false;
        };
    }, [idToken, params.id, questionnaire]);

    async function submitResponse() {
        if (!idToken || !questionnaire) {
            return;
        }
        const activeQuestionnaire = questionnaire;
        const questions = activeQuestionnaire.questions ?? [];
        for (const question of questions) {
            const value = answersRef.current[question.id];
            const hasAnswer =
                (typeof value === "string" && value.trim() !== "") ||
                (Array.isArray(value) && value.length > 0);
            if (question.required && !hasAnswer) {
                setError(`Please answer: ${question.text}`);
                return;
            }
        }

        const type = response ? "edit" : "submit";
        const request = toRequest(questions, answersRef.current);
        setBusy(true);
        setError("");
        pendingActionRef.current = { type, request };

        try {
            const saved =
                type === "edit"
                    ? await responseApi.edit(
                          { idToken },
                          params.id,
                          request,
                      )
                    : await responseApi.submit(
                          { idToken },
                          params.id,
                          request,
                      );
            pendingActionRef.current = null;
            previousTokenRef.current = idToken;
            setResponse(saved);
            setEditing(false);
        } catch (requestError) {
            if (requestError instanceof ApiError && requestError.status === 401) {
                setAuthRequired(true);
                return;
            }
            pendingActionRef.current = null;
            if (requestError instanceof ApiError && requestError.status === 409) {
                try {
                    const mine = await responseApi.mine({ idToken }, params.id);
                    setResponse(mine);
                    updateAnswers(initialAnswers(
                        activeQuestionnaire.questions ?? [],
                        mine,
                    ));
                    setMineLoaded(true);
                    return;
                } catch (refreshError) {
                    setError(
                        refreshError instanceof ApiError
                            ? refreshError.message
                            : "Your response status could not be refreshed.",
                    );
                    return;
                }
            }
            setError(
                requestError instanceof ApiError
                    ? requestError.message
                    : "Your response could not be submitted.",
            );
        } finally {
            if (idToken) {
                setBusy(false);
            }
        }
    }

    if (loadingQuestionnaire) {
        return (
            <main className="flex min-h-screen items-center justify-center px-4">
                <p className="text-muted">Loading questionnaire...</p>
            </main>
        );
    }

    if (pageError || !questionnaire) {
        return (
            <main className="app-shell">
                <aside className="app-rail flex flex-col items-start">
                    <h1 className="relative z-10 text-4xl text-surface">
                        Questionnaire unavailable
                    </h1>
    
                    <p className="relative z-10 mt-4 text-sm text-sand/90 font-semibold">
                        ☹️ {pageError}
                    </p>
                </aside>
            </main>
        );
    }

    if (questionnaire.status === "CLOSED") {
        return (
            <main className="app-shell">
                <aside className="app-rail flex flex-col justify-end">
                    <p className="relative z-10 text-sm font-semibold tracking-[0.2em] uppercase text-sand">
                        Questionnaire closed
                    </p>
                    <h1 className="relative z-10 mt-3 text-4xl text-surface">
                        {questionnaire.title}
                    </h1>
                </aside>
                <section className="app-content flex items-center">
                    <div className="card max-w-xl p-8">
                        <p className="text-muted">
                            This questionnaire is no longer accepting responses.
                        </p>
                    </div>
                </section>
            </main>
        );
    }

    const questions = questionnaire.questions ?? [];
    const hasResponse = Boolean(response);
    const canEditResponse = hasResponse && Boolean(questionnaire.responseEditing);
    const fieldsLocked = hasResponse && (!canEditResponse || !editing);

    return (
        <main className="app-shell">
            <aside className="app-rail flex flex-col justify-between gap-10">
                <div className="relative z-10">
                    <p className="text-sm font-semibold tracking-[0.2em] uppercase text-sand">
                        Open questionnaire
                    </p>
                    <h1 className="mt-4 text-4xl leading-tight text-surface sm:text-5xl">
                        {questionnaire.title}
                    </h1>
                    {questionnaire.description && (
                        <p className="mt-5 max-w-md whitespace-pre-wrap text-sand/90">
                            {questionnaire.description}
                        </p>
                    )}
                </div>
                <p className="relative z-10 text-sm text-sand/80">
                    Required questions are marked with a coral asterisk.
                </p>
            </aside>

            <section className="app-content">
                {!idToken && !mineLoaded && !authRequired ? (
                    <div className="card p-8">
                        <p className="mb-4 text-muted">
                            Sign in with Google before viewing and answering the questions.
                        </p>
                        <GoogleLogin
                            onError={() => setError("Google sign-in failed.")}
                            onSuccess={(result) => {
                                if (!result.credential) {
                                    setError("Google did not return an ID token.");
                                    return;
                                }
                                setIdToken(result.credential);
                                setError("");
                            }}
                        />
                        {error && (
                            <p className="alert-error mt-4 text-sm" role="alert">
                                {error}
                            </p>
                        )}
                    </div>
                ) : (
                    <>
                        {authRequired && (
                            <section className="alert-warn mb-5">
                                <p className="mb-3 text-sm">
                                    Session expired. Sign in again to continue; your answers are still on this page.
                                </p>
                                <GoogleLogin
                                    onError={() => setError("Google sign-in failed.")}
                                    onSuccess={(result) => {
                                        if (!result.credential) {
                                            setError("Google did not return an ID token.");
                                            return;
                                        }
                                        setIdToken(result.credential);
                                    }}
                                />
                            </section>
                        )}

                        {loadingMine ? (
                            <p className="text-muted">Checking for your response...</p>
                        ) : (
                            <div className="stack">
                                {questions.map((question, index) => {
                                    const value = answers[question.id];
                                    return (
                                        <section className="card p-6 sm:p-7" key={question.id}>
                                            <h2 className="text-xl text-ink">
                                                {index + 1}. {question.text}
                                                {question.required && (
                                                    <span className="ml-1 text-coral">*</span>
                                                )}
                                            </h2>
                                            <div className="mt-4 space-y-2">
                                                {question.type === "TEXT" && (
                                                    <textarea
                                                        className="field min-h-24"
                                                        disabled={fieldsLocked}
                                                        maxLength={2000}
                                                        onChange={(event) =>
                                                            updateAnswers((current) => ({
                                                                ...current,
                                                                [question.id]: event.target.value,
                                                            }))
                                                        }
                                                        value={typeof value === "string" ? value : ""}
                                                    />
                                                )}
                                                {(question.type === "SINGLE" ||
                                                    question.type === "MULTIPLE") &&
                                                    question.options.map((option) => {
                                                        const checked =
                                                            question.type === "MULTIPLE"
                                                                ? Array.isArray(value) &&
                                                                  value.includes(option.id)
                                                                : value === option.id;
                                                        return (
                                                            <label className="choice" key={option.id}>
                                                                <input
                                                                    checked={checked}
                                                                    disabled={fieldsLocked}
                                                                    name={question.id}
                                                                    onChange={() =>
                                                                        updateAnswers((current) => {
                                                                            if (question.type === "SINGLE") {
                                                                                return {
                                                                                    ...current,
                                                                                    [question.id]: option.id,
                                                                                };
                                                                            }
                                                                            const selected = Array.isArray(current[question.id])
                                                                                ? current[question.id] as string[]
                                                                                : [];
                                                                            return {
                                                                                ...current,
                                                                                [question.id]: checked
                                                                                    ? selected.filter((id) => id !== option.id)
                                                                                    : [...selected, option.id],
                                                                            };
                                                                        })
                                                                    }
                                                                    type={
                                                                        question.type === "MULTIPLE"
                                                                            ? "checkbox"
                                                                            : "radio"
                                                                    }
                                                                />
                                                                {option.label}
                                                            </label>
                                                        );
                                                    })}
                                                {question.type === "RATING" && (
                                                    <div className="flex flex-wrap gap-2">
                                                        {Array.from(
                                                            {
                                                                length:
                                                                    (question.scaleMax ?? 0) -
                                                                    (question.scaleMin ?? 0) +
                                                                    1,
                                                            },
                                                            (_, i) => (question.scaleMin ?? 0) + i,
                                                        ).map((rating) => (
                                                            <label className="choice" key={rating}>
                                                                <input
                                                                    checked={value === String(rating)}
                                                                    disabled={fieldsLocked}
                                                                    name={question.id}
                                                                    onChange={() =>
                                                                        updateAnswers((current) => ({
                                                                            ...current,
                                                                            [question.id]: String(rating),
                                                                        }))
                                                                    }
                                                                    type="radio"
                                                                />
                                                                {rating}
                                                            </label>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        </section>
                                    );
                                })}

                                {error && (
                                    <p className="alert-error" role="alert">
                                        {error}
                                    </p>
                                )}

                                {hasResponse && !canEditResponse ? (
                                    <p className="card px-6 py-5 text-ink">
                                        Thank you for your response.
                                    </p>
                                ) : canEditResponse && !editing ? (
                                    <button
                                        className="btn btn-ghost self-start disabled:opacity-50"
                                        disabled={busy || !idToken}
                                        onClick={() => setEditing(true)}
                                        type="button"
                                    >
                                        Edit response
                                    </button>
                                ) : (
                                    <button
                                        className="btn btn-primary self-start disabled:opacity-50"
                                        disabled={busy || !idToken}
                                        onClick={() => void submitResponse()}
                                        type="button"
                                    >
                                        {busy
                                            ? "Saving..."
                                            : hasResponse
                                              ? "Update response"
                                              : "Submit response"}
                                    </button>
                                )}
                            </div>
                        )}
                    </>
                )}
            </section>
        </main>
    );
}
