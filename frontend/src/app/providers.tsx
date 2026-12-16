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
const TOKEN_STORAGE_KEY = "questionnaire-platform-id-token";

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
        setIdTokenState(window.sessionStorage.getItem(TOKEN_STORAGE_KEY));

        const handleUnauthorized = () => {
            window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
            setIdTokenState(null);
        };

        window.addEventListener("auth:unauthorized", handleUnauthorized);
        return () =>
            window.removeEventListener("auth:unauthorized", handleUnauthorized);
    }, []);

    return (
        <GoogleOAuthProvider clientId={clientId}>
            <AuthContext.Provider
                value={{
                    idToken,
                    setIdToken: (token) => {
                        window.sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
                        setIdTokenState(token);
                    },
                    signOut: () => {
                        window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
                        setIdTokenState(null);
                    },
                }}
            >
                {children}
            </AuthContext.Provider>
        </GoogleOAuthProvider>
    );
}