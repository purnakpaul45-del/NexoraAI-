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


    // Check Firebase redirect result and existing backend session
    useEffect(() => {

        const initializeAuthentication = async () => {

            try {

                // Check whether user returned from Google redirect
                const result = await getRedirectResult(auth);

                if (result) {

                    console.log("Google Redirect Authentication Successful!");

                    const firebaseUser = result.user;

                    // Generate Firebase ID token
                    const token = await firebaseUser.getIdToken();

                    console.log("========== FIREBASE AUTHENTICATION ==========");
                    console.log("Firebase UID:", firebaseUser.uid);
                    console.log("User Email:", firebaseUser.email);
                    console.log("User Name:", firebaseUser.displayName);
                    console.log("==============================================");

                    // Store user information in Redux
                    dispatch(setUserData({
                        name: firebaseUser.displayName,
                        avatar: firebaseUser.photoURL,
                        email: firebaseUser.email
                    }));

                    // Authenticate with backend
                    const success = await handleLogin(token);

                    if (!success) {

                        await signOut(auth);

                        dispatch(setUserData(null));

                        setIsAuthenticated(false);

                    } else {

                        console.log("NexoraAI Login Successful!");

                    }

                    return;
                }


                // No redirect result: check existing backend session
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

                        setIsAuthenticated(true);

                    } else {

                        setIsAuthenticated(false);

                    }

                } catch (sessionError) {

                    console.log(
                        "No active backend session:",
                        sessionError.response?.data ||
                        sessionError.message
                    );

                    setIsAuthenticated(false);

                }

            } catch (error) {

                console.error(
                    "Google Redirect Authentication Error:",
                    error
                );

                setError(
                    error.message ||
                    "Google authentication failed. Please try again."
                );

                setIsAuthenticated(false);

            } finally {

                setCheckingAuth(false);

            }
        };


        initializeAuthentication();

    }, [dispatch]);


    // Google Login using Redirect Authentication
    const googleLogin = async () => {

        if (loading) return;

        try {

            setLoading(true);

            setError('');

            console.log("Starting Google Redirect Authentication...");

            await signInWithRedirect(
                auth,
                googleProvider
            );

            // Browser redirects to Google.
            // Firebase returns the user to NexoraAI afterward.

        } catch (error) {

            console.error(
                "Google Login Error:",
                error
            );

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

            // Logout from backend
            await logout();

        } catch (error) {

            console.error(
                "Backend Logout Error:",
                error
            );

        } finally {

            // Logout from Firebase
            try {

                await signOut(auth);

            } catch (firebaseError) {

                console.error(
                    "Firebase Logout Error:",
                    firebaseError
                );

            }

            // Clear Redux user data
            dispatch(setUserData(null));

            // Clear conversations
            dispatch(setConversation([]));

            // Clear selected conversation
            dispatch(setSelectedConversation(null));

            // Update authentication state
            setIsAuthenticated(false);

            console.log("User logged out successfully");

        }
    };


    // Loading screen while checking authentication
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
                            ? "Redirecting to Google..."
                            : "Continue With Google"
                        }

                    </button>

                </div>

            </div>

        );

    }


    // NexoraAI application after successful authentication
    return (

        <div className="h-screen bg-[#0d0f14] text-white flex overflow-hidden">

            <SideBar onLogout={handleLogout} />

            <ChatArea />

            <Artifact />

        </div>

    );

};


export default Home;