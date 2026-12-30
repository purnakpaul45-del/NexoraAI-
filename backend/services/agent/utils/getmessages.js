import axios from "axios"

export const getmessages=async(conversationId)=>{
    try {
       const {data}=await axios.get(`${process.env.CHAT_SERVICE}/get-messages/${conversationId}`)
       return data
    } catch (error) {
        console.log(error);
        
       return null 
    }
}