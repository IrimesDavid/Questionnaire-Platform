import { Suspense } from "react";
import PublicQuestionnaireClient from "./PublicQuestionnaireClient";

export default function PublicQuestionnairePage() {
    return (
        <Suspense
            fallback={
                <main className="flex min-h-screen items-center justify-center px-4">
                    <p className="text-muted">
                        Loading questionnaire...
                    </p>
                </main>
            }
        >
            <PublicQuestionnaireClient />
        </Suspense>
    );
}
