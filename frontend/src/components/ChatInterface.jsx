import React, { useState, useRef, useEffect } from "react";
import axios from "axios";
import { API_BASE } from "../config";

export default function ChatInterface() {
  const [prompt, setPrompt] = useState("");
  const [messages, setMessages] = useState([]);
  const [isQuerying, setIsQuerying] = useState(false);
  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isQuerying]);

  const handleSend = async (e) => {
    e.preventDefault();
    const query = prompt.trim();
    if (!query) return;

    setMessages((prev) => [...prev, { role: "user", text: query }]);
    setPrompt("");
    setIsQuerying(true);

    try {
      // FIXED: Used backticks (`) instead of double quotes (")
      const res = await axios.post(`${API_BASE}/chat`, {
        prompt: query,
      });
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: res.data.answer,
          latency: res.data.latency_ms,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: "An error occurred while connecting to the LLM agent.",
        },
      ]);
    } finally {
      setIsQuerying(false);
    }
  };

  return (
    <section
      style={{
        background: "#ffffff",
        border: "1px solid #e7e5e4",
        borderRadius: "16px",
        padding: "24px",
        marginBottom: "24px",
        boxShadow: "0 2px 8px rgba(0, 0, 0, 0.02)",
      }}
    >
      <div style={{ marginBottom: "16px" }}>
        <h2
          style={{
            fontSize: "16px",
            fontWeight: "700",
            color: "#1c1917",
            margin: 0,
          }}
        >
          4. Conversational Text-to-SQL Agent
        </h2>
        <span style={{ fontSize: "13px", color: "#78716c" }}>
          Ask analytical questions across the merged dataset in natural language
        </span>
      </div>

      <div
        style={{
          height: "280px",
          overflowY: "auto",
          border: "1px solid #e7e5e4",
          borderRadius: "12px",
          padding: "16px",
          background: "#fafaf9",
          display: "flex",
          flexDirection: "column",
          gap: "12px",
          marginBottom: "14px",
        }}
      >
        {messages.length === 0 ? (
          <div
            style={{
              textAlign: "center",
              margin: "auto",
              color: "#a8a29e",
              fontSize: "13px",
            }}
          >
            <p
              style={{
                margin: "0 0 4px 0",
                color: "#78716c",
                fontWeight: "600",
              }}
            >
              Query Engine Ready
            </p>
            <p style={{ margin: 0 }}>
              Try: <em>"Which department has the highest average tenure?"</em>
            </p>
          </div>
        ) : (
          messages.map((msg, index) => (
            <div
              key={index}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: msg.role === "user" ? "flex-end" : "flex-start",
              }}
            >
              <div
                style={{
                  maxWidth: "75%",
                  padding: "10px 14px",
                  borderRadius:
                    msg.role === "user"
                      ? "14px 14px 2px 14px"
                      : "14px 14px 14px 2px",
                  background: msg.role === "user" ? "#292524" : "#ffffff",
                  color: msg.role === "user" ? "#fafaf9" : "#1c1917",
                  fontSize: "14px",
                  lineHeight: "1.5",
                  border:
                    msg.role === "assistant" ? "1px solid #e7e5e4" : "none",
                  boxShadow: "0 1px 3px rgba(0, 0, 0, 0.05)",
                }}
              >
                {msg.text}
              </div>
              {msg.latency && (
                <span
                  style={{
                    fontSize: "11px",
                    color: "#78716c",
                    marginTop: "3px",
                  }}
                >
                  ⚡ {msg.latency} ms
                </span>
              )}
            </div>
          ))
        )}

        {isQuerying && (
          <div
            style={{ color: "#b45309", fontSize: "13px", fontWeight: "600" }}
          >
            Generating SQL & querying SQLite...
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      <form onSubmit={handleSend} style={{ display: "flex", gap: "10px" }}>
        <input
          style={{
            flexGrow: 1,
            padding: "10px 16px",
            borderRadius: "10px",
            border: "1px solid #d6d3d1",
            background: "#ffffff",
            color: "#1c1917",
            fontSize: "14px",
            outline: "none",
          }}
          placeholder="Ask a question about the unified data..."
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
        />
        <button
          type="submit"
          disabled={isQuerying}
          style={{
            padding: "10px 22px",
            background: isQuerying ? "#78716c" : "#292524",
            color: "#fafaf9",
            border: "none",
            borderRadius: "10px",
            fontWeight: "700",
            fontSize: "14px",
            cursor: isQuerying ? "not-allowed" : "pointer",
          }}
        >
          Send
        </button>
      </form>
    </section>
  );
}
