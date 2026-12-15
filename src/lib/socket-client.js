import { io } from "socket.io-client";

let socket = null;

export function getSocket(userEmail) {
  const rawUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
  const url = rawUrl.replace(/\/api\/?$/, "").replace(/\/$/, "");

  if (!socket) {
    socket = io(url, {
      auth: { email: userEmail },
      withCredentials: true,
      autoConnect: true,
    });

    socket.on("connect_error", (err) => {
      console.error("Socket connection error:", err.message);
    });
  } else if (socket.auth?.email !== userEmail) {
    socket.auth = { email: userEmail };
    socket.disconnect().connect();
  } else if (!socket.connected) {
    socket.connect();
  }

  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}