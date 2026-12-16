"use client";

import Link from "next/link";
import { GoogleLogin } from "@react-oauth/google";
import { useState } from "react";
import { useAuth } from "./providers";

export default function Home() {
    const { idToken, setIdToken, signOut } = useAuth();
    const [error, setError] = useState("");

    return (
        <main className="app-shell">
            <aside className="app-rail flex flex-col justify-between">
                <div className="relative z-10 max-w-md">
                    <p className="text-sm font-semibold tracking-[0.2em] uppercase text-sand">
                        Create and collect
                    </p>
                    <h1 className="mt-4 text-5xl leading-tight text-surface">
                        Questionnaire Platform
                    </h1>
                    <p className="mt-5 text-lg text-sand/90">
                        Draft, publish, and gather answers from one workspace.
                    </p>
                </div>
                <p className="relative z-10 mt-10 text-sm text-sand/80">
                    Sign in with Google to manage questionnaires or answer one shared with you.
                </p>
            </aside>

            <section className="app-content flex items-center">
                <div className="card w-full p-8 sm:p-12">
                    <p className="text-sm font-semibold tracking-wide text-teal uppercase">
                        Welcome
                    </p>
                    <h2 className="mt-2 text-3xl text-ink">
                        Sign in to continue
                    </h2>
                    <p className="mt-3 text-muted">
                        Use Google to open your dashboard or return to a questionnaire you already started.
                    </p>

                    <div className="mt-8">
                        {idToken ? (
                            <div className="flex flex-wrap gap-3">
                                <Link className="btn btn-primary" href="/dashboard">
                                    Go to Dashboard
                                </Link>
                                <button
                                    className="btn btn-ghost"
                                    onClick={signOut}
                                    type="button"
                                >
                                    Sign out
                                </button>
                            </div>
                        ) : (
                            <GoogleLogin
                                onSuccess={(response) => {
                                    if (!response.credential) {
                                        setError(
                                            "Google did not return an ID token. Please try again.",
                                        );
                                        return;
                                    }

                                    setIdToken(response.credential);
                                    setError("");
                                }}
                                onError={() =>
                                    setError("Google sign-in failed. Please try again.")
                                }
                            />
                        )}
                    </div>

                    {error && (
                        <p className="alert-error mt-6" role="alert">
                            {error}
                        </p>
                    )}
                </div>
            </section>
        </main>
    );
}
