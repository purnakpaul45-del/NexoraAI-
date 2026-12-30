import React, { useEffect } from 'react'
import Navbar from './Navbar'
import MessageList from './MessageList'
import ChatInput from './ChatInput'

import { useDispatch, useSelector } from 'react-redux'

import getmessages from '../features/getmessages'
import { setArtifacts, setMessages } from '../redux/messageSlice'

const ChatArea = () => {

    const { selectedConversation } = useSelector(
        state => state.conversation
    )

    const dispatch = useDispatch()

    useEffect(() => {

        const getmsg = async () => {

            if (!selectedConversation?._id) {
                dispatch(setMessages([]))
                dispatch(setArtifacts([]))
                return
            }

            try {

                const data = await getmessages(
                    selectedConversation._id
                )

                // Validate response
                const messages = Array.isArray(data) ? data : []

                dispatch(setMessages(messages))

                // Find latest message containing artifacts
                const latestArtifactMessage = [...messages]
                    .reverse()
                    .find(msg =>
                        Array.isArray(msg.artifacts) &&
                        msg.artifacts.length > 0
                    )

                dispatch(
                    setArtifacts(
                        latestArtifactMessage?.artifacts || []
                    )
                )

            } catch (error) {

                console.error("GET MESSAGES ERROR:", error)

                dispatch(setMessages([]))
                dispatch(setArtifacts([]))
            }
        }

        getmsg()

    }, [selectedConversation, dispatch])

    return (
        <div className='flex-1 flex flex-col'>
            <Navbar />
            <MessageList />
            <ChatInput />
        </div>
    )
}

export default ChatArea