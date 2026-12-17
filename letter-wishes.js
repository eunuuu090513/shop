export const STORAGE_KEY = "eunyunyu-letter-wishes";
const DEMO_ADMIN_PIN = "0905";

function isEntry(entry) {
  return entry !== null
    && typeof entry === "object"
    && typeof entry.id === "string"
    && entry.id.length > 0
    && (entry.type === "letter" || entry.type === "wish")
    && typeof entry.nickname === "string"
    && typeof entry.content === "string"
    && typeof entry.createdAt === "string"
    && Number.isFinite(Date.parse(entry.createdAt))
    && (entry.reply === null || typeof entry.reply === "string");
}

export function loadEntries(storage) {
  const saved = storage.getItem(STORAGE_KEY);
  if (saved === null) {
    return [];
  }

  const entries = JSON.parse(saved);
  if (!Array.isArray(entries) || !entries.every(isEntry)) {
    throw new TypeError("저장된 편지와 소원 데이터 형식이 올바르지 않습니다.");
  }
  return entries;
}

export function saveEntries(storage, entries) {
  if (!Array.isArray(entries) || !entries.every(isEntry)) {
    throw new TypeError("저장할 편지와 소원 데이터 형식이 올바르지 않습니다.");
  }
  storage.setItem(STORAGE_KEY, JSON.stringify(entries));
}

function initializePage() {
  const letterForm = document.querySelector("#letterForm");
  const wishForm = document.querySelector("#wishForm");
  const filterSelect = document.querySelector("#filterSelect");
  const postList = document.querySelector("#postList");
  const ornaments = document.querySelector("#wishOrnaments");
  const pageStatus = document.querySelector("#pageStatus");
  const adminPinInput = document.querySelector("#adminPinInput");
  const toggleAdminButton = document.querySelector("#toggleAdminBtn");
  let entries = [];
  let adminOpen = false;

  function setStatus(message, isError = false) {
    pageStatus.textContent = message;
    pageStatus.dataset.error = String(isError);
  }

  function persist(nextEntries, successMessage) {
    try {
      saveEntries(localStorage, nextEntries);
    } catch (error) {
      console.error("편지와 소원 저장에 실패했습니다.", error);
      setStatus("저장하지 못했습니다. 브라우저 저장 공간이나 설정을 확인해 주세요.", true);
      return false;
    }

    entries = nextEntries;
    render();
    setStatus(successMessage);
    return true;
  }

  function renderOrnaments() {
    const wishButtons = entries
      .filter((entry) => entry.type === "wish")
      .map((entry) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "wish-tag";
        button.textContent = entry.content;
        button.title = `${entry.nickname}님의 소원`;
        button.addEventListener("click", () => {
          document.getElementById(`post-${entry.id}`)?.scrollIntoView({
            behavior: "smooth",
            block: "center",
          });
        });
        return button;
      });
    ornaments.replaceChildren(...wishButtons);
  }

  function createReplyForm(entry) {
    const form = document.createElement("form");
    form.className = "reply-form";

    const label = document.createElement("label");
    label.className = "visually-hidden";
    label.htmlFor = `reply-${entry.id}`;
    label.textContent = `${entry.nickname}님에게 답장`;

    const textarea = document.createElement("textarea");
    textarea.id = `reply-${entry.id}`;
    textarea.maxLength = 1000;
    textarea.required = true;
    textarea.placeholder = "답장 내용을 적어주세요.";

    const submit = document.createElement("button");
    submit.className = "button button-secondary";
    submit.type = "submit";
    submit.textContent = "답장 저장";

    form.append(label, textarea, submit);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const reply = textarea.value.trim();
      if (!reply) {
        setStatus("답장 내용을 입력해 주세요.", true);
        return;
      }

      const updatedEntries = entries.map((item) => (
        item.id === entry.id ? { ...item, reply } : item
      ));
      persist(updatedEntries, "답장을 이 브라우저에 저장했습니다.");
    });
    return form;
  }

  function createPostCard(entry) {
    const card = document.createElement("article");
    card.className = "post-card";
    card.id = `post-${entry.id}`;

    const top = document.createElement("div");
    top.className = "post-top";

    const type = document.createElement("span");
    type.className = entry.type === "wish" ? "post-type post-type-wish" : "post-type";
    type.textContent = entry.type === "wish" ? "소원" : "편지";

    const meta = document.createElement("span");
    meta.className = "post-meta";
    const date = new Date(entry.createdAt);
    meta.textContent = `${entry.nickname} · ${new Intl.DateTimeFormat("ko-KR", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(date)}`;
    top.append(type, meta);

    const content = document.createElement("p");
    content.className = "post-content";
    content.textContent = entry.content;
    card.append(top, content);

    if (entry.reply) {
      const replyBox = document.createElement("div");
      replyBox.className = "reply-box";
      const replyLabel = document.createElement("p");
      replyLabel.className = "reply-label";
      replyLabel.textContent = "은뉴뉴의 답장";
      const replyText = document.createElement("p");
      replyText.className = "reply-text";
      replyText.textContent = entry.reply;
      replyBox.append(replyLabel, replyText);
      card.append(replyBox);
    }

    if (adminOpen) {
      card.append(createReplyForm(entry));
    }
    return card;
  }

  function render() {
    renderOrnaments();
    const filter = filterSelect.value;
    const visibleEntries = entries.filter((entry) => (
      filter === "all" || entry.type === filter
    ));

    if (visibleEntries.length === 0) {
      const empty = document.createElement("p");
      empty.className = "empty-state";
      empty.textContent = "아직 남겨진 편지나 소원이 없습니다.";
      postList.replaceChildren(empty);
      return;
    }
    postList.replaceChildren(...visibleEntries.map(createPostCard));
  }

  letterForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const nickname = letterForm.elements.nickname.value.trim();
    const content = letterForm.elements.content.value.trim();
    addPost("letter", nickname, content, letterForm);
  });

  wishForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const nickname = wishForm.elements.nickname.value.trim();
    const content = wishForm.elements.content.value.trim();
    addPost("wish", nickname, content, wishForm);
  });

  function addPost(type, nickname, content, form) {
    if (!nickname || !content) {
      setStatus("닉네임과 내용을 모두 입력해 주세요.", true);
      return;
    }

    const entry = {
      id: crypto.randomUUID(),
      type,
      nickname,
      content,
      createdAt: new Date().toISOString(),
      reply: null,
    };
    if (persist([entry, ...entries], "작성한 내용이 이 브라우저에 저장되었습니다.")) {
      form.reset();
    }
  }

  filterSelect.addEventListener("change", render);
  toggleAdminButton.addEventListener("click", () => {
    if (adminOpen) {
      adminOpen = false;
      toggleAdminButton.textContent = "답장 모드 열기";
      render();
      setStatus("답장 모드를 닫았습니다.");
      return;
    }

    if (adminPinInput.value !== DEMO_ADMIN_PIN) {
      setStatus("데모 PIN이 맞지 않습니다. 기본 PIN은 0905입니다.", true);
      return;
    }
    adminOpen = true;
    adminPinInput.value = "";
    toggleAdminButton.textContent = "답장 모드 닫기";
    render();
    setStatus("데모 답장 모드가 열렸습니다. 실제 운영자 인증 기능은 아닙니다.");
  });

  try {
    entries = loadEntries(localStorage);
    render();
  } catch (error) {
    console.error("편지와 소원을 불러오지 못했습니다.", error);
    setStatus("저장된 내용을 불러오지 못했습니다. 브라우저 저장 데이터가 손상되었을 수 있습니다.", true);
    letterForm.querySelector("button[type='submit']").disabled = true;
    wishForm.querySelector("button[type='submit']").disabled = true;
    filterSelect.disabled = true;
    adminPinInput.disabled = true;
    toggleAdminButton.disabled = true;
  }
}

if (typeof document !== "undefined") {
  initializePage();
}
