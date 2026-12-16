"use client";

import { useEffect, useState } from "react";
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
    type PageResponse,
    type ResponseAnswer,
} from "@/lib/response-api";
import { useAuth } from "../../../providers";

function answerText(
    questionnaire: QuestionnaireResponse,
    answer: ResponseAnswer,
) {
    const question = questionnaire.questions.find(
        (item) => item.id === answer.questionId,
    );
    if (!question) {
        return "Question no longer available";
    }
    if (question.type === "TEXT") {
        return answer.textValue || "No answer";
    }
    if (question.type === "RATING") {
        return answer.ratingValue == null
            ? "No answer"
            : String(answer.ratingValue);
    }
    const labels = (answer.optionIds ?? [])
        .map((optionId) =>
            question.options.find((option) => option.id === optionId)?.label,
        )
        .filter((label): label is string => Boolean(label));
    return labels.length ? labels.join(", ") : "No answer";
}

export default function IndividualResponsesPage() {
    const { id } = useParams<{ id: string }>();
    const { idToken, setIdToken } = useAuth();
    const [questionnaire, setQuestionnaire] =
        useState<QuestionnaireResponse | null>(null);
    const [resultPage, setResultPage] = useState<PageResponse | null>(null);
    const [page, setPage] = useState(0);
    const [loadedRequest, setLoadedRequest] = useState<string | null>(null);
    const [error, setError] = useState("");
    const requestKey = idToken ? `${id}:${idToken}:${page}` : "";
    const loading = Boolean(idToken) && loadedRequest !== requestKey;

    useEffect(() => {
        if (!idToken) {
            return;
        }

        let active = true;
        const key = `${id}:${idToken}:${page}`;
        Promise.all([
            questionnaireApi.get({ idToken }, id),
            responseApi.responses({ idToken }, id, page, 20),
        ])
            .then(([loadedQuestionnaire, loadedResponses]) => {
                if (active) {
                    setQuestionnaire(loadedQuestionnaire);
                    setResultPage(loadedResponses);
                    setError("");
                    setLoadedRequest(key);
                }
            })
            .catch((requestError) => {
                if (active) {
                    setError(
                        requestError instanceof ApiError
                            ? requestError.message
                            : "Responses could not be loaded.",
                    );
                    setLoadedRequest(key);
                }
            });

        return () => {
            active = false;
        };
    }, [id, idToken, page]);

    return (
        <main className="app-shell">
            <aside className="app-rail flex flex-col justify-between gap-10">
                <div className="relative z-10">
                    <p className="text-sm font-semibold tracking-[0.2em] uppercase text-sand">
                        Individual responses
                    </p>
                    <h1 className="mt-4 text-4xl leading-tight text-surface sm:text-5xl">
                        {questionnaire?.title ?? "Individual responses"}
                    </h1>
                    {resultPage && (
                        <p className="mt-5 text-sand/90">
                            {resultPage.totalElements} total responses
                        </p>
                    )}
                </div>
                <Link className="btn btn-ghost relative z-10 w-full" href={`/dashboard/${id}`}>
                    Back to results
                </Link>
            </aside>

            <section className="app-content">
                {!idToken && (
                    <section className="alert-warn mb-6">
                        <p className="mb-3 text-sm">
                            Sign in with Google to continue.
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
                    <p className="text-muted">Loading responses...</p>
                ) : resultPage ? (
                    <>
                        {resultPage.responses.length === 0 ? (
                            <section className="card p-8 text-center text-muted">
                                No responses have been submitted yet.
                            </section>
                        ) : (
                            <div className="stack">
                                {resultPage.responses.map((response, index) => (
                                    <article className="card p-6 sm:p-7" key={response.id}>
                                        <div className="mb-4 flex flex-wrap justify-between gap-2">
                                            <h2 className="text-xl text-ink">
                                                Response{" "}
                                                {page * resultPage.size + index + 1}
                                            </h2>
                                            <time className="text-sm text-muted">
                                                {new Intl.DateTimeFormat(
                                                    undefined,
                                                    {
                                                        dateStyle: "medium",
                                                        timeStyle: "short",
                                                    },
                                                ).format(new Date(response.submittedAt))}
                                            </time>
                                        </div>
                                        <div className="space-y-4">
                                            {(questionnaire?.questions ?? []).map(
                                                (question, questionIndex) => {
                                                    const answer =
                                                        response.answers.find(
                                                            (item) =>
                                                                item.questionId ===
                                                                question.id,
                                                        );
                                                    return (
                                                        <div
                                                            className="border-t border-line pt-3"
                                                            key={question.id}
                                                        >
                                                            <h3 className="text-sm font-medium">
                                                                {questionIndex + 1}.{" "}
                                                                {question.text}
                                                            </h3>
                                                            <p className="mt-1 whitespace-pre-wrap text-sm text-muted">
                                                                {answer
                                                                    ? answerText(
                                                                          questionnaire!,
                                                                          answer,
                                                                      )
                                                                    : "No answer"}
                                                            </p>
                                                        </div>
                                                    );
                                                },
                                            )}
                                        </div>
                                    </article>
                                ))}
                            </div>
                        )}
                        <nav className="mt-6 flex items-center justify-between">
                            <button
                                className="btn btn-ghost disabled:opacity-50"
                                disabled={page <= 0 || loading}
                                onClick={() => setPage((current) => current - 1)}
                                type="button"
                            >
                                Previous
                            </button>
                            <span className="text-sm text-muted">
                                Page {resultPage.totalPages === 0 ? 0 : page + 1} of{" "}
                                {resultPage.totalPages}
                            </span>
                            <button
                                className="btn btn-ghost disabled:opacity-50"
                                disabled={
                                    loading || page + 1 >= resultPage.totalPages
                                }
                                onClick={() => setPage((current) => current + 1)}
                                type="button"
                            >
                                Next
                            </button>
                        </nav>
                    </>
                ) : !loading && !error ? (
                    <p className="text-muted">Sign in to view responses.</p>
                ) : null}
            </section>
        </main>
    );
}
