type ApiOptions = RequestInit & {
    idToken?: string;
};

export class ApiError extends Error {
    constructor(
        public readonly status: number,
        public readonly code: string,
        message: string,
    ) {
        super(message);
    }
}

export async function apiFetch<T>(
    path: string,
    options: ApiOptions = {},
): Promise<T> {
    const {
        idToken,
        headers: providedHeaders,
        ...requestOptions
    } = options;

    const headers = new Headers(providedHeaders);
    headers.set("Accept", "application/json");

    if (requestOptions.body && !headers.has("Content-Type")) {
        headers.set("Content-Type", "application/json");
    }

    if (idToken) {
        headers.set("Authorization", `Bearer ${idToken}`);
    }

    const response = await fetch(path, {
        ...requestOptions,
        headers,
    });

    if (response.status === 401) {
        window.dispatchEvent(new Event("auth:unauthorized"));
    }

    if (!response.ok) {
        const body = await response.json().catch(() => null);

        throw new ApiError(
            response.status,
            body?.code ?? "REQUEST_FAILED",
            body?.message ?? `Request failed with status ${response.status}`,
        );
    }

    if (response.status === 204) {
        return undefined as T;
    }

    return response.json() as Promise<T>;
}