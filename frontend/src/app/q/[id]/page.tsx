import { Suspense } from "react";
import PublicQuestionnaireClient from "./PublicQuestionnaireClient";

export default function PublicQuestionnairePage() {
    return (
        <Suspense
            fallback={
                <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
                    <p className="text-slate-600">
                        Loading questionnaire...
                    </p>
                </main>
            }
        >
            <PublicQuestionnaireClient />
        </Suspense>
    );
}
