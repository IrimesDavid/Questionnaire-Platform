import { apiFetch } from "./api";

export type QuestionnaireStatus = "DRAFT" | "OPEN" | "CLOSED";

export type QuestionType = "TEXT" | "SINGLE" | "MULTIPLE" | "RATING";

export interface OptionRequest {
    label: string;
}

export interface QuestionRequest {
    type: QuestionType;
    text: string;
    required: boolean;
    scaleMin?: number | null;
    scaleMax?: number | null;
    options?: OptionRequest[];
}

export interface QuestionnaireRequest {
    title: string;
    description?: string | null;
    responseEditing: boolean;
    questions: QuestionRequest[];
}

export interface OptionResponse {
    id: string;
    position: number;
    label: string;
}

export interface QuestionResponse {
    id: string;
    position: number;
    type: QuestionType;
    text: string;
    required: boolean;
    scaleMin: number | null;
    scaleMax: number | null;
    options: OptionResponse[];
}

export interface QuestionnaireSummaryResponse {
    id: string;
    title: string;
    status: QuestionnaireStatus;
    responseEditing: boolean;
    createdAt: string;
    publishedAt: string | null;
}

export interface QuestionnaireResponse {
    id: string;
    title: string;
    description: string | null;
    status: QuestionnaireStatus;
    responseEditing: boolean;
    createdAt: string;
    publishedAt: string | null;
    questions: QuestionResponse[];
}

export interface PublicQuestionnaireResponse {
    id: string;
    title: string;
    description?: string | null;
    status: QuestionnaireStatus;
    responseEditing?: boolean;
    questions?: QuestionResponse[];
}

interface AuthenticatedRequest {
    idToken: string;
}

export const questionnaireApi = {
    list({ idToken }: AuthenticatedRequest) {
        return apiFetch<QuestionnaireSummaryResponse[]>("/api/questionnaires", {
            idToken,
        });
    },

    create(
        { idToken }: AuthenticatedRequest,
        request: QuestionnaireRequest,
    ) {
        return apiFetch<QuestionnaireResponse>("/api/questionnaires", {
            idToken,
            method: "POST",
            body: JSON.stringify(request),
        });
    },

    get(
        { idToken }: AuthenticatedRequest,
        questionnaireId: string,
    ) {
        return apiFetch<QuestionnaireResponse>(
            `/api/questionnaires/${questionnaireId}`,
            { idToken },
        );
    },

    replace(
        { idToken }: AuthenticatedRequest,
        questionnaireId: string,
        request: QuestionnaireRequest,
    ) {
        return apiFetch<QuestionnaireResponse>(
            `/api/questionnaires/${questionnaireId}`,
            {
                idToken,
                method: "PUT",
                body: JSON.stringify(request),
            },
        );
    },

    publish(
        { idToken }: AuthenticatedRequest,
        questionnaireId: string,
    ) {
        return apiFetch<QuestionnaireResponse>(
            `/api/questionnaires/${questionnaireId}/publish`,
            {
                idToken,
                method: "POST",
            },
        );
    },

    close(
        { idToken }: AuthenticatedRequest,
        questionnaireId: string,
    ) {
        return apiFetch<QuestionnaireResponse>(
            `/api/questionnaires/${questionnaireId}/close`,
            {
                idToken,
                method: "POST",
            },
        );
    },

    delete(
        { idToken }: AuthenticatedRequest,
        questionnaireId: string,
    ) {
        return apiFetch<void>(
            `/api/questionnaires/${questionnaireId}`,
            {
                idToken,
                method: "DELETE",
            },
        );
    },

    deleteMyCreatorData({ idToken }: AuthenticatedRequest) {
        return apiFetch<void>("/api/creators/me", {
            idToken,
            method: "DELETE",
        });
    },

    getPublic(questionnaireId: string) {
        return apiFetch<PublicQuestionnaireResponse>(
            `/api/public/questionnaires/${questionnaireId}`,
        );
    },
};