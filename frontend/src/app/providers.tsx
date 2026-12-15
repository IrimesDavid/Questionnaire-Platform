"use client";

import {
    createContext,
    useContext,
    useEffect,
    useState,
    type ReactNode,
} from "react";
import { GoogleOAuthProvider } from "@react-oauth/google";

type AuthContextValue = {
    idToken: string | null;
    setIdToken: (token: string) => void;
    signOut: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth() {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error("useAuth must be used within Providers");
    }

    return context;
}

export function Providers({ children }: { children: ReactNode }) {
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

    if (!clientId) {
        throw new Error("NEXT_PUBLIC_GOOGLE_CLIENT_ID is not configured");
    }

    const [idToken, setIdTokenState] = useState<string | null>(null);

    useEffect(() => {
        const handleUnauthorized = () => setIdTokenState(null);

        window.addEventListener("auth:unauthorized", handleUnauthorized);
        return () =>
            window.removeEventListener("auth:unauthorized", handleUnauthorized);
    }, []);

    return (
        <GoogleOAuthProvider clientId={clientId}>
            <AuthContext.Provider
                value={{
                    idToken,
                    setIdToken: (token) => setIdTokenState(token),
                    signOut: () => setIdTokenState(null),
                }}
            >
                {children}
            </AuthContext.Provider>
        </GoogleOAuthProvider>
    );
}