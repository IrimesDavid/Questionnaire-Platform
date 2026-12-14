"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../providers";

export default function Dashboard() {
    const { idToken, signOut } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (!idToken) {
            router.replace("/");
        }
    }, [idToken, router]);

    if (!idToken) {
        return null;
    }

    return (
        <main className="mx-auto flex min-h-screen max-w-3xl flex-col gap-6 px-6 py-12">
            <div className="flex items-center justify-between">
                <h1 className="text-3xl font-bold">Dashboard</h1>
                <button
                    className="rounded border px-4 py-2 hover:bg-gray-100"
                    onClick={signOut}
                    type="button"
                >
                    Sign out
                </button>
            </div>

            <p className="text-gray-600">
                Your questionnaires will appear here. This page is intentionally empty
                for now.
            </p>
        </main>
    );
}