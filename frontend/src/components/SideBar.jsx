import React, { useEffect, useState } from 'react'
import { PanelLeft, PenSquare, Plus, MessageSquare, User, Coins, LogOut, PanelRight, PlusIcon } from "lucide-react"
import { useDispatch, useSelector } from 'react-redux'

import { getConversations } from '../features/getConversations'
import {
    addConversation,
    setConversation,
    setSelectedConversation
} from '../redux/conversationSlice'

import { createConversation } from '../features/createConversation'

const SideBar = ({ onLogout }) => {
    const [imageError, setImageError] = useState(false)
    const [collapsed, setCollapsed] = useState(false)

    const dispatch = useDispatch()

    const { conversations, selectedConversation } = useSelector(
        state => state.conversation
    )

    const { userData } = useSelector(
        state => state.user
    )

    // Support both custom avatar and Firebase photoURL
    const avatarUrl = userData?.avatar || userData?.photoURL

    // Reset image error if avatar changes
    useEffect(() => {
        setImageError(false)
    }, [avatarUrl])

    // Fetch all conversations
    useEffect(() => {
        const getConv = async () => {
            try {
                const data = await getConversations()
                dispatch(setConversation(data))
            } catch (error) {
                console.log("Error fetching conversations:", error)
            }
        }

        getConv()
    }, [dispatch])

    // Create new conversation
    const handleCreateConversation = async () => {
        try {
            const data = await createConversation()

            if (data?._id) {
                dispatch(addConversation(data))
                dispatch(setSelectedConversation(data))
            }
        } catch (error) {
            console.log("Error creating conversation:", error)
        }
    }
    if(collapsed){
        return(
            <div className='hidden lg:flex flex-col items-center w-[56px] h-screen bg-[#0d0f14] border-r border-white/[0.06] py-4 gap-1 shrink-0'>
                <button className='flex items-center justify-center w-9 h-9 rounded-xl text-slate-500 hover:text-slate-200 hover:bg-white/[0.05] transition-colors duration-150 bg-transparent border-none cursor-pointer mb-1'onClick={()=>setCollapsed(false)}>
                    <PanelRight/>
                </button>
                <button className='flex items-center justify-center w-9 h-9 rounded-xl text-slate-500 hover:text-slate-200 hover:bg-white/[0.05] transition-colors duration-150 bg-transparent border-none cursor-pointer mb-1'onClick={()=>dispatch(setSelectedConversation(null))}>
                    <PlusIcon size={17}/>
                </button>

            </div>
        )
    }

    return (
        <div className='fixed lg:static inset-y-0 left-0 z-50 w-[270px] h-screen shrink-0 bg-[#0d0f14] border-r border-white/[0.06]'>

            <div className='flex flex-col h-full'>

                {/* Header */}
                <div className='flex items-center gap-2.5 px-4 py-4 border-b border-white/[0.06]'>

                    <button
                        className='hidden lg:flex items-center justify-center w-7 h-7 rounded-lg text-slate-500 hover:text-slate-200 hover:bg-white/[0.05] transition-colors duration-150 bg-transparent border-none cursor-pointer'
                        onClick={() => setCollapsed(!collapsed)}
                    >
                        <PanelLeft size={18} />
                    </button>

                    <span className='text-[16px] font-semibold text-slate-100 tracking-tight flex-1'>
                        NexoraAI
                    </span>

                    <span className='text-[10px] font-medium text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-2 py-0.5 rounded-full tracking-wide'>
                        free
                    </span>

                    <button
                        className='flex items-center justify-center w-7 h-7 rounded-lg text-slate-500 hover:text-slate-200 hover:bg-white/[0.05] transition-colors duration-150 bg-transparent border-none cursor-pointer'
                        onClick={()=>dispatch(setSelectedConversation(null))}
                        title="New conversation"
                    >
                        <PenSquare size={14} />
                    </button>
                </div>

                {/* New Chat Button */}
                <div className='px-4 pt-7 pb-4'>
                    <button
                        className='w-full flex items-center justify-center gap-2 text-sm font-medium text-white bg-gradient-to-br from-indigo-500 to-violet-700 rounded-xl py-[10px] border-none cursor-pointer hover:opacity-80 transition-opacity duration-150'
                        onClick={()=>dispatch(setSelectedConversation(null))}
                    >
                        <Plus size={15} />
                        New Chat
                    </button>
                </div>

                {/* Recent Conversations */}
                <div className='flex-1 overflow-y-auto px-4'>

                    <div className='text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-3'>
                        Recent
                    </div>

                    {conversations.length === 0 ? (
                        <div className='flex flex-col items-center justify-center py-10 text-center'>

                            <div className='w-10 h-10 rounded-xl bg-white/[0.04] flex items-center justify-center mb-3'>
                                <MessageSquare size={18} className='text-slate-600' />
                            </div>

                            <p className='text-sm text-slate-400 font-medium'>
                                No conversations yet
                            </p>

                            <p className='text-xs text-slate-600 mt-1'>
                                Start a new chat to begin
                            </p>
                        </div>
                    ) : (
                        <div className='flex flex-col gap-1'>

                            {conversations.map((conversation) => {

                                const isActive =
                                    selectedConversation?._id === conversation?._id

                                return (
                                    <button
                                        key={conversation._id}
                                        onClick={() =>
                                            dispatch(setSelectedConversation(conversation))
                                        }
                                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left text-sm transition-colors duration-150
                                            ${isActive
                                                ? 'bg-indigo-500/10 text-indigo-400'
                                                : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.05]'
                                            }`}
                                    >

                                        <MessageSquare
                                            size={15}
                                            className={`shrink-0 ${isActive
                                                ? 'text-indigo-400'
                                                : 'text-slate-500'
                                                }`}
                                        />

                                        <span className='truncate'>
                                            {conversation.title || "New Chat"}
                                        </span>

                                    </button>
                                )
                            })}
                        </div>
                    )}
                </div>

                {/* Divider */}
                <div className='mx-2.5 h-px bg-white/[0.06]' />

                {/* User Profile */}
                <div className='px-3.5 py-3.5'>

                    {userData ? (
                        <div className='flex items-center gap-2.5 rounded-xl px-3 py-2.5 hover:bg-white/[0.05] transition-colors duration-150'>

                            {/* Avatar */}
                            <div className='relative shrink-0'>

                                {avatarUrl && !imageError ? (
                                    <img
                                        className='w-9 h-9 rounded-[10px] object-cover border-2 border-indigo-500/25'
                                        src={avatarUrl}
                                        alt="User profile"
                                        onError={() => setImageError(true)}
                                    />
                                ) : (
                                    <div className='w-9 h-9 rounded-[10px] bg-white/[0.06] flex items-center justify-center'>
                                        <User size={15} className='text-slate-400' />
                                    </div>
                                )}

                            </div>

                            {/* User Information */}
                            <div className='flex-1 min-w-0'>

                                <p className='text-[13.5px] font-semibold text-slate-100 truncate'>
                                    {userData?.name || userData?.displayName || "User"}
                                </p>

                                <p className='text-[11px] text-slate-600 mt-px'>
                                    Free Plan
                                </p>

                            </div>

                            {/* Profile Actions */}
                            <div className='flex gap-1'>

                                <button
                                    className='flex items-center justify-center w-7 h-7 rounded-[7px] border-none bg-transparent text-yellow-600 cursor-pointer hover:bg-white/[0.08] hover:text-yellow-400 transition-all duration-150'
                                    title="Credits"
                                >
                                    <Coins size={16} />
                                </button>

                                <button
                                    className='flex items-center justify-center w-7 h-7 rounded-[7px] border-none bg-transparent text-slate-400 cursor-pointer hover:bg-white/[0.08] hover:text-white transition-all duration-150'
                                    onClick={onLogout}
                                    title="Logout"
                                >
                                    <LogOut size={16} />
                                </button>

                            </div>

                        </div>
                    ) : (
                        <button className='text-slate-400 text-sm'>
                            Login
                        </button>
                    )}

                </div>
            </div>
        </div>
    )
}

export default SideBar