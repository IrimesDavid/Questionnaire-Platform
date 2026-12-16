import { Suspense } from "react";
import QuestionnaireResultsClient from "./QuestionnaireResultsClient";

export default function QuestionnaireResultsPage() {
    return (
        <Suspense
            fallback={
                <main className="flex min-h-screen items-center justify-center px-4">
                    <p className="text-muted">Loading results...</p>
                </main>
            }
        >
            <QuestionnaireResultsClient />
        </Suspense>
    );
}
