"use client";

import Link from "next/link";
import { GoogleLogin } from "@react-oauth/google";
import { useState } from "react";
import { useAuth } from "./providers";

export default function Home() {
    const { idToken, setIdToken, signOut } = useAuth();
    const [error, setError] = useState("");

    return (
        <main className="mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center gap-6 px-6 text-center">
            <h1 className="text-4xl font-bold">Questionnaire Platform</h1>
            <p className="text-gray-600">
                Sign in with Google to continue to your dashboard.
            </p>

            {idToken ? (
                <div className="flex items-center gap-4">
                    <Link
                        className="rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
                        href="/dashboard"
                    >
                        Go to Dashboard
                    </Link>
                    <button
                        className="rounded border px-4 py-2 hover:bg-gray-100"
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
                            setError("Google did not return an ID token. Please try again.");
                            return;
                        }

                        setIdToken(response.credential);
                        setError("");
                    }}
                    onError={() => setError("Google sign-in failed. Please try again.")}
                />
            )}

            {error && <p className="text-red-600">{error}</p>}
        </main>
    );
}