import React, { useState, useEffect } from 'react';
import { signInWithPopup, signOut } from 'firebase/auth';
import { useDispatch } from 'react-redux';

import { auth, googleProvider } from '../../utils/firebase';
import api from '../../utils/axios';

import { setUserData } from '../redux/userSlice';
import {
    setConversation,
    setSelectedConversation
} from '../redux/conversationSlice';

import logout from '../features/logout';

import { FcGoogle } from "react-icons/fc";

import SideBar from '../components/SideBar';
import ChatArea from '../components/ChatArea';
import Artifact from '../components/Artifact';

const Home = () => {
    const [loading, setLoading] = useState(false);
    const [checkingAuth, setCheckingAuth] = useState(true);
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [error, setError] = useState('');

    const dispatch = useDispatch();

    // Check existing backend session when application loads
    useEffect(() => {
        const checkAuth = async () => {
            try {
                const { data } = await api.get('/api/me');

                console.log("Existing Session:", data);

                // Extract user information from backend response
                const user = data?.user || data;

                if (user) {
                    dispatch(setUserData({
                        name: user.name || user.displayName,
                        avatar: user.avatar || user.photoURL,
                        email: user.email
                    }));
                }

                setIsAuthenticated(true);

            } catch (error) {
                console.log(
                    "No active backend session:",
                    error.response?.data || error.message
                );

                setIsAuthenticated(false);

            } finally {
                setCheckingAuth(false);
            }
        };

        checkAuth();
    }, [dispatch]);

    // Send Firebase token to backend
    const handleLogin = async (token) => {
        try {
            const { data } = await api.post(
                "/api/auth/login",
                { token }
            );

            console.log("========== BACKEND RESPONSE ==========");
            console.log("Backend Response:", data);
            console.log("======================================");

            setIsAuthenticated(true);

            return true;

        } catch (error) {
            console.error(
                "Backend Login Error:",
                error.response?.data || error.message
            );

            setError(
                error.response?.data?.message ||
                "Backend authentication failed. Please try again."
            );

            return false;
        }
    };

    // Google Login
    const googleLogin = async () => {
        if (loading) return;

        try {
            setLoading(true);
            setError('');

            // Google authentication
            const result = await signInWithPopup(
                auth,
                googleProvider
            );

            const firebaseUser = result.user;

            // Generate Firebase ID token
            const token = await firebaseUser.getIdToken();

            // Store user information in Redux
            dispatch(setUserData({
                name: firebaseUser.displayName,
                avatar: firebaseUser.photoURL,
                email: firebaseUser.email
            }));

            // Display Firebase information
            console.log("========== FIREBASE AUTHENTICATION ==========");
            console.log("Firebase UID:", firebaseUser.uid);
            console.log("User Email:", firebaseUser.email);
            console.log("User Name:", firebaseUser.displayName);
            console.log("User Photo:", firebaseUser.photoURL);
            console.log("==============================================");

            // Authenticate with backend
            const success = await handleLogin(token);

            if (success) {
                console.log("NexoraAI Login Successful!");
            } else {
                // If backend login fails, clear Firebase login and Redux user
                await signOut(auth);
                dispatch(setUserData(null));
            }

        } catch (error) {
            console.error("Google Login Error:", error);

            setError(
                error.message ||
                "Google authentication failed. Please try again."
            );

        } finally {
            setLoading(false);
        }
    };

    // Global Logout
    const handleLogout = async () => {
        try {
            // Logout from backend
            await logout();

        } catch (error) {
            console.error("Backend Logout Error:", error);

        } finally {
            // Logout from Firebase
            try {
                await signOut(auth);
            } catch (firebaseError) {
                console.error("Firebase Logout Error:", firebaseError);
            }

            // Clear Redux user data
            dispatch(setUserData(null));

            // Clear conversations
            dispatch(setConversation([]));

            // Clear selected conversation
            dispatch(setSelectedConversation(null));

            // Update application authentication state
            setIsAuthenticated(false);

            console.log("User logged out successfully");
        }
    };

    // Show loading while checking existing session
    if (checkingAuth) {
        return (
            <div className="h-screen bg-[#0d0f14] text-white flex items-center justify-center">
                <p className="text-slate-400 text-sm">
                    Loading NexoraAI...
                </p>
            </div>
        );
    }

    // Show login screen if user is not authenticated
    if (!isAuthenticated) {
        return (
            <div className="h-screen bg-[#0d0f14] text-white flex items-center justify-center">

                <div className="w-[340px] bg-[#13151c] border border-white/[0.08] rounded-2xl p-7 flex flex-col gap-5">

                    <div className="flex flex-col gap-1">

                        <h2 className="text-[17px] font-semibold text-slate-100 tracking-tight">
                            Welcome to NexoraAI
                        </h2>

                        <p className="text-[13px] text-slate-500">
                            Please login to continue with this app.
                        </p>

                    </div>

                    {error && (
                        <p className="text-sm text-red-400">
                            {error}
                        </p>
                    )}

                    <button
                        className="w-full flex items-center justify-center gap-3 py-[11px] rounded-xl text-sm font-medium text-black/90 bg-white hover:bg-gray-200 transition-all duration-150 cursor-pointer disabled:opacity-50"
                        onClick={googleLogin}
                        disabled={loading}
                    >
                        <FcGoogle size={18} />

                        {loading
                            ? "Signing in..."
                            : "Continue With Google"
                        }

                    </button>

                </div>

            </div>
        );
    }

    // Show NexoraAI portal after successful authentication
    return (
        <div className="h-screen bg-[#0d0f14] text-white flex overflow-hidden">

            <SideBar onLogout={handleLogout} />

            <ChatArea />

            <Artifact />

        </div>
    );
};

export default Home;