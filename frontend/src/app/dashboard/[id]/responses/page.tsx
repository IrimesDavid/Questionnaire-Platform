import { Suspense } from "react";
import IndividualResponsesClient from "./IndividualResponsesClient";

export default function IndividualResponsesPage() {
    return (
        <Suspense
            fallback={
                <main className="flex min-h-screen items-center justify-center px-4">
                    <p className="text-muted">Loading responses...</p>
                </main>
            }
        >
            <IndividualResponsesClient />
        </Suspense>
    );
}
