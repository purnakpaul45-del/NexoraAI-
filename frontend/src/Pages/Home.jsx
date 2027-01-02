import React, { useState, useEffect } from 'react';

import {
    signInWithPopup,
    signOut
} from 'firebase/auth';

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


    // Backend authentication
    const handleLogin = async (token) => {

        try {

            console.log("========== BACKEND LOGIN STARTED ==========");

            const { data } = await api.post(
                "/api/auth/login",
                { token }
            );

            console.log("Backend Login Successful:", data);

            return data;

        } catch (error) {

            console.error("BACKEND LOGIN FAILED");

            console.error("Status:", error.response?.status);
            console.error("Response:", error.response?.data);

            setError(
                error.response?.data?.message ||
                "Backend authentication failed."
            );

            return null;
        }
    };


    // Check existing session
    useEffect(() => {

        let mounted = true;

        const checkSession = async () => {

            try {

                console.log("Checking existing backend session...");

                const { data } = await api.get("/api/me");

                console.log("Existing session:", data);

                const user = data?.user || data;

                if (user?.email) {

                    dispatch(setUserData({
                        name: user.name || user.displayName,
                        avatar: user.avatar || user.photoURL,
                        email: user.email
                    }));

                    if (mounted) {
                        setIsAuthenticated(true);
                    }

                }

            } catch (error) {

                console.log(
                    "No existing backend session:",
                    error.response?.data
                );

                if (mounted) {
                    setIsAuthenticated(false);
                }

            } finally {

                if (mounted) {
                    setCheckingAuth(false);
                }

            }

        };

        checkSession();

        return () => {
            mounted = false;
        };

    }, [dispatch]);


    // Google Login using Popup
    const googleLogin = async () => {

        if (loading) return;

        try {

            setLoading(true);
            setError('');

            console.log("========== GOOGLE LOGIN STARTED ==========");

            // Step 1: Firebase Google authentication
            const result = await signInWithPopup(
                auth,
                googleProvider
            );

            console.log("Firebase authentication successful");

            const firebaseUser = result.user;

            console.log("Firebase UID:", firebaseUser.uid);
            console.log("Firebase Email:", firebaseUser.email);

            // Step 2: Generate Firebase ID token
            const token = await firebaseUser.getIdToken();

            console.log("Firebase ID token generated");

            // Step 3: Update Redux user
            dispatch(setUserData({
                name: firebaseUser.displayName,
                avatar: firebaseUser.photoURL,
                email: firebaseUser.email
            }));

            // Step 4: Authenticate with backend
            const data = await handleLogin(token);

            if (!data) {

                await signOut(auth);

                dispatch(setUserData(null));

                setIsAuthenticated(false);

                return;

            }

            // Step 5: Login successful
            console.log("========== NEXORAAI LOGIN SUCCESSFUL ==========");

            setIsAuthenticated(true);

        } catch (error) {

            console.error("========== GOOGLE LOGIN ERROR ==========");

            console.error("Error Code:", error.code);
            console.error("Error Message:", error.message);

            setError(
                error.message ||
                "Google authentication failed."
            );

        } finally {

            setLoading(false);

        }

    };


    // Logout
    const handleLogout = async () => {

        try {

            await logout();

        } catch (error) {

            console.error("Logout error:", error);

        } finally {

            try {

                await signOut(auth);

            } catch (error) {

                console.error("Firebase logout error:", error);

            }

            dispatch(setUserData(null));

            dispatch(setConversation([]));

            dispatch(setSelectedConversation(null));

            setIsAuthenticated(false);

        }

    };


    // Loading screen
    if (checkingAuth) {

        return (

            <div className="h-screen bg-[#0d0f14] text-white flex items-center justify-center">

                <p className="text-slate-400 text-sm">
                    Loading NexoraAI...
                </p>

            </div>

        );

    }


    // Login screen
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

                        <p className="text-sm text-red-400 break-words">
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


    // Dashboard
    return (

        <div className="h-screen bg-[#0d0f14] text-white flex overflow-hidden">

            <SideBar onLogout={handleLogout} />

            <ChatArea />

            <Artifact />

        </div>

    );

};

export default Home;