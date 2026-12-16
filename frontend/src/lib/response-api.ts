import { apiFetch } from "./api";
import type { QuestionType } from "./questionnaire-api";

export interface AnswerRequest {
    questionId: string;
    optionIds?: string[];
    textValue?: string | null;
    ratingValue?: number | null;
}

export interface ResponseRequest {
    answers: AnswerRequest[];
}

export interface ResponseAnswer {
    questionId: string;
    optionIds: string[];
    textValue: string | null;
    ratingValue: number | null;
}

export interface ResponseResponse {
    id: string;
    questionnaireId: string;
    submittedAt: string;
    updatedAt: string;
    answers: ResponseAnswer[];
}

export interface QuestionStatistics {
    questionId: string;
    type: QuestionType;
    textCount: number;
    optionCounts: Record<string, number>;
    ratingAverage: number | null;
    ratingDistribution: Record<string, number>;
}

export interface StatisticsResponse {
    questionnaireId: string;
    responseCount: number;
    questions: QuestionStatistics[];
}

export interface PageResponse {
    page: number;
    size: number;
    totalElements: number;
    totalPages: number;
    responses: ResponseResponse[];
}

interface AuthenticatedRequest {
    idToken: string;
}

export const responseApi = {
    mine({ idToken }: AuthenticatedRequest, questionnaireId: string) {
        return apiFetch<ResponseResponse>(
            `/api/responses/${questionnaireId}`,
            { idToken },
        );
    },

    submit(
        { idToken }: AuthenticatedRequest,
        questionnaireId: string,
        request: ResponseRequest,
    ) {
        return apiFetch<ResponseResponse>(`/api/responses/${questionnaireId}`, {
            idToken,
            method: "POST",
            body: JSON.stringify(request),
        });
    },

    edit(
        { idToken }: AuthenticatedRequest,
        questionnaireId: string,
        request: ResponseRequest,
    ) {
        return apiFetch<ResponseResponse>(`/api/responses/${questionnaireId}`, {
            idToken,
            method: "PUT",
            body: JSON.stringify(request),
        });
    },

    statistics(
        { idToken }: AuthenticatedRequest,
        questionnaireId: string,
    ) {
        return apiFetch<StatisticsResponse>(
            `/api/results/${questionnaireId}/statistics`,
            { idToken },
        );
    },

    responses(
        { idToken }: AuthenticatedRequest,
        questionnaireId: string,
        page: number,
        size: number,
    ) {
        const query = new URLSearchParams({
            page: String(page),
            size: String(size),
        });
        return apiFetch<PageResponse>(
            `/api/results/${questionnaireId}/responses?${query}`,
            { idToken },
        );
    },
};
