(function () {
  "use strict";

  const STORAGE_KEY = "editorial_links_draft_v5";
  const PIN_SESSION_KEY = "editorial_links_edit_pin";
  const THEME_COLORS = {
    "sage-linen": "#F7F3EC",
    "oat-terracotta": "#F8F2EA",
    "ivory-rose": "#FAF5F6",
    "chalk-espresso": "#F4F1EC"
  };

  const icons = window.ICONS || {};
  const iconOptions = window.ICON_OPTIONS || [];
  let baseConfig = deepClone(window.PROFILE_CONFIG || {});
  const hasLiveBackend = Boolean(window.__LIVE_BACKEND__);

  const params = new URLSearchParams(window.location.search);
  const isLocalPreview =
    window.location.protocol === "file:" ||
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1";
  const wantsEditMode =
    params.has("edit") ||
    window.location.hash === "#edit" ||
    /\/edit\/?$/i.test(window.location.pathname);

  let state = loadInitialState();
  let isDirty = false;
  let toastTimer = null;
  let copyEmailTimer = null;

  // DOM References
  const el = {
    openEditorBtn: document.getElementById("openEditorBtn"),
    closeEditorBtn: document.getElementById("closeEditorBtn"),
    shareBtn: document.getElementById("shareBtn"),
    profileAvatar: document.getElementById("profileAvatar"),
    avatarFallback: document.getElementById("avatarFallback"),
    profileName: document.getElementById("profileName"),
    profileHandle: document.getElementById("profileHandle"),
    profileLocation: document.getElementById("profileLocation"),
    profileBio: document.getElementById("profileBio"),
    profileHighlights: document.getElementById("profileHighlights"),
    socialRow: document.getElementById("socialRow"),
    linksList: document.getElementById("linksList"),
    contactSection: document.getElementById("contactSection"),
    contactStatusWrap: document.getElementById("contactStatusWrap"),
    contactStatus: document.getElementById("contactStatus"),
    contactTitle: document.getElementById("contactTitle"),
    contactSubtitle: document.getElementById("contactSubtitle"),
    contactEmailBtn: document.getElementById("contactEmailBtn"),
    contactEmailLabel: document.getElementById("contactEmailLabel"),
    contactDmBtn: document.getElementById("contactDmBtn"),
    contactDmLabel: document.getElementById("contactDmLabel"),
    copyEmailBtn: document.getElementById("copyEmailBtn"),
    copyEmailText: document.getElementById("copyEmailText"),
    copyEmailIcon: document.getElementById("copyEmailIcon"),
    copyEmailAction: document.getElementById("copyEmailAction"),
    footerNote: document.getElementById("footerNote"),
    toast: document.getElementById("toast"),

    // Editor
    editorBackdrop: document.getElementById("editorBackdrop"),
    editorDrawer: document.getElementById("editorDrawer"),
    editorTabs: document.querySelectorAll(".editor-tab"),
    editorPanels: document.querySelectorAll(".editor-panel"),
    editorAvatarPreview: document.getElementById("editorAvatarPreview"),
    avatarFileInput: document.getElementById("avatarFileInput"),
    resetAvatarBtn: document.getElementById("resetAvatarBtn"),
    inputAvatarUrl: document.getElementById("inputAvatarUrl"),
    inputName: document.getElementById("inputName"),
    inputHandle: document.getElementById("inputHandle"),
    inputLocation: document.getElementById("inputLocation"),
    inputBio: document.getElementById("inputBio"),
    inputHighlights: document.getElementById("inputHighlights"),
    addSocialBtn: document.getElementById("addSocialBtn"),
    editorSocialsList: document.getElementById("editorSocialsList"),
    addLinkBtn: document.getElementById("addLinkBtn"),
    editorLinksList: document.getElementById("editorLinksList"),
    inputContactEnabled: document.getElementById("inputContactEnabled"),
    inputContactStatus: document.getElementById("inputContactStatus"),
    inputContactTitle: document.getElementById("inputContactTitle"),
    inputContactSubtitle: document.getElementById("inputContactSubtitle"),
    inputContactEmail: document.getElementById("inputContactEmail"),
    inputContactEmailLabel: document.getElementById("inputContactEmailLabel"),
    inputContactDmUrl: document.getElementById("inputContactDmUrl"),
    inputContactDmLabel: document.getElementById("inputContactDmLabel"),
    inputFooterNote: document.getElementById("inputFooterNote"),
    themeGrid: document.getElementById("themeGrid"),
    downloadConfigBtn: document.getElementById("downloadConfigBtn"),
    copyConfigBtn: document.getElementById("copyConfigBtn"),
    resetDraftBtn: document.getElementById("resetDraftBtn"),
    editorFooter: document.getElementById("editorFooter"),
    publishStatus: document.getElementById("publishStatus"),
    previewPageBtn: document.getElementById("previewPageBtn"),
    inputEditPin: document.getElementById("inputEditPin"),
    publishLiveBtn: document.getElementById("publishLiveBtn"),
    publishLiveLabel: document.getElementById("publishLiveLabel"),
    publishError: document.getElementById("publishError")
  };

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function loadInitialState() {
    const canUseDraft = isLocalPreview || wantsEditMode;
    if (canUseDraft) {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && parsed.profile && Array.isArray(parsed.links)) {
            return parsed;
          }
        }
      } catch (_) {
        // Ignore storage read errors in restricted environments
      }
    }
    return deepClone(baseConfig);
  }

  function persistDraft() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {
      // Ignore storage quota errors
    }
  }

  function iconMarkup(name) {
    return icons[name] || icons.link || "";
  }

  function hydrateStaticIcons() {
    document.querySelectorAll("[data-icon]").forEach((node) => {
      const key = node.getAttribute("data-icon");
      node.innerHTML = iconMarkup(key);
    });
  }

  function safeUrl(raw) {
    const value = String(raw || "").trim();
    if (!value) return "#";
    if (
      value.startsWith("https://") ||
      value.startsWith("http://") ||
      value.startsWith("mailto:") ||
      value.startsWith("tel:") ||
      value.startsWith("./") ||
      value.startsWith("/")
    ) {
      return value;
    }
    if (value.includes("@") && !value.includes("/")) {
      return "mailto:" + value;
    }
    return "https://" + value;
  }

  function getInitials(name, fallback) {
    if (fallback && fallback.trim()) return fallback.trim().slice(0, 2).toUpperCase();
    const words = String(name || "")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (!words.length) return "··";
    if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
    return (words[0][0] + words[words.length - 1][0]).toUpperCase();
  }

  function showToast(message) {
    el.toast.textContent = message;
    el.toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.toast.classList.remove("is-visible");
    }, 2400);
  }

  async function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return;
    }
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    document.body.removeChild(ta);
  }

  /* --------------------------------------------------------------------------
     Render Main Page
     -------------------------------------------------------------------------- */
  function renderPage() {
    const theme = THEME_COLORS[state.theme] ? state.theme : "sage-linen";
    document.documentElement.setAttribute("data-theme", theme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute("content", THEME_COLORS[theme]);

    const profile = state.profile || {};
    const displayName = (profile.name || "").trim() || "Your Name";
    document.title = displayName + " — Links";

    // Edit button visibility
    const showEditBtn = isLocalPreview || wantsEditMode || Boolean(state.showEditButtonOnLive);
    el.openEditorBtn.classList.toggle("is-hidden", !showEditBtn);

    // Avatar
    const initials = getInitials(profile.name, profile.initials);
    el.avatarFallback.textContent = initials;
    if (profile.avatar && profile.avatar.trim()) {
      el.profileAvatar.src = profile.avatar.trim();
      el.profileAvatar.alt = displayName;
      el.profileAvatar.classList.remove("is-hidden");
      el.avatarFallback.classList.add("is-hidden");
    } else {
      el.profileAvatar.classList.add("is-hidden");
      el.avatarFallback.classList.remove("is-hidden");
    }

    el.profileName.textContent = displayName;

    const handle = (profile.handle || "").trim();
    el.profileHandle.textContent = handle;
    el.profileHandle.parentElement.classList.toggle("is-hidden", !handle);

    const location = (profile.location || "").trim();
    el.profileLocation.textContent = location;
    el.profileLocation.classList.toggle("is-hidden", !location);

    const bio = (profile.bio || "").trim();
    el.profileBio.textContent = bio;
    el.profileBio.classList.toggle("is-hidden", !bio);

    // Highlight / credential pills
    el.profileHighlights.innerHTML = "";
    const highlights = Array.isArray(profile.highlights)
      ? profile.highlights.map((h) => String(h || "").trim()).filter(Boolean)
      : [];
    el.profileHighlights.classList.toggle("is-hidden", highlights.length === 0);
    highlights.forEach((text) => {
      const pill = document.createElement("span");
      pill.className = "highlight-pill";
      pill.textContent = text;
      el.profileHighlights.appendChild(pill);
    });

    // Social row
    el.socialRow.innerHTML = "";
    const visibleSocials = (state.socials || []).filter((s) => s.visible !== false && s.url);
    el.socialRow.classList.toggle("is-hidden", visibleSocials.length === 0);

    visibleSocials.forEach((item) => {
      const a = document.createElement("a");
      a.className = "social-btn";
      a.href = safeUrl(item.url);
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.setAttribute("aria-label", item.label || item.icon || "Social link");
      a.title = item.label || item.icon || "";
      a.innerHTML = iconMarkup(item.icon);
      el.socialRow.appendChild(a);
    });

    // Main Links
    el.linksList.innerHTML = "";
    const visibleLinks = (state.links || []).filter((l) => l.visible !== false);

    visibleLinks.forEach((link, idx) => {
      const a = document.createElement("a");
      a.className = "link-card" + (link.featured ? " is-featured" : "");
      a.style.setProperty("--i", String(idx));
      a.href = safeUrl(link.url);
      a.target = "_blank";
      a.rel = "noopener noreferrer";

      const iconBox = document.createElement("span");
      iconBox.className = "link-icon-wrap";
      iconBox.innerHTML = iconMarkup(link.icon);

      const content = document.createElement("span");
      content.className = "link-content";

      const titleRow = document.createElement("span");
      titleRow.className = "link-title-row";

      const titleSpan = document.createElement("span");
      titleSpan.className = "link-title";
      titleSpan.textContent = link.title || "Untitled link";
      titleRow.appendChild(titleSpan);

      if (link.badge && link.badge.trim()) {
        const badge = document.createElement("span");
        badge.className = "link-badge";
        badge.textContent = link.badge.trim();
        titleRow.appendChild(badge);
      }

      content.appendChild(titleRow);

      if (link.subtitle && link.subtitle.trim()) {
        const sub = document.createElement("span");
        sub.className = "link-subtitle";
        sub.textContent = link.subtitle.trim();
        content.appendChild(sub);
      }

      const arrow = document.createElement("span");
      arrow.className = "link-arrow";
      arrow.innerHTML = iconMarkup("arrowUpRight");

      a.appendChild(iconBox);
      a.appendChild(content);
      a.appendChild(arrow);
      el.linksList.appendChild(a);
    });

    // Contact / Collabs Section
    const contact = state.contact || {};
    const showContact = contact.enabled !== false;
    el.contactSection.classList.toggle("is-hidden", !showContact);

    if (showContact) {
      const statusText = (contact.statusText || "").trim();
      el.contactStatus.textContent = statusText;
      el.contactStatusWrap.classList.toggle("is-hidden", !statusText);

      el.contactTitle.textContent = (contact.title || "").trim() || "Work together";

      const subText = (contact.subtitle || "").trim();
      el.contactSubtitle.textContent = subText;
      el.contactSubtitle.classList.toggle("is-hidden", !subText);

      const email = (contact.email || "").trim();
      el.contactEmailBtn.classList.toggle("is-hidden", !email);
      el.copyEmailBtn.classList.toggle("is-hidden", !email);
      if (email) {
        const subject = encodeURIComponent("Collaboration / Inquiry");
        el.contactEmailBtn.href = `mailto:${email}?subject=${subject}`;
        el.contactEmailLabel.textContent = (contact.emailButtonLabel || "").trim() || "Send an email";
        el.copyEmailText.textContent = email;
      }

      const dmUrl = (contact.dmUrl || "").trim();
      el.contactDmBtn.classList.toggle("is-hidden", !dmUrl);
      if (dmUrl) {
        el.contactDmBtn.href = safeUrl(dmUrl);
        el.contactDmLabel.textContent = (contact.dmButtonLabel || "").trim() || "DM on Instagram";
      }
    }

    // Footer
    const note = (state.footer && state.footer.note ? state.footer.note : "").trim();
    el.footerNote.textContent = note;
    el.footerNote.parentElement.classList.toggle("is-hidden", !note);
  }

  // Handle broken avatar gracefully
  el.profileAvatar.addEventListener("error", () => {
    el.profileAvatar.classList.add("is-hidden");
    el.avatarFallback.classList.remove("is-hidden");
  });

  /* --------------------------------------------------------------------------
     Top-level Interactions (Share & Copy Email)
     -------------------------------------------------------------------------- */
  el.shareBtn.addEventListener("click", async () => {
    const shareUrl = window.location.href.split("?")[0].split("#")[0];
    const title = (state.profile && state.profile.name) || "My Links";
    if (navigator.share) {
      try {
        await navigator.share({ title, url: shareUrl });
        return;
      } catch (err) {
        if (err && err.name === "AbortError") return;
      }
    }
    try {
      await copyText(shareUrl);
      showToast("Page link copied");
    } catch (_) {
      showToast("Copy link from your browser bar");
    }
  });

  el.copyEmailBtn.addEventListener("click", async () => {
    const email = (state.contact && state.contact.email || "").trim();
    if (!email) return;
    try {
      await copyText(email);
      el.copyEmailIcon.innerHTML = iconMarkup("check");
      el.copyEmailAction.textContent = "Copied";
      showToast("Email copied");
      clearTimeout(copyEmailTimer);
      copyEmailTimer = setTimeout(() => {
        el.copyEmailIcon.innerHTML = iconMarkup("copy");
        el.copyEmailAction.textContent = "Copy";
      }, 2200);
    } catch (_) {
      showToast("Could not copy email");
    }
  });

  /* --------------------------------------------------------------------------
     Visual Editor Drawer
     -------------------------------------------------------------------------- */
  function openEditor() {
    syncEditorFields();
    el.editorBackdrop.classList.remove("is-hidden");
    el.editorDrawer.classList.remove("is-hidden");
    el.editorDrawer.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeEditor() {
    el.editorBackdrop.classList.add("is-hidden");
    el.editorDrawer.classList.add("is-hidden");
    el.editorDrawer.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  el.openEditorBtn.addEventListener("click", openEditor);
  el.closeEditorBtn.addEventListener("click", closeEditor);
  el.editorBackdrop.addEventListener("click", closeEditor);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !el.editorDrawer.classList.contains("is-hidden")) {
      closeEditor();
    }
  });

  // Editor Tabs
  el.editorTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const target = tab.getAttribute("data-tab");
      el.editorTabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle("is-active", active);
        t.setAttribute("aria-selected", active ? "true" : "false");
      });
      el.editorPanels.forEach((p) => {
        p.classList.toggle("is-active", p.getAttribute("data-panel") === target);
      });
    });
  });

  function syncEditorFields() {
    const profile = state.profile || {};
    el.inputName.value = profile.name || "";
    el.inputHandle.value = profile.handle || "";
    el.inputLocation.value = profile.location || "";
    el.inputBio.value = profile.bio || "";
    el.inputHighlights.value = Array.isArray(profile.highlights)
      ? profile.highlights.join(", ")
      : "";
    el.inputAvatarUrl.value =
      profile.avatar && profile.avatar.startsWith("data:") ? "" : profile.avatar || "";
    el.editorAvatarPreview.src = profile.avatar || "./avatar.svg";

    const contact = state.contact || {};
    el.inputContactEnabled.checked = contact.enabled !== false;
    el.inputContactStatus.value = contact.statusText || "";
    el.inputContactTitle.value = contact.title || "";
    el.inputContactSubtitle.value = contact.subtitle || "";
    el.inputContactEmail.value = contact.email || "";
    el.inputContactEmailLabel.value = contact.emailButtonLabel || "";
    el.inputContactDmUrl.value = contact.dmUrl || "";
    el.inputContactDmLabel.value = contact.dmButtonLabel || "";

    el.inputFooterNote.value = (state.footer && state.footer.note) || "";

    renderThemeSwatches();
    renderEditorSocials();
    renderEditorLinks();
  }

  function updatePublishStatusUI(customText) {
    if (!el.publishStatus) return;
    if (customText) {
      el.publishStatus.textContent = customText;
      el.publishStatus.classList.remove("is-dirty");
      return;
    }
    if (isDirty) {
      el.publishStatus.textContent = "Unsaved changes — tap Publish live";
      el.publishStatus.classList.add("is-dirty");
    } else {
      el.publishStatus.textContent = "All changes live";
      el.publishStatus.classList.remove("is-dirty");
    }
  }

  function showPublishError(msg) {
    if (!el.publishError) return;
    if (!msg) {
      el.publishError.textContent = "";
      el.publishError.classList.add("is-hidden");
    } else {
      el.publishError.textContent = msg;
      el.publishError.classList.remove("is-hidden");
    }
  }

  function commitUpdate(shouldRebuildLists) {
    isDirty = true;
    persistDraft();
    renderPage();
    updatePublishStatusUI();
    showPublishError("");
    if (shouldRebuildLists === "socials") renderEditorSocials();
    if (shouldRebuildLists === "links") renderEditorLinks();
  }

  // Profile field listeners
  el.inputName.addEventListener("input", () => {
    state.profile.name = el.inputName.value;
    state.profile.initials = getInitials(el.inputName.value, "");
    commitUpdate();
  });
  el.inputHandle.addEventListener("input", () => {
    state.profile.handle = el.inputHandle.value;
    commitUpdate();
  });
  el.inputLocation.addEventListener("input", () => {
    state.profile.location = el.inputLocation.value;
    commitUpdate();
  });
  el.inputBio.addEventListener("input", () => {
    state.profile.bio = el.inputBio.value;
    commitUpdate();
  });
  el.inputHighlights.addEventListener("input", () => {
    state.profile.highlights = el.inputHighlights.value
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    commitUpdate();
  });
  el.inputAvatarUrl.addEventListener("input", () => {
    state.profile.avatar = el.inputAvatarUrl.value.trim();
    el.editorAvatarPreview.src = state.profile.avatar || "./avatar.svg";
    commitUpdate();
  });

  el.resetAvatarBtn.addEventListener("click", () => {
    state.profile.avatar = "./avatar.svg";
    el.inputAvatarUrl.value = "./avatar.svg";
    el.editorAvatarPreview.src = "./avatar.svg";
    commitUpdate();
    showToast("Restored botanical avatar");
  });

  // Upload & center-crop avatar photo cleanly to 420x420 JPEG
  el.avatarFileInput.addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 420;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = (img.height - side) / 2;
        ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.86);
        state.profile.avatar = dataUrl;
        el.editorAvatarPreview.src = dataUrl;
        el.inputAvatarUrl.value = "";
        commitUpdate();
        showToast("Photo updated");
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  });

  // Contact field listeners
  el.inputContactEnabled.addEventListener("change", () => {
    state.contact.enabled = el.inputContactEnabled.checked;
    commitUpdate();
  });
  el.inputContactStatus.addEventListener("input", () => {
    state.contact.statusText = el.inputContactStatus.value;
    commitUpdate();
  });
  el.inputContactTitle.addEventListener("input", () => {
    state.contact.title = el.inputContactTitle.value;
    commitUpdate();
  });
  el.inputContactSubtitle.addEventListener("input", () => {
    state.contact.subtitle = el.inputContactSubtitle.value;
    commitUpdate();
  });
  el.inputContactEmail.addEventListener("input", () => {
    state.contact.email = el.inputContactEmail.value;
    commitUpdate();
  });
  el.inputContactEmailLabel.addEventListener("input", () => {
    state.contact.emailButtonLabel = el.inputContactEmailLabel.value;
    commitUpdate();
  });
  el.inputContactDmUrl.addEventListener("input", () => {
    state.contact.dmUrl = el.inputContactDmUrl.value;
    commitUpdate();
  });
  el.inputContactDmLabel.addEventListener("input", () => {
    state.contact.dmButtonLabel = el.inputContactDmLabel.value;
    commitUpdate();
  });
  el.inputFooterNote.addEventListener("input", () => {
    state.footer = state.footer || {};
    state.footer.note = el.inputFooterNote.value;
    commitUpdate();
  });

  // Theme swatches
  function renderThemeSwatches() {
    el.themeGrid.querySelectorAll("[data-theme-pick]").forEach((btn) => {
      btn.classList.toggle("is-selected", btn.getAttribute("data-theme-pick") === state.theme);
    });
  }

  el.themeGrid.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-theme-pick]");
    if (!btn) return;
    state.theme = btn.getAttribute("data-theme-pick");
    renderThemeSwatches();
    commitUpdate();
  });

  // Icon select helper
  function createIconSelect(currentValue, onChange) {
    const select = document.createElement("select");
    select.className = "text-input";
    iconOptions.forEach((opt) => {
      const option = document.createElement("option");
      option.value = opt.value;
      option.textContent = opt.label;
      if (opt.value === currentValue) option.selected = true;
      select.appendChild(option);
    });
    select.addEventListener("change", () => onChange(select.value));
    return select;
  }

  function createMiniButton(iconKey, label, onClick, isDanger) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "mini-icon-btn" + (isDanger ? " is-danger" : "");
    btn.setAttribute("aria-label", label);
    btn.title = label;
    btn.innerHTML = iconMarkup(iconKey);
    btn.addEventListener("click", onClick);
    return btn;
  }

  // Editor Socials Repeater
  function renderEditorSocials() {
    el.editorSocialsList.innerHTML = "";
    const socials = state.socials || [];

    socials.forEach((item, index) => {
      const card = document.createElement("div");
      card.className = "repeater-card";

      const top = document.createElement("div");
      top.className = "repeater-top";

      const labelPreview = document.createElement("span");
      labelPreview.className = "repeater-title-preview";
      labelPreview.textContent = item.label || item.icon || "Social";

      const controls = document.createElement("div");
      controls.className = "repeater-controls";
      if (index > 0) {
        controls.appendChild(
          createMiniButton("chevronUp", "Move up", () => {
            [socials[index - 1], socials[index]] = [socials[index], socials[index - 1]];
            commitUpdate("socials");
          })
        );
      }
      if (index < socials.length - 1) {
        controls.appendChild(
          createMiniButton("chevronDown", "Move down", () => {
            [socials[index + 1], socials[index]] = [socials[index], socials[index + 1]];
            commitUpdate("socials");
          })
        );
      }
      controls.appendChild(
        createMiniButton(
          "trash",
          "Delete social",
          () => {
            socials.splice(index, 1);
            commitUpdate("socials");
          },
          true
        )
      );

      top.appendChild(labelPreview);
      top.appendChild(controls);

      const row = document.createElement("div");
      row.className = "field-row";

      const iconSelect = createIconSelect(item.icon, (val) => {
        item.icon = val;
        const found = iconOptions.find((o) => o.value === val);
        if (found) item.label = found.label;
        labelPreview.textContent = item.label;
        commitUpdate();
      });

      const urlInput = document.createElement("input");
      urlInput.type = "url";
      urlInput.className = "text-input";
      urlInput.placeholder = "https://...";
      urlInput.value = item.url || "";
      urlInput.addEventListener("input", () => {
        item.url = urlInput.value;
        commitUpdate();
      });

      row.appendChild(iconSelect);
      row.appendChild(urlInput);

      card.appendChild(top);
      card.appendChild(row);
      el.editorSocialsList.appendChild(card);
    });
  }

  el.addSocialBtn.addEventListener("click", () => {
    state.socials = state.socials || [];
    state.socials.push({
      id: "soc-" + Date.now(),
      label: "Instagram",
      icon: "instagram",
      url: "https://instagram.com/",
      visible: true
    });
    commitUpdate("socials");
  });

  // Editor Links Repeater
  function renderEditorLinks() {
    el.editorLinksList.innerHTML = "";
    const links = state.links || [];

    links.forEach((link, index) => {
      const card = document.createElement("div");
      card.className = "repeater-card";

      const top = document.createElement("div");
      top.className = "repeater-top";

      const preview = document.createElement("span");
      preview.className = "repeater-title-preview";
      preview.textContent = link.title || "Untitled link";

      const controls = document.createElement("div");
      controls.className = "repeater-controls";
      if (index > 0) {
        controls.appendChild(
          createMiniButton("chevronUp", "Move link up", () => {
            [links[index - 1], links[index]] = [links[index], links[index - 1]];
            commitUpdate("links");
          })
        );
      }
      if (index < links.length - 1) {
        controls.appendChild(
          createMiniButton("chevronDown", "Move link down", () => {
            [links[index + 1], links[index]] = [links[index], links[index + 1]];
            commitUpdate("links");
          })
        );
      }
      controls.appendChild(
        createMiniButton(
          "trash",
          "Delete link",
          () => {
            links.splice(index, 1);
            commitUpdate("links");
          },
          true
        )
      );

      top.appendChild(preview);
      top.appendChild(controls);

      const titleInput = document.createElement("input");
      titleInput.type = "text";
      titleInput.className = "text-input";
      titleInput.placeholder = "Link title";
      titleInput.value = link.title || "";
      titleInput.addEventListener("input", () => {
        link.title = titleInput.value;
        preview.textContent = link.title || "Untitled link";
        commitUpdate();
      });

      const subInput = document.createElement("input");
      subInput.type = "text";
      subInput.className = "text-input";
      subInput.placeholder = "Short subtitle (optional)";
      subInput.value = link.subtitle || "";
      subInput.addEventListener("input", () => {
        link.subtitle = subInput.value;
        commitUpdate();
      });

      const urlInput = document.createElement("input");
      urlInput.type = "url";
      urlInput.className = "text-input";
      urlInput.placeholder = "https://...";
      urlInput.value = link.url || "";
      urlInput.addEventListener("input", () => {
        link.url = urlInput.value;
        commitUpdate();
      });

      const metaRow = document.createElement("div");
      metaRow.className = "field-row";

      const iconSelect = createIconSelect(link.icon, (val) => {
        link.icon = val;
        commitUpdate();
      });

      const badgeInput = document.createElement("input");
      badgeInput.type = "text";
      badgeInput.className = "text-input";
      badgeInput.placeholder = "Badge (e.g. New)";
      badgeInput.value = link.badge || "";
      badgeInput.addEventListener("input", () => {
        link.badge = badgeInput.value;
        commitUpdate();
      });

      metaRow.appendChild(iconSelect);
      metaRow.appendChild(badgeInput);

      const toggles = document.createElement("div");
      toggles.className = "mini-toggles";

      const featuredLabel = document.createElement("label");
      featuredLabel.className = "mini-check";
      const featuredCb = document.createElement("input");
      featuredCb.type = "checkbox";
      featuredCb.checked = Boolean(link.featured);
      featuredCb.addEventListener("change", () => {
        link.featured = featuredCb.checked;
        commitUpdate();
      });
      featuredLabel.appendChild(featuredCb);
      featuredLabel.appendChild(document.createTextNode("Highlight card"));

      const visibleLabel = document.createElement("label");
      visibleLabel.className = "mini-check";
      const visibleCb = document.createElement("input");
      visibleCb.type = "checkbox";
      visibleCb.checked = link.visible !== false;
      visibleCb.addEventListener("change", () => {
        link.visible = visibleCb.checked;
        commitUpdate();
      });
      visibleLabel.appendChild(visibleCb);
      visibleLabel.appendChild(document.createTextNode("Visible"));

      toggles.appendChild(featuredLabel);
      toggles.appendChild(visibleLabel);

      card.appendChild(top);
      card.appendChild(titleInput);
      card.appendChild(subInput);
      card.appendChild(urlInput);
      card.appendChild(metaRow);
      card.appendChild(toggles);
      el.editorLinksList.appendChild(card);
    });
  }

  el.addLinkBtn.addEventListener("click", () => {
    state.links = state.links || [];
    state.links.unshift({
      id: "link-" + Date.now(),
      title: "New link",
      subtitle: "",
      url: "https://",
      icon: "sparkles",
      featured: false,
      badge: "",
      visible: true
    });
    commitUpdate("links");
  });

  /* --------------------------------------------------------------------------
     Export & Reset config.js
     -------------------------------------------------------------------------- */
  function buildConfigFileString() {
    const header = [
      "/**",
      " * Profile & Links Configuration",
      " * -------------------------------------------------------------",
      " * Generated from the built-in visual customizer.",
      " * Drop this file into your site folder to publish your changes.",
      " */",
      ""
    ].join("\n");
    return header + "window.PROFILE_CONFIG = " + JSON.stringify(state, null, 2) + ";\n";
  }

  el.downloadConfigBtn.addEventListener("click", () => {
    const content = buildConfigFileString();
    const blob = new Blob([content], { type: "application/javascript;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "config.js";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast("Downloaded config.js");
  });

  el.copyConfigBtn.addEventListener("click", async () => {
    try {
      await copyText(buildConfigFileString());
      showToast("Copied config.js to clipboard");
    } catch (_) {
      showToast("Could not copy — use Download instead");
    }
  });

  el.resetDraftBtn.addEventListener("click", () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (_) {
      // ignore
    }
    state = deepClone(baseConfig);
    isDirty = false;
    renderPage();
    syncEditorFields();
    updatePublishStatusUI();
    showPublishError("");
    showToast("Discarded unsaved changes");
  });

  // Live Publish via Cloudflare Pages Function (/api/save)
  if (hasLiveBackend && el.editorFooter) {
    el.editorFooter.classList.remove("is-hidden");
    try {
      const savedPin = sessionStorage.getItem(PIN_SESSION_KEY);
      if (savedPin) el.inputEditPin.value = savedPin;
    } catch (_) {
      // ignore
    }

    el.previewPageBtn.addEventListener("click", closeEditor);

    el.inputEditPin.addEventListener("input", () => {
      showPublishError("");
    });

    el.inputEditPin.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        el.publishLiveBtn.click();
      }
    });

    el.publishLiveBtn.addEventListener("click", async () => {
      const pin = (el.inputEditPin.value || "").trim();
      if (!pin) {
        showPublishError("Enter your edit passcode first.");
        el.inputEditPin.focus();
        return;
      }

      showPublishError("");
      el.publishLiveBtn.disabled = true;
      el.publishLiveLabel.textContent = "Publishing...";
      updatePublishStatusUI("Saving to Cloudflare...");

      try {
        const res = await fetch("/api/save", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-edit-pin": pin
          },
          body: JSON.stringify({ config: state })
        });
        const data = await res.json().catch(() => ({}));

        if (!res.ok) {
          if (res.status === 401) {
            try {
              sessionStorage.removeItem(PIN_SESSION_KEY);
            } catch (_) {}
            el.inputEditPin.focus();
            el.inputEditPin.select();
          }
          showPublishError(data.error || "Could not publish changes.");
          updatePublishStatusUI();
          return;
        }

        try {
          sessionStorage.setItem(PIN_SESSION_KEY, pin);
          localStorage.removeItem(STORAGE_KEY);
        } catch (_) {}

        baseConfig = deepClone(state);
        isDirty = false;
        updatePublishStatusUI("Published live ✓");
        showToast("Published live! Everyone can see your changes.");
      } catch (_) {
        showPublishError("Network error — check your connection and try again.");
        updatePublishStatusUI();
      } finally {
        el.publishLiveBtn.disabled = false;
        el.publishLiveLabel.textContent = "Publish live";
      }
    });
  }

  // Boot
  hydrateStaticIcons();
  renderPage();
  isDirty = JSON.stringify(state) !== JSON.stringify(baseConfig);
  updatePublishStatusUI();

  if (wantsEditMode) {
    openEditor();
  }
})();
