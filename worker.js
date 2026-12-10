
const MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";

const HTML = `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>NeilTzy AI</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#0b1020;color:#f1f5f9;font-family:Arial,sans-serif;height:100vh;display:flex;flex-direction:column}
header{padding:17px 20px;border-bottom:1px solid #263249;display:flex;align-items:center;gap:12px;background:#10182b}
.logo{width:42px;height:42px;border-radius:13px;background:linear-gradient(135deg,#2563eb,#8b5cf6);display:grid;place-items:center;font-size:23px}
.brand{font-size:19px;font-weight:bold}
.status{font-size:12px;color:#4ade80;margin-top:4px}
main{width:100%;max-width:850px;margin:auto;flex:1;display:flex;flex-direction:column;overflow:hidden;padding:20px}
.welcome{text-align:center;margin:auto 0}
.welcome h1{font-size:30px}
.welcome p{color:#94a3b8}
.messages{flex:1;overflow-y:auto;display:flex;flex-direction:column;gap:16px;padding:10px 0}
.msg{padding:13px 16px;border-radius:16px;max-width:85%;line-height:1.6;white-space:pre-wrap;overflow-wrap:anywhere}
.user{align-self:flex-end;background:#2563eb}
.ai{align-self:flex-start;background:#1c2940;border:1px solid #334155}
.composer{display:flex;gap:10px;padding:12px;background:#111b30;border:1px solid #334155;border-radius:16px;margin-top:12px}
textarea{flex:1;resize:none;background:transparent;border:0;outline:0;color:white;font-size:16px;min-height:44px;max-height:120px;padding:12px}
button{border:0;border-radius:12px;background:#2563eb;color:white;padding:0 19px;font-size:15px;font-weight:bold;cursor:pointer}
button:disabled{opacity:.5}
.note{text-align:center;color:#64748b;font-size:11px;padding:10px}
</style>
</head>
<body>
<header>
 <div class="logo">✦</div>
 <div>
  <div class="brand">NeilTzy AI</div>
  <div class="status">● Online · AI Assistant</div>
 </div>
</header>
<main>
 <div id="welcome" class="welcome">
  <div style="font-size:48px">✦</div>
  <h1>Halo, saya NeilTzy AI.</h1>
  <p>Ada yang bisa saya bantu hari ini?</p>
 </div>
 <div id="messages" class="messages"></div>
 <div class="composer">
  <textarea id="input" placeholder="Ketik pesan untuk NeilTzy..." rows="1"></textarea>
  <button id="send">Kirim ➤</button>
 </div>
 <div class="note">NeilTzy AI · Powered by Cloudflare Workers AI</div>
</main>
<script>
const messages = document.getElementById("messages");
const input = document.getElementById("input");
const send = document.getElementById("send");
const welcome = document.getElementById("welcome");
let history = [];

function addMessage(text, role) {
  const div = document.createElement("div");
  div.className = "msg " + role;
  div.textContent = text;
  messages.appendChild(div);
  messages.scrollTop = messages.scrollHeight;
  return div;
}

async function chat() {
  const message = input.value.trim();
  if (!message || send.disabled) return;

  welcome.style.display = "none";
  addMessage(message, "user");
  input.value = "";
  send.disabled = true;
  send.textContent = "...";

  const loading = addMessage("NeilTzy sedang berpikir...", "ai");

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: {"Content-Type":"application/json"},
      body: JSON.stringify({
        message,
        history
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Permintaan gagal");
    }

    const reply = data.reply || "Belum ada jawaban.";
    loading.textContent = reply;

    history.push(
      {role:"user", content:message},
      {role:"assistant", content:reply}
    );
    history = history.slice(-20);

  } catch (error) {
    loading.textContent = "Maaf, terjadi kesalahan: " + error.message;
  }

  send.disabled = false;
  send.textContent = "Kirim ➤";
  input.focus();
}

send.addEventListener("click", chat);
input.addEventListener("keydown", event => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    chat();
  }
});
</script>
</body>
</html>`;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "GET" && url.pathname === "/") {
      return new Response(HTML, {
        headers: {
          "Content-Type": "text/html; charset=UTF-8",
          "Cache-Control": "no-store"
        }
      });
    }

    if (request.method === "GET" && url.pathname === "/health") {
      return Response.json({
        name: "NeilTzy AI",
        status: "online"
      });
    }

    if (request.method === "POST" && url.pathname === "/api/chat") {
      try {
        const body = await request.json();
        const message = body.message;

        if (typeof message !== "string" || !message.trim()) {
          return Response.json(
            {error:"Pesan tidak boleh kosong."},
            {status:400}
          );
        }

        const history = Array.isArray(body.history)
          ? body.history.slice(-10).filter(item =>
              item &&
              ["user","assistant"].includes(item.role) &&
              typeof item.content === "string"
            ).map(item => ({
              role:item.role,
              content:item.content.slice(0,4000)
            }))
          : [];

        const result = await env.AI.run(MODEL, {
          messages: [
            {
              role:"system",
              content:"Kamu adalah NeilTzy AI, asisten pribadi yang cerdas, ramah, membantu, dan komunikatif. Jawab menggunakan bahasa pengguna. Berikan jawaban yang jelas dan bermanfaat."
            },
            ...history,
            {
              role:"user",
              content:message.slice(0,8000)
            }
          ],
          max_tokens:1200
        });

        return Response.json({
          name:"NeilTzy AI",
          reply:result.response || "AI belum menghasilkan jawaban."
        });

      } catch (error) {
        return Response.json({
          error:"Gagal menghubungi AI: " + error.message
        }, {status:500});
      }
    }

    return new Response("Not Found", {status:404});
  }
};
