"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { ArrowUp, MessageCircle, RotateCcw, X } from "lucide-react";
import { SITE } from "@/constants/site";
import "./chat.css";

// The chatbot backend (devmark-chatbot). Only a public URL: the AI key stays on that server.
const API_URL = (process.env.NEXT_PUBLIC_CHAT_API_URL ?? "http://localhost:8000").replace(/\/$/, "");
const STORAGE_KEY = "devmark-chat";
const MAX_LENGTH = 2000;

const GREETING =
  "Hi! I'm DevMark's assistant. Ask me about our services, or tell me about your project and I'll help you get a quote.";
const SUGGESTIONS = [
  "What services do you offer?",
  "I need a website for my business",
  "Can I get a quote?",
  "I'd like to talk to a person",
];
const OFFLINE = `Sorry, I can't connect right now. Please call ${SITE.phone} or email ${SITE.email}.`;
const TOOL_NOTES: Record<string, string> = {
  search_knowledge: "Checking our info...",
  capture_lead: "Saving your details...",
  handoff_to_human: "Passing this to the team...",
};

type Message = { role: "user" | "bot"; text: string; error?: boolean };
type Status = "idle" | "waiting" | "streaming";

/** Reads a Server-Sent Events response body: yields one {event, data} per message. */
async function* readEvents(response: Response) {
  const reader = response.body!.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  while (true) {
    const { value, done } = await reader.read();
    if (done) return;
    buffer = (buffer + value).replace(/\r\n?/g, "\n");
    let end;
    while ((end = buffer.indexOf("\n\n")) !== -1) {
      const block = buffer.slice(0, end);
      buffer = buffer.slice(end + 2);
      let event = "message";
      const data: string[] = [];
      for (const line of block.split("\n")) {
        if (line.startsWith("event:")) event = line.slice(6).trim();
        else if (line.startsWith("data:")) data.push(line.slice(5).replace(/^ /, ""));
      }
      if (data.length) yield { event, data: JSON.parse(data.join("\n")) };
    }
  }
}

// URLs, emails and Nepali phone numbers in bot replies become links
const LINK_PATTERN = /(https?:\/\/[^\s<>]+[^\s<>.,!?)]|[\w.+-]+@[\w-]+(?:\.[\w-]+)+|\+977[\d\s-]{8,14}\d)/g;

function Linkified({ text }: { text: string }) {
  return text.split(LINK_PATTERN).map((part, index) => {
    if (index % 2 === 0) return part;
    if (part.startsWith("http")) {
      return <a key={index} href={part} target="_blank" rel="noopener noreferrer">{part}</a>;
    }
    const href = part.includes("@") ? `mailto:${part}` : `tel:${part.replace(/[\s-]/g, "")}`;
    return <a key={index} href={href}>{part}</a>;
  });
}

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [toolNote, setToolNote] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const loadedRef = useRef(false);
  const freshRef = useRef(true);

  useEffect(() => () => abortRef.current?.abort(), []);

  // Keep the conversation across reloads in this tab: restored on first open, saved after each reply
  const toggle = () => {
    if (!loadedRef.current) {
      loadedRef.current = true;
      try {
        const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "null");
        if (saved) {
          setMessages(saved.messages ?? []);
          setSessionId(saved.sessionId ?? null);
        }
      } catch {}
    }
    setOpen((value) => !value);
  };

  useEffect(() => {
    if (!loadedRef.current || status !== "idle") return;
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ messages, sessionId }));
    } catch {}
  }, [messages, sessionId, status]);

  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages, status, toolNote, open]);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const closeOnEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [open]);

  // Text streams into the current bot bubble; a new turn or a tool call starts a new one
  const addBotText = (text: string, error = false) => {
    const fresh = freshRef.current || error;
    freshRef.current = error;
    setMessages((current) => {
      const last = current[current.length - 1];
      if (!fresh && last?.role === "bot" && !last.error) {
        return [...current.slice(0, -1), { ...last, text: last.text + text }];
      }
      return [...current, { role: "bot", text, error }];
    });
  };

  const send = async (raw: string) => {
    const text = raw.trim().slice(0, MAX_LENGTH);
    if (!text || status !== "idle") return;

    setInput("");
    setMessages((current) => [...current, { role: "user", text }]);
    setStatus("waiting");
    setToolNote("");
    freshRef.current = true;
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await fetch(`${API_URL}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, session_id: sessionId }),
        signal: controller.signal,
      });
      if (!response.ok || !response.body) throw new Error(`HTTP ${response.status}`);

      for await (const { event, data } of readEvents(response)) {
        if (event === "session") setSessionId(data.session_id);
        else if (event === "text") {
          setToolNote("");
          setStatus("streaming");
          addBotText(data.text);
        } else if (event === "tool") {
          freshRef.current = true;
          setStatus("waiting");
          setToolNote(TOOL_NOTES[data.tool] ?? "Working on it...");
        }
        else if (event === "error") addBotText(data.error, true);
        else if (event === "done") break;
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        console.error("Chat request failed", error);
        addBotText(OFFLINE, true);
      }
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        setStatus("idle");
        setToolNote("");
      }
    }
  };

  const restart = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setMessages([]);
    setSessionId(null);
    setStatus("idle");
    setToolNote("");
    inputRef.current?.focus();
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    send(input);
  };

  const sendOnEnter = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      send(input);
    }
  };

  const busy = status !== "idle";

  return (
    <div className="chatbot">
      {open && (
        <section className="chatbot__panel" role="dialog" aria-label="Chat with DevMark">
          <header className="chatbot__header">
            <div>
              <strong>DevMark Assistant</strong>
              <span className="chatbot__status"><i /> Usually replies instantly</span>
            </div>
            <div className="chatbot__header-actions">
              <button type="button" onClick={restart} aria-label="Start a new chat" title="New chat" disabled={!messages.length}>
                <RotateCcw size={17} />
              </button>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close chat" title="Close">
                <X size={19} />
              </button>
            </div>
          </header>

          <div ref={listRef} className="chatbot__messages" data-lenis-prevent aria-live="polite">
            <p className="chatbot__bubble chatbot__bubble--bot">{GREETING}</p>
            {!messages.length && (
              <div className="chatbot__suggestions">
                {SUGGESTIONS.map((suggestion) => (
                  <button key={suggestion} type="button" onClick={() => send(suggestion)}>
                    {suggestion}
                  </button>
                ))}
              </div>
            )}
            {messages.map((message, index) => (
              <p
                key={index}
                className={`chatbot__bubble chatbot__bubble--${message.role}${message.error ? " chatbot__bubble--error" : ""}`}
              >
                {message.role === "bot" ? <Linkified text={message.text} /> : message.text}
              </p>
            ))}
            {status === "waiting" && (
              <div className="chatbot__typing" aria-label="Assistant is typing">
                <i /><i /><i />
                {toolNote && <span>{toolNote}</span>}
              </div>
            )}
          </div>

          <form className="chatbot__form" onSubmit={submit}>
            <textarea
              ref={inputRef}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={sendOnEnter}
              placeholder="Type your message..."
              aria-label="Your message"
              rows={1}
              maxLength={MAX_LENGTH}
            />
            <button type="submit" aria-label="Send" disabled={busy || !input.trim()}>
              <ArrowUp size={19} />
            </button>
          </form>
          <p className="chatbot__note">AI assistant. It can make mistakes, so the team confirms quotes.</p>
        </section>
      )}

      <button
        type="button"
        className="chatbot__launcher"
        onClick={toggle}
        aria-label={open ? "Close chat" : "Chat with us"}
        aria-expanded={open}
      >
        {open ? <X size={24} /> : <MessageCircle size={24} />}
      </button>
    </div>
  );
}
