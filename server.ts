import { serve } from "https://deno.land/std@0.208.0/http/server.ts";
import { serveDir } from "https://deno.land/std@0.208.0/http/file_server.ts";

const PORT = 8000;

interface Game {
  id: number;
  userId: number;
  name: string;
  hoursPlayed: number;
  rank: string;
}

interface User {
  id: number;
  username: string;
  password: string;
}

let games: Game[] = [];
let users: User[] = [];
let sessions: Record<string, number> = {}; // token -> userId

// ---------- PASSWORD HASHING ----------
async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);

  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));

  return hashArray.map(b => b.toString(16).padStart(2, "0")).join("");
}

async function verifyPassword(password: string, hashed: string): Promise<boolean> {
  const hashedInput = await hashPassword(password);
  return hashedInput === hashed;
}

// ---------- LOAD DATA ----------
try {
  games = JSON.parse(await Deno.readTextFile("./games.json"));
} catch {
  games = [];
}

try {
  users = JSON.parse(await Deno.readTextFile("./users.json"));
} catch {
  users = [];
}

// ---------- SAVE ----------
async function saveGames() {
  await Deno.writeTextFile("./games.json", JSON.stringify(games, null, 2));
}

async function saveUsers() {
  await Deno.writeTextFile("./users.json", JSON.stringify(users, null, 2));
}

// ---------- AUTH ----------
function generateToken() {
  return crypto.randomUUID();
}

function getUserFromRequest(req: Request): number | null {
  const token = req.headers.get("Authorization");
  if (!token) return null;
  return sessions[token] || null;
}

// ---------- HANDLER ----------
async function handler(req: Request): Promise<Response> {
  const url = new URL(req.url);

  // ===== REGISTER =====
  if (url.pathname === "/api/register" && req.method === "POST") {
    const { username, password } = await req.json();

    if (users.find(u => u.username === username)) {
      return new Response(JSON.stringify({ error: "User exists" }), { status: 400 });
    }

    const hashedPassword = await hashPassword(password);

    const newUser: User = {
      id: Date.now(),
      username,
      password: hashedPassword
    };

    users.push(newUser);
    await saveUsers();

    return new Response(JSON.stringify({ success: true }), {
      headers: { "Content-Type": "application/json" }
    });
  }

  // ===== LOGIN =====
  if (url.pathname === "/api/login" && req.method === "POST") {
    const { username, password } = await req.json();

    const user = users.find(u => u.username === username);

    if (!user || !(await verifyPassword(password, user.password))) {
      return new Response(JSON.stringify({ error: "Invalid credentials" }), { status: 401 });
    }

    const token = generateToken();
    sessions[token] = user.id;

    return new Response(JSON.stringify({ token, username: user.username }), {
      headers: { "Content-Type": "application/json" }
    });
  }

  // ===== GET GAMES =====
  if (url.pathname === "/api/games" && req.method === "GET") {
    const userId = getUserFromRequest(req);
    if (!userId) return new Response("Unauthorized", { status: 401 });

    const userGames = games.filter(g => g.userId === userId);

    return new Response(JSON.stringify(userGames), {
      headers: { "Content-Type": "application/json" },
    });
  }

  // ===== ADD GAME =====
  if (url.pathname === "/api/games" && req.method === "POST") {
    const userId = getUserFromRequest(req);
    if (!userId) return new Response("Unauthorized", { status: 401 });

    const body = await req.json();

    const newGame: Game = {
      id: Date.now(),
      userId,
      name: body.name,
      hoursPlayed: body.hoursPlayed,
      rank: body.rank,
    };

    games.push(newGame);
    await saveGames();

    return new Response(JSON.stringify(newGame), {
      status: 201,
      headers: { "Content-Type": "application/json" }
    });
  }

  // ===== DELETE GAME =====
  if (url.pathname.startsWith("/api/games/") && req.method === "DELETE") {
    const userId = getUserFromRequest(req);
    if (!userId) return new Response("Unauthorized", { status: 401 });

    const id = parseInt(url.pathname.split("/")[3]);

    games = games.filter(g => !(g.id === id && g.userId === userId));
    await saveGames();

    return new Response(JSON.stringify({ success: true }), {
      headers: { "Content-Type": "application/json" }
    });
  }

  // ---------- STATIC FILES ----------
  return serveDir(req, {
    fsRoot: "public",
    urlRoot: "",
    showDirListing: true,
    enableCors: true,
  });
}

console.log(`Server running on http://localhost:${PORT}`);
await serve(handler, { port: PORT });
