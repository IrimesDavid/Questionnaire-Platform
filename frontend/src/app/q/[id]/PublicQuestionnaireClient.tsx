"use client";

import { useEffect, useState } from "react";
import { GoogleLogin } from "@react-oauth/google";
import { useParams } from "next/navigation";
import { ApiError } from "@/lib/api";
import {
    questionnaireApi,
    type PublicQuestionnaireResponse,
    type QuestionResponse,
} from "@/lib/questionnaire-api";
import { useAuth } from "../../providers";

function questionControl(question: QuestionResponse) {
    if (question.type === "TEXT") {
        return (
            <textarea
                className="min-h-24 w-full rounded-lg border px-3 py-2"
                disabled
                placeholder="Text answer"
            />
        );
    }

    if (question.type === "RATING") {
        const values = Array.from(
            {
                length:
                    (question.scaleMax ?? 0) -
                    (question.scaleMin ?? 0) +
                    1,
            },
            (_, index) => (question.scaleMin ?? 0) + index,
        );

        return (
            <div className="flex flex-wrap gap-2">
                {values.map((value) => (
                    <label
                        className="flex items-center gap-2 rounded-lg border px-3 py-2"
                        key={value}
                    >
                        <input disabled type="radio" />
                        {value}
                    </label>
                ))}
            </div>
        );
    }

    return (
        <div className="space-y-2">
            {question.options.map((option) => (
                <label
                    className="flex items-center gap-2 rounded-lg border px-3 py-2"
                    key={option.id}
                >
                    <input
                        disabled
                        type={
                            question.type === "MULTIPLE"
                                ? "checkbox"
                                : "radio"
                        }
                    />
                    {option.label}
                </label>
            ))}
        </div>
    );
}

export default function PublicQuestionnairePage() {
    const params = useParams<{ id: string }>();
    const { idToken, setIdToken } = useAuth();
    const [questionnaire, setQuestionnaire] =
        useState<PublicQuestionnaireResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;

        questionnaireApi
            .getPublic(params.id)
            .then((response) => {
                if (active) {
                    setQuestionnaire(response);
                }
            })
            .catch((requestError) => {
                if (!active) {
                    return;
                }

                if (
                    requestError instanceof ApiError &&
                    requestError.status === 404
                ) {
                    setError("This questionnaire was not found.");
                    return;
                }

                setError(
                    requestError instanceof ApiError
                        ? requestError.message
                        : "The questionnaire could not be loaded.",
                );
            })
            .finally(() => {
                if (active) {
                    setLoading(false);
                }
            });

        return () => {
            active = false;
        };
    }, [params.id]);

    if (loading) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
                <p className="text-slate-600">
                    Loading questionnaire...
                </p>
            </main>
        );
    }

    if (error) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
                <section className="max-w-lg rounded-2xl border bg-white p-8 text-center shadow-sm">
                    <h1 className="text-2xl font-bold">
                        Questionnaire unavailable
                    </h1>
                    <p className="mt-3 text-slate-600">{error}</p>
                </section>
            </main>
        );
    }

    if (!questionnaire) {
        return null;
    }

    if (questionnaire.status === "CLOSED") {
        return (
            <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
                <section className="max-w-lg rounded-2xl border bg-white p-8 text-center shadow-sm">
                    <p className="text-sm font-medium text-slate-500">
                        Questionnaire closed
                    </p>
                    <h1 className="mt-2 text-3xl font-bold">
                        {questionnaire.title}
                    </h1>
                    <p className="mt-4 text-slate-600">
                        This questionnaire is no longer accepting responses.
                    </p>
                </section>
            </main>
        );
    }

    if (!idToken) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
                <section className="max-w-xl rounded-2xl border bg-white p-8 text-center shadow-sm">
                    <p className="text-sm font-medium text-blue-600">
                        Open questionnaire
                    </p>
                    <h1 className="mt-2 text-3xl font-bold">
                        {questionnaire.title}
                    </h1>
                    {questionnaire.description && (
                        <p className="mt-4 whitespace-pre-wrap text-slate-600">
                            {questionnaire.description}
                        </p>
                    )}
                    <div className="mt-6">
                        <p className="mb-4 text-sm text-slate-600">
                            Sign in with Google before viewing and answering
                            the questions.
                        </p>
                        <GoogleLogin
                            onError={() =>
                                setError("Google sign-in failed.")
                            }
                            onSuccess={(response) => {
                                if (!response.credential) {
                                    setError(
                                        "Google did not return an ID token.",
                                    );
                                    return;
                                }

                                setIdToken(response.credential);
                                setError("");
                            }}
                        />
                    </div>
                </section>
            </main>
        );
    }

    return (
        <main className="min-h-screen bg-slate-50 px-4 py-10">
            <div className="mx-auto max-w-3xl">
                <header className="mb-8 rounded-2xl border bg-white p-8 shadow-sm">
                    <p className="text-sm font-medium text-blue-600">
                        Open questionnaire
                    </p>
                    <h1 className="mt-2 text-3xl font-bold">
                        {questionnaire.title}
                    </h1>
                    {questionnaire.description && (
                        <p className="mt-4 whitespace-pre-wrap text-slate-600">
                            {questionnaire.description}
                        </p>
                    )}
                </header>

                <div className="space-y-4">
                    {(questionnaire.questions ?? []).map(
                        (question, index) => (
                            <section
                                className="rounded-xl border bg-white p-6 shadow-sm"
                                key={question.id}
                            >
                                <h2 className="font-semibold">
                                    {index + 1}. {question.text}
                                    {question.required && (
                                        <span className="ml-1 text-red-600">
                                            *
                                        </span>
                                    )}
                                </h2>
                                <div className="mt-4">
                                    {questionControl(question)}
                                </div>
                            </section>
                        ),
                    )}
                </div>

                <p className="mt-6 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">
                    Response submission will be enabled when the response
                    service is added.
                </p>
            </div>
        </main>
    );
}
