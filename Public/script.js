const API = "";

// ---------- GAME ICONS ----------
const gameIcons = {
    "Valorant": "images/valorant.png",
    "Fortnite": "images/fortnite.png",
    "CSGO": "images/csgo.png",
    "League of Legends": "images/lol.png"
};

// ---------- PER-GAME RANK ICONS ----------
const rankIcons = {
    "Valorant": {
        Iron: "images/valorant/iron.png",
        Bronze: "images/valorant/bronze.png",
        Silver: "images/valorant/silver.png",
        Gold: "images/valorant/gold.png",
        Platinum: "images/valorant/platinum.png",
        Diamond: "images/valorant/diamond.png",
        Ascendent: "images/valorant/ascendent.png",
        Immortal: "images/valorant/immortal.png",
        Radiant: "images/valorant/radiant.png"
    },
    "Fortnite": {
        Bronze: "images/fortnite/bronze.png",
        Silver: "images/fortnite/silver.png",
        Gold: "images/fortnite/gold.png",
        Platinum: "images/fortnite/platinum.png",
        Diamond: "images/fortnite/diamond.png",
        Elite: "images/fortnite/elite.png"
    },
    "CSGO": {
        Bronze: "images/csgo/bronze.png",
        Silver: "images/csgo/silver.png",
        Gold: "images/csgo/gold.png",
        Platinum: "images/csgo/platinum.png",
        Diamond: "images/csgo/diamond.png",
        Master: "images/csgo/master.png"
    },
    "League of Legends": {
        Bronze: "images/lol/bronze.png",
        Silver: "images/lol/silver.png",
        Gold: "images/lol/gold.png",
        Platinum: "images/lol/platinum.png",
        Diamond: "images/lol/diamond.png",
        Master: "images/lol/master.png"
    }
};

// ---------- UPDATE RANK DROPDOWN ----------
function updateRankOptions() {
    const game = document.getElementById("game-name").value;
    const rankSelect = document.getElementById("rank");

    rankSelect.innerHTML = "";

    if (!rankIcons[game]) return;

    const defaultOption = document.createElement("option");
    defaultOption.textContent = "Select Rank";
    defaultOption.disabled = true;
    defaultOption.selected = true;
    rankSelect.appendChild(defaultOption);

    Object.keys(rankIcons[game]).forEach(rank => {
        const option = document.createElement("option");
        option.value = rank;
        option.textContent = rank;
        rankSelect.appendChild(option);
    });
}

// ---------- TABS ----------
function switchTab(tab) {
    document.querySelectorAll(".tab").forEach(btn => btn.classList.remove("active"));
    document.querySelectorAll(".tab-content").forEach(c => c.classList.remove("active"));

    if (tab === "add") {
        document.querySelectorAll(".tab")[0].classList.add("active");
        document.getElementById("tab-add").classList.add("active");
    } else {
        document.querySelectorAll(".tab")[1].classList.add("active");
        document.getElementById("tab-list").classList.add("active");
    }
}

// ---------- AUTH ----------
function showLogin() {
    document.getElementById("login-form").style.display = "block";
    document.getElementById("register-form").style.display = "none";

    document.getElementById("login-tab")?.classList.add("active");
    document.getElementById("register-tab")?.classList.remove("active");
}

function showRegister() {
    document.getElementById("login-form").style.display = "none";
    document.getElementById("register-form").style.display = "block";

    document.getElementById("register-tab")?.classList.add("active");
    document.getElementById("login-tab")?.classList.remove("active");
}

// ---------- INIT ----------
document.addEventListener("DOMContentLoaded", () => {

    // rank change
    document.getElementById("game-name")?.addEventListener("change", updateRankOptions);

    // ---------- LOGIN ----------
    document.getElementById("login-form").onsubmit = async (e) => {
        e.preventDefault();

        const res = await fetch("/api/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                username: document.getElementById("login-username").value,
                password: document.getElementById("login-password").value
            })
        });

        const data = await res.json();

        if (data.token) {
            localStorage.setItem("token", data.token);
            localStorage.setItem("username", data.username);
            initApp();
        } else {
            alert(data.error);
        }
    };

    // ---------- REGISTER ----------
    document.getElementById("register-form").onsubmit = async (e) => {
        e.preventDefault();

        const res = await fetch("/api/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                username: document.getElementById("register-username").value,
                password: document.getElementById("register-password").value
            })
        });

        const data = await res.json();
        alert(data.success ? "Registered!" : data.error);
    };

    // ---------- ADD GAME (FIXED) ----------
    document.getElementById("game-form").onsubmit = async (e) => {
        e.preventDefault();

        await fetch("/api/games", {
            method: "POST",
            headers: {
                "Authorization": localStorage.getItem("token"),
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                name: document.getElementById("game-name").value,
                hoursPlayed: document.getElementById("hours-played").value,
                rank: document.getElementById("rank").value
            })
        });

        await loadGames();

        // 🔥 SWITCH TAB AFTER ADD
        switchTab("list");

        // 🔥 RESET FORM
        document.getElementById("game-form").reset();
    };

    // AUTO LOGIN
    if (localStorage.getItem("token")) initApp();
});

// ---------- APP ----------
function initApp() {
    document.getElementById("auth-page").style.display = "none";
    document.getElementById("app").style.display = "block";
    document.getElementById("username").innerText = localStorage.getItem("username");
    loadGames();
}

function logout() {
    localStorage.clear();
    location.reload();
}

// ---------- LOAD GAMES ----------
async function loadGames() {
    const res = await fetch("/api/games", {
        headers: { "Authorization": localStorage.getItem("token") }
    });

    const games = await res.json();
    const container = document.getElementById("games-container");
    container.innerHTML = "";

    games.forEach(g => {
        const gameIcon = gameIcons[g.name] || "images/default.png";
        const rankIcon = rankIcons[g.name]?.[g.rank] || "images/default-rank.png";

        const div = document.createElement("div");
        div.className = "game-card";

        div.innerHTML = `
            <h3>
                <img src="${gameIcon}" class="game-icon">
                ${g.name}
            </h3>

            <p>
                <img src="${rankIcon}" class="rank-icon">
                ${g.rank}
            </p>

            <p>⏱ ${g.hoursPlayed} hrs</p>

            <button class="btn-delete" onclick="deleteGame(${g.id})">Delete</button>
        `;

        container.appendChild(div);
    });
}

// ---------- DELETE ----------
async function deleteGame(id) {
    await fetch(`/api/games/${id}`, {
        method: "DELETE",
        headers: { "Authorization": localStorage.getItem("token") }
    });

    loadGames();
}





