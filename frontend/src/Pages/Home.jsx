
import React, { useState, useEffect } from 'react';

import {
    signInWithRedirect,
    getRedirectResult,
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


    // Authenticate Firebase user with backend
    const handleLogin = async (token) => {

        try {

            console.log("========== BACKEND LOGIN STARTED ==========");

            const { data } = await api.post(
                "/api/auth/login",
                { token }
            );

            console.log("Backend Login Successful:", data);

            setIsAuthenticated(true);

            return true;

        } catch (error) {

            console.error("========== BACKEND LOGIN FAILED ==========");

            console.error("Status:", error.response?.status);

            console.error(
                "Response:",
                error.response?.data
            );

            console.error("Error:", error.message);

            setError(
                error.response?.data?.message ||
                "Backend authentication failed. Please try again."
            );

            return false;
        }
    };


    // Initialize authentication
    useEffect(() => {

        let mounted = true;

        const initializeAuthentication = async () => {

            try {

                console.log("========== AUTH INITIALIZATION ==========");

                // Check Firebase redirect result
                console.log("Checking Firebase redirect result...");

                const result = await getRedirectResult(auth);

                console.log("FIREBASE REDIRECT RESULT:", result);

                if (result) {

                    console.log("========== FIREBASE AUTHENTICATION SUCCESS ==========");

                    const firebaseUser = result.user;

                    console.log("Firebase UID:", firebaseUser.uid);
                    console.log("Firebase Email:", firebaseUser.email);
                    console.log("Firebase Name:", firebaseUser.displayName);

                    // Generate Firebase ID token
                    const token = await firebaseUser.getIdToken();

                    console.log("Firebase ID token generated successfully.");

                    // Store user information in Redux
                    dispatch(setUserData({
                        name: firebaseUser.displayName,
                        avatar: firebaseUser.photoURL,
                        email: firebaseUser.email
                    }));

                    // Authenticate with backend
                    const success = await handleLogin(token);

                    if (!success) {

                        console.error("Backend authentication failed.");

                        await signOut(auth);

                        dispatch(setUserData(null));

                        if (mounted) {
                            setIsAuthenticated(false);
                        }

                    } else {

                        console.log("========== NEXORAAI LOGIN SUCCESSFUL ==========");

                        if (mounted) {
                            setIsAuthenticated(true);
                        }

                    }

                    return;

                } else {

                    console.log("No Firebase redirect result found.");

                }


                // Check existing backend session
                console.log("Checking existing backend session...");

                try {

                    const { data } = await api.get('/api/me');

                    console.log("Existing Backend Session:", data);

                    const user = data?.user || data;

                    if (user) {

                        dispatch(setUserData({
                            name: user.name || user.displayName,
                            avatar: user.avatar || user.photoURL,
                            email: user.email
                        }));

                        if (mounted) {
                            setIsAuthenticated(true);
                        }

                    } else {

                        if (mounted) {
                            setIsAuthenticated(false);
                        }

                    }

                } catch (sessionError) {

                    console.error("Backend Session Check Failed:");

                    console.error(
                        "Status:",
                        sessionError.response?.status
                    );

                    console.error(
                        "Response:",
                        sessionError.response?.data
                    );

                    console.error(
                        "Message:",
                        sessionError.message
                    );

                    if (mounted) {
                        setIsAuthenticated(false);
                    }

                }

            } catch (error) {

                console.error("========== GOOGLE REDIRECT ERROR ==========");

                console.error("Error Code:", error.code);
                console.error("Error Message:", error.message);
                console.error("Full Error:", error);

                if (mounted) {

                    setError(
                        error.message ||
                        "Google authentication failed. Please try again."
                    );

                    setIsAuthenticated(false);

                }

            } finally {

                if (mounted) {
                    setCheckingAuth(false);
                }

            }

        };


        initializeAuthentication();


        return () => {
            mounted = false;
        };

    }, [dispatch]);


    // Google Login using Redirect Authentication
    const googleLogin = async () => {

        if (loading) return;

        try {

            setLoading(true);

            setError('');

            console.log("========== GOOGLE LOGIN STARTED ==========");

            console.log("Firebase Auth Domain:", auth.config.authDomain);

            await signInWithRedirect(
                auth,
                googleProvider
            );

            console.log("Redirecting to Google...");

        } catch (error) {

            console.error("========== GOOGLE LOGIN ERROR ==========");

            console.error("Error Code:", error.code);
            console.error("Error Message:", error.message);

            setError(
                error.message ||
                "Google authentication failed. Please try again."
            );

            setLoading(false);

        }

    };


    // Global Logout
    const handleLogout = async () => {

        try {

            await logout();

        } catch (error) {

            console.error(
                "Backend Logout Error:",
                error
            );

        } finally {

            try {

                await signOut(auth);

            } catch (firebaseError) {

                console.error(
                    "Firebase Logout Error:",
                    firebaseError
                );

            }

            dispatch(setUserData(null));

            dispatch(setConversation([]));

            dispatch(setSelectedConversation(null));

            setIsAuthenticated(false);

            console.log("User logged out successfully");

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
                            ? "Redirecting to Google..."
                            : "Continue With Google"
                        }

                    </button>

                </div>

            </div>

        );

    }


    // NexoraAI application
    return (

        <div className="h-screen bg-[#0d0f14] text-white flex overflow-hidden">

            <SideBar onLogout={handleLogout} />

            <ChatArea />

            <Artifact />

        </div>

    );

};


export default Home;
