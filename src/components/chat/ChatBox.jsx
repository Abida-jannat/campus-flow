"use client";

import { useEffect, useRef, useState } from "react";
import { getSocket } from "@/lib/socket-client";

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000").replace(/\/$/, "");

function extractArray(payload, keys = []) {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== "object") return [];

  for (const key of keys) {
    if (Array.isArray(payload[key])) return payload[key];
  }

  if (payload.data && typeof payload.data === "object") {
    if (Array.isArray(payload.data)) return payload.data;
    for (const key of keys) {
      if (Array.isArray(payload.data[key])) return payload.data[key];
    }
  }

  return [];
}

function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function ChatBox({ currentUser }) {
  const [contacts, setContacts] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [activeConv, setActiveConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [search, setSearch] = useState("");
  const [typingUser, setTypingUser] = useState("");
  const [deletingId, setDeletingId] = useState(null);
  const [clearingChat, setClearingChat] = useState(false);
  const autoOpenedRef = useRef(false);
  const bottomRef = useRef(null);

  const userEmail = (currentUser?.email || "").trim().toLowerCase();

  function makeHeaders() {
    return {
      "Content-Type": "application/json",
      "x-user-email": userEmail,
    };
  }

  async function openConversationWith(peerEmail) {
    if (!peerEmail || !userEmail) return;
    const reqHeaders = makeHeaders();

    const res = await fetch(`${API_BASE}/chat/conversations`, {
      method: "POST",
      headers: reqHeaders,
      body: JSON.stringify({ peerEmail }),
    }).then((r) => r.json());

    const conv = res?.data?.conversation || res?.conversation || res?.data || res;
    if (!conv?.roomId) return;

    setActiveConv(conv);
    setTypingUser("");
    setConversations((prev) =>
      prev.some((c) => c.roomId === conv.roomId) ? prev : [conv, ...prev]
    );

    const socket = getSocket(userEmail);
    socket.emit("chat:join", conv.roomId);

    const hist = await fetch(`${API_BASE}/chat/messages/${encodeURIComponent(conv.roomId)}`, {
      headers: reqHeaders,
    }).then((r) => r.json());
    setMessages(extractArray(hist, ["messages"]));
  }

  useEffect(() => {
    if (!userEmail) return;
    let active = true;

    const reqHeaders = {
      "Content-Type": "application/json",
      "x-user-email": userEmail,
    };

    Promise.all([
      fetch(`${API_BASE}/chat/contacts`, { headers: reqHeaders }).then((r) => r.json()),
      fetch(`${API_BASE}/chat/conversations`, { headers: reqHeaders }).then((r) => r.json()),
    ])
      .then(async ([cRes, convRes]) => {
        if (!active) return;
        const loadedContacts = extractArray(cRes, ["contacts", "users"]);
        const loadedConvs = extractArray(convRes, ["conversations"]);
        setContacts(loadedContacts);
        setConversations(loadedConvs);

        if (!autoOpenedRef.current) {
          let firstPeerEmail = "";

          if (loadedConvs.length > 0) {
            const firstPeer = loadedConvs[0]?.participants?.find(
              (p) => (p.email || "").trim().toLowerCase() !== userEmail
            );
            firstPeerEmail = firstPeer?.email || "";
          }

          if (!firstPeerEmail && loadedContacts.length > 0) {
            firstPeerEmail = loadedContacts[0]?.email || "";
          }

          if (firstPeerEmail) {
            autoOpenedRef.current = true;
            const res = await fetch(`${API_BASE}/chat/conversations`, {
              method: "POST",
              headers: reqHeaders,
              body: JSON.stringify({ peerEmail: firstPeerEmail }),
            }).then((r) => r.json());

            if (!active) return;
            const conv = res?.data?.conversation || res?.conversation || res?.data || res;
            if (!conv?.roomId) return;

            setActiveConv(conv);
            setTypingUser("");
            setConversations((prev) =>
              prev.some((c) => c.roomId === conv.roomId) ? prev : [conv, ...prev]
            );

            const socket = getSocket(userEmail);
            socket.emit("chat:join", conv.roomId);

            const hist = await fetch(
              `${API_BASE}/chat/messages/${encodeURIComponent(conv.roomId)}`,
              { headers: reqHeaders }
            ).then((r) => r.json());

            if (active) {
              setMessages(extractArray(hist, ["messages"]));
            }
          }
        }
      })
      .catch((err) => {
        console.error("Failed to load chat contacts/conversations:", err);
      });

    return () => {
      active = false;
    };
  }, [userEmail]);

  useEffect(() => {
    if (!userEmail) return;
    const socket = getSocket(userEmail);

    const onNewMessage = (msg) => {
      if (!msg) return;
      setMessages((prev) => {
        if (activeConv?.roomId && msg.roomId !== activeConv.roomId) return prev;
        return prev.some((m) => m._id && msg._id && String(m._id) === String(msg._id))
          ? prev
          : [...prev, msg];
      });

      setConversations((prev) =>
        prev.map((c) =>
          c.roomId === msg.roomId
            ? { ...c, lastMessage: msg.text, lastMessageAt: msg.createdAt }
            : c
        )
      );
    };

    const onDeleteMessage = ({ messageId, roomId }) => {
      if (!messageId) return;
      if (!activeConv?.roomId || activeConv.roomId === roomId) {
        setMessages((prev) => prev.filter((m) => String(m._id) !== String(messageId)));
      }
    };

    const onTyping = ({ roomId, email, name, isTyping }) => {
      if (activeConv?.roomId === roomId && (email || "").toLowerCase() !== userEmail) {
        setTypingUser(isTyping ? `${name} is typing...` : "");
      }
    };

    socket.on("chat:new_message", onNewMessage);
    socket.on("chat:delete_message", onDeleteMessage);
    socket.on("chat:typing", onTyping);

    return () => {
      socket.off("chat:new_message", onNewMessage);
      socket.off("chat:delete_message", onDeleteMessage);
      socket.off("chat:typing", onTyping);
    };
  }, [userEmail, activeConv?.roomId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function handleDeleteMessage(messageId) {
    if (!messageId || !activeConv) return;
    setDeletingId(String(messageId));

    try {
      const res = await fetch(`${API_BASE}/chat/messages/${encodeURIComponent(messageId)}`, {
        method: "DELETE",
        headers: makeHeaders(),
      }).then((r) => r.json());

      if (res?.ok !== false) {
        setMessages((prev) => prev.filter((m) => String(m._id) !== String(messageId)));
      }
    } catch (err) {
      console.error("Failed to delete message:", err);
    } finally {
      setDeletingId(null);
    }
  }

  async function handleClearMyChat() {
    if (!activeConv?.roomId || clearingChat) return;
    const confirmed = window.confirm(
      "Delete this chat from your view? The other user will still keep their chat."
    );
    if (!confirmed) return;

    setClearingChat(true);
    try {
      const res = await fetch(
        `${API_BASE}/chat/conversations/${encodeURIComponent(activeConv.roomId)}`,
        {
          method: "DELETE",
          headers: makeHeaders(),
        }
      ).then((r) => r.json());

      if (res?.ok !== false) {
        setMessages([]);
        setConversations((prev) =>
          prev.map((c) =>
            c.roomId === activeConv.roomId ? { ...c, lastMessage: "", lastMessageAt: null } : c
          )
        );
      }
    } catch (err) {
      console.error("Failed to clear chat:", err);
    } finally {
      setClearingChat(false);
    }
  }

  function handleSend(e) {
    e.preventDefault();
    if (!text.trim() || !activeConv) return;

    const socket = getSocket(userEmail);
    socket.emit("chat:typing", { roomId: activeConv.roomId, isTyping: false });
    socket.emit("chat:message", { roomId: activeConv.roomId, text }, (ack) => {
      if (ack?.ok) setText("");
    });
  }

  const peer = activeConv?.participants?.find(
    (p) => (p.email || "").trim().toLowerCase() !== userEmail
  );

  const query = search.trim().toLowerCase();

  const displayedContacts = (() => {
    if (query) {
      return contacts.filter((person) => {
        const hay = `${person.name || ""} ${person.department || ""} ${person.email || ""}`.toLowerCase();
        return hay.includes(query);
      });
    }

    if (peer?.email) {
      const selectedPerson = contacts.find(
        (p) => (p.email || "").trim().toLowerCase() === (peer.email || "").trim().toLowerCase()
      );
      if (selectedPerson) return [selectedPerson];
    }

    if (conversations.length > 0) {
      const firstConv = conversations[0];
      const convPeer = firstConv?.participants?.find(
        (p) => (p.email || "").trim().toLowerCase() !== userEmail
      );
      if (convPeer?.email) {
        const matched = contacts.find(
          (p) => (p.email || "").trim().toLowerCase() === (convPeer.email || "").trim().toLowerCase()
        );
        return [matched || convPeer];
      }
    }

    return contacts.length > 0 ? [contacts[0]] : [];
  })();

  const isTeacherPanel = currentUser?.role !== "student";
  const activeContactMeta = contacts.find(
    (c) => (c.email || "").trim().toLowerCase() === (peer?.email || "").trim().toLowerCase()
  );

  return (
    <div className="w-full max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-12 h-[64vh] min-h-[440px] rounded-2xl border border-slate-800/90 bg-gradient-to-b from-[#0b1020] to-[#070b16] text-slate-100 shadow-2xl shadow-black/40 overflow-hidden">
      {/* Left Sidebar */}
      <div className="md:col-span-4 border-r border-slate-800/80 bg-[#0c1224]/80 p-4 flex flex-col min-h-0">
        <div className="flex items-center justify-between mb-3 px-1">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-indigo-400">
              {isTeacherPanel ? "Students Directory" : "Faculty Directory"}
            </p>
            <h2 className="text-sm font-semibold text-slate-100 mt-0.5">
              {isTeacherPanel ? "Students" : "Teachers"}
            </h2>
          </div>
          <span className="text-[11px] px-2.5 py-1 rounded-full bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
            {query ? `${displayedContacts.length} found` : "1 active"}
          </span>
        </div>

        <div className="relative mb-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${isTeacherPanel ? "student" : "teacher"} by name...`}
            className="w-full rounded-xl bg-slate-900/90 border border-slate-800 px-3.5 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] text-slate-400 hover:text-slate-200 px-1.5 py-0.5 rounded"
            >
              Clear
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto space-y-2 pr-0.5 min-h-0">
          {displayedContacts.length === 0 ? (
            <div className="h-36 flex flex-col items-center justify-center text-center px-4 rounded-xl border border-dashed border-slate-800/90 bg-slate-900/30">
              <p className="text-xs font-medium text-slate-400">
                {query ? "No matching contact found" : "No contact available"}
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                {query ? "Try searching with another name." : "Contacts will appear here when ready."}
              </p>
            </div>
          ) : (
            displayedContacts.map((person, idx) => {
              const personEmailLower = (person.email || "").trim().toLowerCase();
              const personKey = person.email || person._id || idx;
              const existing = conversations.find(
                (c) =>
                  Array.isArray(c.participants) &&
                  c.participants.some((p) => (p.email || "").trim().toLowerCase() === personEmailLower)
              );
              const isSelected = (peer?.email || "").trim().toLowerCase() === personEmailLower;

              return (
                <button
                  key={personKey}
                  type="button"
                  onClick={() => {
                    openConversationWith(person.email);
                    setSearch("");
                  }}
                  className={`w-full text-left p-3 rounded-xl border transition-all flex items-center gap-3 ${
                    isSelected
                      ? "bg-gradient-to-r from-indigo-600/25 via-indigo-500/15 to-purple-600/10 border-indigo-500/60 shadow-md shadow-indigo-950/40"
                      : "bg-slate-900/45 border-slate-800/70 hover:bg-slate-900/90 hover:border-slate-700"
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 ${
                      isSelected
                        ? "bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-sm"
                        : "bg-slate-800 text-indigo-300 border border-slate-700/80"
                    }`}
                  >
                    {getInitials(person.name)}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm text-slate-100 truncate">
                        {person.name}
                      </span>
                      {person.department && (
                        <span className="text-[10px] px-2 py-0.5 rounded-md bg-slate-800/90 text-slate-300 border border-slate-700/70 shrink-0">
                          {person.department}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 truncate mt-0.5">
                      {existing?.lastMessage || person.email}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Right Pane: Chat Workspace */}
      <div className="md:col-span-8 flex flex-col min-h-0 bg-[#080d1a]">
        <div className="px-5 py-3 border-b border-slate-800/80 bg-[#0c1224]/70 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500/25 to-purple-600/25 border border-indigo-500/30 flex items-center justify-center text-xs font-bold text-indigo-300 shrink-0">
              {getInitials(peer?.name || (isTeacherPanel ? "Student" : "Teacher"))}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-sm sm:text-base text-slate-100 truncate">
                  {peer?.name || (isTeacherPanel ? "Student Chat" : "Teacher Chat")}
                </h3>
                {(activeContactMeta?.department || peer?.role) && (
                  <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/25">
                    {activeContactMeta?.department || peer?.role}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 truncate">
                {peer?.email || "Select a contact to start chatting"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {typingUser && (
              <span className="text-xs font-medium text-indigo-300 bg-indigo-500/10 border border-indigo-500/20 px-3 py-1 rounded-full animate-pulse">
                {typingUser}
              </span>
            )}

            {activeConv && (
              <button
                type="button"
                disabled={clearingChat}
                onClick={handleClearMyChat}
                className="text-xs font-medium px-3 py-1.5 rounded-lg bg-rose-500/10 text-rose-300 border border-rose-500/25 hover:bg-rose-500/20 disabled:opacity-50 transition cursor-pointer"
              >
                {clearingChat ? "Deleting..." : "Delete Chat"}
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 p-4 sm:p-5 overflow-y-auto space-y-3 min-h-0">
          {activeConv ? (
            messages.length > 0 ? (
              messages.map((m, idx) => {
                const mine = (m.senderEmail || "").trim().toLowerCase() === userEmail;
                const isDeleting = deletingId === String(m._id);

                return (
                  <div
                    key={m._id || `${m.createdAt || "msg"}-${idx}`}
                    className={`group flex ${mine ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[78%] sm:max-w-[70%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed transition ${
                        mine
                          ? "bg-gradient-to-br from-indigo-600 to-indigo-700 text-white rounded-br-md shadow-md shadow-indigo-950/50"
                          : "bg-slate-900/95 text-slate-100 border border-slate-800 rounded-bl-md"
                      }`}
                    >
                      <p className="break-words">{m.text}</p>
                      <div className="flex items-center justify-end gap-2.5 mt-1">
                        <span className="text-[10px] opacity-75">
                          {new Date(m.createdAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                        {mine && m._id && (
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => handleDeleteMessage(m._id)}
                            className="text-[10px] font-medium opacity-70 group-hover:opacity-100 hover:text-rose-200 underline underline-offset-2 transition disabled:opacity-40"
                          >
                            {isDeleting ? "Deleting..." : "Delete"}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center text-slate-400">
                <p className="text-sm font-medium text-slate-300">No messages yet</p>
                <p className="text-xs text-slate-500 mt-1">
                  Send a message below to start the conversation.
                </p>
              </div>
            )
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center text-slate-400">
              <p className="text-sm font-medium text-slate-300">
                Select a {isTeacherPanel ? "student" : "teacher"} to start chatting
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Use the search bar on the left to find someone quickly.
              </p>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <form
          onSubmit={handleSend}
          className="p-3.5 border-t border-slate-800/80 bg-[#0c1224]/70 flex items-center gap-2.5 shrink-0"
        >
          <input
            type="text"
            value={text}
            disabled={!activeConv}
            onChange={(e) => {
              setText(e.target.value);
              if (activeConv) {
                getSocket(userEmail).emit("chat:typing", {
                  roomId: activeConv.roomId,
                  isTyping: e.target.value.length > 0,
                });
              }
            }}
            placeholder={activeConv ? "Write a message..." : "Select a contact first..."}
            className="flex-1 rounded-xl bg-slate-900/95 border border-slate-800 px-4 py-2 text-sm text-slate-100 placeholder-slate-500 disabled:opacity-50 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition"
          />
          <button
            type="submit"
            disabled={!activeConv || !text.trim()}
            className="rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 disabled:opacity-45 px-5 py-2 text-sm font-semibold text-white shadow-md shadow-indigo-950/50 transition cursor-pointer disabled:cursor-not-allowed"
          >
            Send
          </button>
        </form>
      </div>
    </div>
  );
}