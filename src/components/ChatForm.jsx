import React, { useRef } from 'react';

const ChatForm = ({ chatHistory, setChatHistory, generateBotResponse }) => {
    const inputRef = useRef();

    const handleFormSubmit = (e) => {
        e.preventDefault();
        const userMessage = inputRef.current.value.trim();
        if (!userMessage) return;
        inputRef.current.value = "";

        // Add user message
        setChatHistory((history) => [
            ...history,
            { role: "user", text: userMessage }
        ]);

        // Add "Thinking..." and trigger bot response
        setTimeout(() => {
            setChatHistory((history) => [
                ...history,
                { role: "model", text: "Thinking..." }
            ]);

            generateBotResponse([
                ...chatHistory,
                { role: "user", text: userMessage }
            ]);
        }, 600);
    };

    return (
        <form action="#" className="chat-form" onSubmit={handleFormSubmit}>
            <input
                ref={inputRef}
                type="text"
                placeholder="Message..."
                className="message-input"
                required
            />
            <button type="submit" className="material-symbols-outlined">
                arrow_upward
            </button>
        </form>
    );
};

export default ChatForm;
