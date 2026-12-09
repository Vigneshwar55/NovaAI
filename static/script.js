
const chatMessages = document.getElementById("chatMessages");
const chatForm = document.getElementById("chatForm");
const messageInput = document.getElementById("messageInput");
const typing = document.getElementById("typing");
const pdfInput = document.getElementById("pdfInput");
const documentInfo = document.getElementById("documentInfo");

let documentText = "";
let documentName = "";

let sessions = JSON.parse(
    localStorage.getItem("novaSessions") || "[]"
);

let activeId = null;
let messages = [];

function saveSessions() {
    localStorage.setItem("novaSessions", JSON.stringify(sessions));
}

function createSession() {
    const session = {
        id: Date.now().toString(),
        title: "New conversation",
        messages: []
    };

    sessions.unshift(session);
    activeId = session.id;
    messages = [];

    saveSessions();
    renderChat();
    renderHistory();
}

function saveCurrentSession() {
    const session = sessions.find(s => s.id === activeId);

    if (!session) return;

    session.messages = messages;

    if (messages.length > 0) {
        session.title = messages[0].content.slice(0, 30);
    }

    saveSessions();
    renderHistory();
}

function renderHistory() {
    const history = document.getElementById("history");
    history.replaceChildren();

    sessions.forEach(session => {
        const button = document.createElement("button");
        button.className = "history-item";
        button.textContent = session.title || "New conversation";

        button.onclick = () => {
            activeId = session.id;
            messages = [...session.messages];

            documentText = "";
            documentName = "";
            documentInfo.textContent = "";

            renderChat();
            renderHistory();
        };

        history.appendChild(button);
    });
}

function renderChat() {
    chatMessages.replaceChildren();

    if (messages.length === 0) {
        const welcome = document.createElement("div");
        welcome.className = "welcome";

        const heading = document.createElement("h1");
        heading.textContent = "How can I help you today?";

        const description = document.createElement("p");
        description.textContent = "Ask anything or upload a PDF.";

        welcome.append(heading, description);
        chatMessages.appendChild(welcome);
        return;
    }

    messages.forEach(message => {
        addMessage(message.role, message.content);
    });
}

function addMessage(role, content) {
    const div = document.createElement("div");

    div.className = `message ${role}`;
    div.textContent = content;

    chatMessages.appendChild(div);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

document.getElementById("newChat").onclick = () => {
    documentText = "";
    documentName = "";
    documentInfo.textContent = "";
    createSession();
};

document.getElementById("clearChat").onclick = () => {
    messages = [];
    documentText = "";
    documentName = "";
    documentInfo.textContent = "";

    saveCurrentSession();
    renderChat();
};

document.getElementById("uploadButton").onclick = () => {
    pdfInput.click();
};

pdfInput.onchange = async () => {
    const file = pdfInput.files[0];

    if (!file) return;

    if (file.size > 8 * 1024 * 1024) {
        alert("PDF must be smaller than 8 MB.");
        pdfInput.value = "";
        return;
    }

    const formData = new FormData();
    formData.append("file", file);

    documentInfo.textContent = "Reading PDF...";

    try {
        const response = await fetch("/api/upload", {
            method: "POST",
            body: formData
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error);
        }

        documentText = data.text;
        documentName = data.filename;

        documentInfo.textContent =
            "Attached: " + documentName;

    } catch (error) {
        documentInfo.textContent = "";
        alert(error.message);
    }

    pdfInput.value = "";
};

chatForm.onsubmit = async (event) => {
    event.preventDefault();

    const message = messageInput.value.trim();

    if (!message) return;

    if (!activeId) createSession();

    const previousMessages = [...messages];

    messages.push({
        role: "user",
        content: message
    });

    addMessage("user", message);

    messageInput.value = "";
    typing.style.display = "block";

    document.getElementById("sendButton").disabled = true;

    try {
        const response = await fetch("/api/chat", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                message: message,
                history: previousMessages,
                document_text: documentText
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Request failed.");
        }

        messages.push({
            role: "assistant",
            content: data.reply
        });

        addMessage("assistant", data.reply);

        saveCurrentSession();

    } catch (error) {
        messages = previousMessages;
        addMessage("assistant", "Error: " + error.message);

    } finally {
        typing.style.display = "none";
        document.getElementById("sendButton").disabled = false;
        messageInput.focus();
    }
};

// Load saved conversations when the app starts.
if (sessions.length > 0) {
    activeId = sessions[0].id;
    messages = [...sessions[0].messages];
    renderChat();
    renderHistory();
} else {
    createSession();
}
