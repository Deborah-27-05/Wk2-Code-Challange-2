const baseUrl = "http://localhost:3000/characters";

let characters = []; // keep a local copy

const listEl = document.getElementById("character-list");
const detailEl = document.getElementById("character-details");

function showError(msg) {
  detailEl.innerHTML = `<p style="color:crimson">Error: ${msg}</p>`;
  console.error(msg);
}

function showLoadingList() {
  listEl.innerHTML = "<li>Loading animals…</li>";
}

// safe image element with fallback
function createImageEl(src, alt) {
  const img = document.createElement("img");
  img.src = src;
  img.alt = alt || "";
  img.style.maxWidth = "100%";
  img.onerror = () => {
    img.src = "https://via.placeholder.com/300x200?text=No+image"; // simple fallback
  };
  return img;
}

async function fetchCharacters() {
  showLoadingList();
  try {
    const res = await fetch(baseUrl);
    if (!res.ok) throw new Error(`Server responded ${res.status} ${res.statusText}`);
    characters = await res.json();
    renderList();
    detailEl.innerHTML = `<p>Select an animal to see details...</p>`;
  } catch (err) {
    showError(`Could not fetch characters. Make sure JSON Server is running.\n(${err.message})`);
  }
}

function renderList() {
  if (!Array.isArray(characters) || characters.length === 0) {
    listEl.innerHTML = "<li>No characters found.</li>";
    return;
  }

  listEl.innerHTML = "";
  characters.forEach(char => {
    const li = document.createElement("li");
    li.textContent = `${char.name}`;
    li.dataset.id = char.id;
    li.style.cursor = "pointer";
    li.addEventListener("click", () => showDetails(char.id));
    listEl.appendChild(li);
  });
}

function showDetails(id) {
  const char = characters.find(c => String(c.id) === String(id));
  if (!char) {
    showError("Character not found in local data.");
    return;
  }

  detailEl.innerHTML = ""; // clear
  const title = document.createElement("h2");
  title.textContent = char.name;

  const img = createImageEl(char.image, char.name);

  const votesPara = document.createElement("p");
  votesPara.innerHTML = `Votes: <span id="vote-count">${char.votes}</span>`;

  const voteBtn = document.createElement("button");
  voteBtn.textContent = "Vote";
  voteBtn.addEventListener("click", () => handleVote(char.id, 1, voteBtn));

  const resetBtn = document.createElement("button");
  resetBtn.textContent = "Reset Votes";
  resetBtn.style.marginLeft = "8px";
  resetBtn.addEventListener("click", () => handleVote(char.id, -char.votes, resetBtn));

  detailEl.appendChild(title);
  detailEl.appendChild(img);
  detailEl.appendChild(votesPara);
  detailEl.appendChild(voteBtn);
  detailEl.appendChild(resetBtn);
}

async function handleVote(id, delta, btn) {
  // disable button to prevent double-click spam
  btn.disabled = true;
  try {
    const char = characters.find(c => String(c.id) === String(id));
    if (!char) throw new Error("Local character missing");

    const newVotes = Math.max(0, (Number(char.votes) || 0) + delta);
    const res = await fetch(`${baseUrl}/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ votes: newVotes }),
    });

    if (!res.ok) {
      throw new Error(`Server update failed (${res.status})`);
    }

    const updated = await res.json();

    // update local copy and DOM
    const idx = characters.findIndex(c => String(c.id) === String(updated.id));
    if (idx > -1) characters[idx] = updated;

    const voteCountEl = document.getElementById("vote-count");
    if (voteCountEl) voteCountEl.textContent = updated.votes;

    // Optional: re-render list if you show counts there
    // renderList();
  } catch (err) {
    showError(`Could not update votes: ${err.message}`);
  } finally {
    btn.disabled = false;
  }
}

// kick off
document.addEventListener("DOMContentLoaded", fetchCharacters);
