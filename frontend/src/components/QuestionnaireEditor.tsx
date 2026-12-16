"use client";

import { useEffect, useRef, useState } from "react";
import { GoogleLogin } from "@react-oauth/google";
import {
    questionnaireApi,
    type QuestionRequest,
    type QuestionResponse,
    type QuestionnaireRequest,
    type QuestionnaireResponse,
    type QuestionType,
} from "@/lib/questionnaire-api";
import { ApiError } from "@/lib/api";

interface QuestionnaireEditorProps {
    questionnaire: QuestionnaireResponse;
    idToken: string | null;
    onToken: (token: string) => void;
    onSaved: (questionnaire: QuestionnaireResponse) => void;
    onClose: () => void;
}

interface EditorQuestion extends Omit<QuestionRequest, "options"> {
    clientKey: string;
    options: Array<{ clientKey: string; label: string }>;
}

interface EditorState {
    title: string;
    description: string;
    responseEditing: boolean;
    questions: EditorQuestion[];
}

const questionTypes: QuestionType[] = [
    "TEXT",
    "SINGLE",
    "MULTIPLE",
    "RATING",
];

function createKey() {
    return crypto.randomUUID();
}

function toEditorQuestion(question: QuestionResponse): EditorQuestion {
    return {
        clientKey: question.id,
        type: question.type,
        text: question.text,
        required: question.required,
        scaleMin: question.scaleMin,
        scaleMax: question.scaleMax,
        options: question.options.map((option) => ({
            clientKey: option.id,
            label: option.label,
        })),
    };
}

function toRequest(state: EditorState): QuestionnaireRequest {
    return {
        title: state.title,
        description: state.description || null,
        responseEditing: state.responseEditing,
        questions: state.questions.map((question) => ({
            type: question.type,
            text: question.text,
            required: question.required,
            scaleMin:
                question.type === "RATING" ? question.scaleMin : null,
            scaleMax:
                question.type === "RATING" ? question.scaleMax : null,
            options:
                question.type === "SINGLE" ||
                question.type === "MULTIPLE"
                    ? question.options.map((option) => ({
                          label: option.label,
                      }))
                    : [],
        })),
    };
}

function newQuestion(): EditorQuestion {
    return {
        clientKey: createKey(),
        type: "TEXT",
        text: "",
        required: false,
        scaleMin: 1,
        scaleMax: 5,
        options: [],
    };
}

export function QuestionnaireEditor({
    questionnaire,
    idToken,
    onToken,
    onSaved,
    onClose,
}: QuestionnaireEditorProps) {
    const [state, setState] = useState<EditorState>({
        title: questionnaire.title,
        description: questionnaire.description ?? "",
        responseEditing: questionnaire.responseEditing,
        questions: questionnaire.questions.map(toEditorQuestion),
    });
    const [draggedKey, setDraggedKey] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [retryAfterAuth, setRetryAfterAuth] = useState<boolean | null>(null);
    const failedToken = useRef<string | null>(null);
    const saveRef = useRef<(publishAfterSave: boolean) => Promise<void>>(
        async () => {},
    );

    function updateQuestion(
        clientKey: string,
        update: Partial<EditorQuestion>,
    ) {
        setState((current) => ({
            ...current,
            questions: current.questions.map((question) =>
                question.clientKey === clientKey
                    ? { ...question, ...update }
                    : question,
            ),
        }));
    }

    function changeQuestionType(
        clientKey: string,
        type: QuestionType,
    ) {
        const question = state.questions.find(
            (item) => item.clientKey === clientKey,
        );

        if (!question) {
            return;
        }

        if (
            (type === "SINGLE" || type === "MULTIPLE") &&
            question.options.length < 2
        ) {
            updateQuestion(clientKey, {
                type,
                options: [
                    { clientKey: createKey(), label: "" },
                    { clientKey: createKey(), label: "" },
                ],
            });
            return;
        }

        updateQuestion(clientKey, {
            type,
            options:
                type === "SINGLE" || type === "MULTIPLE"
                    ? question.options
                    : [],
        });
    }

    function updateOption(
        questionKey: string,
        optionKey: string,
        label: string,
    ) {
        setState((current) => ({
            ...current,
            questions: current.questions.map((question) =>
                question.clientKey === questionKey
                    ? {
                          ...question,
                          options: question.options.map((option) =>
                              option.clientKey === optionKey
                                  ? { ...option, label }
                                  : option,
                          ),
                      }
                    : question,
            ),
        }));
    }

    function addOption(questionKey: string) {
        setState((current) => ({
            ...current,
            questions: current.questions.map((question) =>
                question.clientKey === questionKey
                    ? {
                          ...question,
                          options: [
                              ...question.options,
                              {
                                  clientKey: createKey(),
                                  label: "",
                              },
                          ],
                      }
                    : question,
            ),
        }));
    }

    function removeOption(questionKey: string, optionKey: string) {
        setState((current) => ({
            ...current,
            questions: current.questions.map((question) =>
                question.clientKey === questionKey
                    ? {
                          ...question,
                          options: question.options.filter(
                              (option) =>
                                  option.clientKey !== optionKey,
                          ),
                      }
                    : question,
            ),
        }));
    }

    function moveQuestion(targetKey: string) {
        if (!draggedKey || draggedKey === targetKey) {
            return;
        }

        setState((current) => {
            const questions = [...current.questions];
            const sourceIndex = questions.findIndex(
                (question) => question.clientKey === draggedKey,
            );
            const targetIndex = questions.findIndex(
                (question) => question.clientKey === targetKey,
            );

            if (sourceIndex === -1 || targetIndex === -1) {
                return current;
            }

            const [movedQuestion] = questions.splice(sourceIndex, 1);
            questions.splice(targetIndex, 0, movedQuestion);

            return { ...current, questions };
        });
    }

    function validate(): string {
        if (!state.title.trim()) {
            return "A questionnaire title is required.";
        }

        for (const question of state.questions) {
            if (!question.text.trim()) {
                return "Every question needs text.";
            }

            if (
                (question.type === "SINGLE" ||
                    question.type === "MULTIPLE") &&
                question.options.some(
                    (option) => !option.label.trim(),
                )
            ) {
                return "Every option needs a label.";
            }

            if (
                question.type === "RATING" &&
                (question.scaleMin == null ||
                    question.scaleMax == null ||
                    question.scaleMin >= question.scaleMax)
            ) {
                return "A rating scale must have a minimum below its maximum.";
            }
        }

        return "";
    }

    async function save(publishAfterSave = false) {
        if (!idToken) {
            setError("Sign in again before saving this questionnaire.");
            return;
        }

        const validationError = validate();

        if (validationError) {
            setError(validationError);
            return;
        }

        setBusy(true);
        setError("");

        try {
            let saved = await questionnaireApi.replace(
                { idToken },
                questionnaire.id,
                toRequest(state),
            );

            if (publishAfterSave) {
                saved = await questionnaireApi.publish(
                    { idToken },
                    questionnaire.id,
                );
            }

            onSaved(saved);
        } catch (requestError) {
            if (
                requestError instanceof ApiError &&
                requestError.status === 401
            ) {
                failedToken.current = idToken;
                setRetryAfterAuth(publishAfterSave);
                return;
            }
            setError(
                requestError instanceof ApiError
                    ? requestError.message
                    : "The questionnaire could not be saved.",
            );
        } finally {
            setBusy(false);
        }
    }

    saveRef.current = save;

    useEffect(() => {
        if (
            idToken &&
            retryAfterAuth !== null &&
            idToken !== failedToken.current
        ) {
            const publishAfterSave = retryAfterAuth;
            failedToken.current = null;
            setRetryAfterAuth(null);
            void saveRef.current(publishAfterSave);
        }
    }, [idToken, retryAfterAuth]);

    return (
        <div
            className="fixed inset-0 z-50 overflow-y-auto bg-ink/55 p-4 sm:p-8"
            onClick={onClose}
        >
            <div
                className="card mx-auto max-w-5xl"
                onClick={(event) => event.stopPropagation()}
            >
                <div className="border-b border-line px-6 py-5">
                    <p className="text-sm font-semibold tracking-wide text-teal uppercase">
                        Draft editor
                    </p>
                    <h2 className="mt-1 text-2xl text-ink">
                        Edit questionnaire
                    </h2>
                    <p className="mt-2 text-sm text-muted">
                        Click outside this form to leave without saving. Save draft or publish when you are done.
                    </p>
                </div>

                <div className="space-y-6 p-6">
                    {!idToken && (
                        <section className="alert-warn">
                            <p className="mb-3 text-sm">
                                Your draft is still here. Sign in again to continue saving it.
                            </p>
                            <GoogleLogin
                                onError={() => setError("Google sign-in failed.")}
                                onSuccess={(result) => {
                                    if (result.credential) {
                                        onToken(result.credential);
                                        setError("");
                                    } else {
                                        setError("Google did not return an ID token.");
                                    }
                                }}
                            />
                        </section>
                    )}
                    <div className="grid gap-4">
                        <label className="grid gap-1">
                            <span className="text-sm font-medium">Title</span>
                            <input
                                className="field"
                                maxLength={200}
                                onChange={(event) =>
                                    setState((current) => ({
                                        ...current,
                                        title: event.target.value,
                                    }))
                                }
                                value={state.title}
                            />
                        </label>

                        <label className="grid gap-1">
                            <span className="text-sm font-medium">
                                Description
                            </span>
                            <textarea
                                className="field min-h-24"
                                maxLength={2000}
                                onChange={(event) =>
                                    setState((current) => ({
                                        ...current,
                                        description: event.target.value,
                                    }))
                                }
                                value={state.description}
                            />
                        </label>

                        <label className="flex items-center gap-2 text-sm">
                            <input
                                checked={state.responseEditing}
                                onChange={(event) =>
                                    setState((current) => ({
                                        ...current,
                                        responseEditing:
                                            event.target.checked,
                                    }))
                                }
                                type="checkbox"
                            />
                            Allow respondents to edit their answers
                        </label>
                    </div>

                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <h3 className="font-semibold">Questions</h3>
                            <button
                                className="btn btn-ink"
                                onClick={() =>
                                    setState((current) => ({
                                        ...current,
                                        questions: [
                                            ...current.questions,
                                            newQuestion(),
                                        ],
                                    }))
                                }
                                type="button"
                            >
                                Add question
                            </button>
                        </div>

                        {state.questions.length === 0 && (
                            <p className="rounded-xl border border-dashed border-line p-6 text-center text-sm text-muted">
                                Add a question to start building this
                                questionnaire.
                            </p>
                        )}

                        {state.questions.map((question, index) => (
                            <section
                                className="rounded-xl border border-line bg-surface-muted p-4"
                                draggable
                                key={question.clientKey}
                                onDragEnd={() => setDraggedKey(null)}
                                onDragEnter={() =>
                                    moveQuestion(question.clientKey)
                                }
                                onDragOver={(event) =>
                                    event.preventDefault()
                                }
                                onDragStart={() =>
                                    setDraggedKey(question.clientKey)
                                }
                            >
                                <div className="mb-4 flex items-start gap-3">
                                    <span
                                        aria-label="Drag to reorder"
                                        className="cursor-grab select-none text-xl text-muted"
                                        title="Drag to reorder"
                                    >
                                        ⋮⋮
                                    </span>
                                    <div className="flex-1 space-y-3">
                                        <div className="flex gap-3">
                                            <select
                                                aria-label={`Question ${index + 1} type`}
                                                className="field min-w-0 flex-1"
                                                onChange={(event) =>
                                                    changeQuestionType(
                                                        question.clientKey,
                                                        event.target
                                                            .value as QuestionType,
                                                    )
                                                }
                                                value={question.type}
                                            >
                                                {questionTypes.map((type) => (
                                                    <option
                                                        key={type}
                                                        value={type}
                                                    >
                                                        {type}
                                                    </option>
                                                ))}
                                            </select>
                                            
                                            <input
                                                aria-label={`Question ${index + 1}`}
                                                className="field min-w-0 flex-1"
                                                onChange={(event) =>
                                                    updateQuestion(
                                                        question.clientKey,
                                                        {
                                                            text:
                                                                event.target
                                                                    .value,
                                                        },
                                                    )
                                                }
                                                placeholder="Insert question text"
                                                value={question.text}
                                            />
                                        </div>

                                        <label className="flex items-center gap-2 text-sm">
                                            <input
                                                checked={question.required}
                                                onChange={(event) =>
                                                    updateQuestion(
                                                        question.clientKey,
                                                        {
                                                            required:
                                                                event.target
                                                                    .checked,
                                                        },
                                                    )
                                                }
                                                type="checkbox"
                                            />
                                            Required
                                        </label>

                                        {(question.type === "SINGLE" ||
                                            question.type ===
                                                "MULTIPLE") && (
                                            <div className="space-y-2">
                                                {question.options.map(
                                                    (option, optionIndex) => (
                                                        <div
                                                            className="flex gap-2"
                                                            key={
                                                                option.clientKey
                                                            }
                                                        >
                                                            <input
                                                                aria-label={`Option ${optionIndex + 1}`}
                                                                className="field min-w-0 flex-1"
                                                                onChange={(
                                                                    event,
                                                                ) =>
                                                                    updateOption(
                                                                        question.clientKey,
                                                                        option.clientKey,
                                                                        event.target
                                                                            .value,
                                                                    )
                                                                }
                                                                placeholder={`Option ${optionIndex + 1}`}
                                                                value={
                                                                    option.label
                                                                }
                                                            />
                                                            <button
                                                                className="btn btn-danger"
                                                                onClick={() =>
                                                                    removeOption(
                                                                        question.clientKey,
                                                                        option.clientKey,
                                                                    )
                                                                }
                                                                type="button"
                                                            >
                                                                Remove
                                                            </button>
                                                        </div>
                                                    ),
                                                )}
                                                <button
                                                    className="btn btn-text"
                                                    onClick={() =>
                                                        addOption(
                                                            question.clientKey,
                                                        )
                                                    }
                                                    type="button"
                                                >
                                                    Add option
                                                </button>
                                            </div>
                                        )}

                                        {question.type === "RATING" && (
                                            <div className="flex gap-3">
                                                <label className="grid gap-1 text-sm">
                                                    Minimum
                                                    <input
                                                        className="field"
                                                        min={0}
                                                        onChange={(event) =>
                                                            updateQuestion(
                                                                question.clientKey,
                                                                {
                                                                    scaleMin:
                                                                        Number(
                                                                            event
                                                                                .target
                                                                                .value,
                                                                        ),
                                                                },
                                                            )
                                                        }
                                                        type="number"
                                                        value={
                                                            question.scaleMin ??
                                                            ""
                                                        }
                                                    />
                                                </label>
                                                <label className="grid gap-1 text-sm">
                                                    Maximum
                                                    <input
                                                        className="field"
                                                        min={1}
                                                        onChange={(event) =>
                                                            updateQuestion(
                                                                question.clientKey,
                                                                {
                                                                    scaleMax:
                                                                        Number(
                                                                            event
                                                                                .target
                                                                                .value,
                                                                        ),
                                                                },
                                                            )
                                                        }
                                                        type="number"
                                                        value={
                                                            question.scaleMax ??
                                                            ""
                                                        }
                                                    />
                                                </label>
                                            </div>
                                        )}
                                    </div>

                                    <button
                                        aria-label={`Remove question ${index + 1}`}
                                        className="btn btn-danger"
                                        onClick={() =>
                                            setState((current) => ({
                                                ...current,
                                                questions:
                                                    current.questions.filter(
                                                        (item) =>
                                                            item.clientKey !==
                                                            question.clientKey,
                                                    ),
                                            }))
                                        }
                                        type="button"
                                    >
                                        Remove
                                    </button>
                                </div>
                            </section>
                        ))}
                    </div>

                    {error && (
                        <p
                            className="alert-error text-sm"
                            role="alert"
                        >
                            {error}
                        </p>
                    )}

                    <div className="flex flex-wrap justify-end gap-3 border-t border-line pt-4">
                        <button
                            className="btn btn-ghost disabled:opacity-50"
                            disabled={busy || !idToken}
                            onClick={() => void save(false)}
                            type="button"
                        >
                            Save draft
                        </button>
                        <button
                            className="btn btn-primary disabled:opacity-50"
                            disabled={busy || !idToken}
                            onClick={() => void save(true)}
                            type="button"
                        >
                            Save and publish
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
