import redis from "../../../shared/redis/redis.js";
import { getmessages } from "../utils/getmessages.js";

const MAX_MESSAGES = 10;
const MEMORY_TTL = 24 * 60 * 60;

export const getmemory = async (conversationId) => {

    const key = `messages-${conversationId}`;

    const cached = await redis.get(key);

    if (cached) {
        return JSON.parse(cached);
    }

    const messages = await getmessages(conversationId);

    const recentMessages = messages.slice(-MAX_MESSAGES);

    await redis.set(
        key,
        JSON.stringify(recentMessages),
        "EX",
        MEMORY_TTL
    );

    return recentMessages;
};


export const addMessages = async (conversationId, role, content) => {

    const key = `messages-${conversationId}`;

    const rawMessages = await redis.get(key);

    const messages = rawMessages
        ? JSON.parse(rawMessages)
        : [];

    messages.push({
        role,
        content: String(content)
    });

    // Keep only the latest 10 messages

    const recentMessages = messages.slice(-MAX_MESSAGES);

    await redis.set(
        key,
        JSON.stringify(recentMessages),
        "EX",
        MEMORY_TTL
    );

    return recentMessages;
};