const toggle = document.querySelector(".menu-toggle");
const nav = document.querySelector(".nav");

toggle?.addEventListener("click", () => {
  const isOpen = nav.classList.toggle("open");
  toggle.setAttribute("aria-expanded", String(isOpen));
});

nav?.querySelectorAll("a").forEach((link) =>
  link.addEventListener("click", () => {
    nav.classList.remove("open");
    toggle?.setAttribute("aria-expanded", "false");
  }),
);

// Language Toggle
const languageToggle = document.querySelector(".language-toggle");
const languagePreferenceKey = "nccuncaf-language";

const setLanguage = (useChinese) => {
  document.documentElement.classList.toggle("zh-mode", useChinese);
  document.body.classList.toggle("zh-mode", useChinese);
  languageToggle?.setAttribute("aria-pressed", String(useChinese));
};

try {
  setLanguage(localStorage.getItem(languagePreferenceKey) === "zh");
} catch {
  // Keep the default language if browser storage is unavailable.
  setLanguage(false);
}

languageToggle?.addEventListener("click", () => {
  const chineseMode = !document.body.classList.contains("zh-mode");
  setLanguage(chineseMode);

  try {
    localStorage.setItem(languagePreferenceKey, chineseMode ? "zh" : "en");
  } catch {
    // The current page switches even if browser storage is unavailable.
  }
});

const teamDetailsDialog = document.querySelector(".team-details-dialog");
const teamDetailsPhoto = document.querySelector(".team-details-dialog__photo");
const teamDetailsName = document.querySelector("#team-details-name");
const teamDetailsTitle = document.querySelector(".team-details-dialog__title");
const teamDetailsBio = document.querySelector(".team-details-dialog__bio");

document.querySelectorAll(".team-member").forEach((member) => {
  const memberPhoto = member.querySelector(
    ".team-member-photo, .team-photo-placeholder",
  );
  const memberName = member.querySelector(".team-member-copy h2");

  if (!memberPhoto || !memberName || !teamDetailsDialog) return;

  const openTeamDetails = () => {
    const memberTitle = member.querySelector(".team-member-title");
    const memberBio = member.querySelectorAll(
      ".team-member-copy > p:not(.team-member-title)",
    );

    teamDetailsPhoto?.replaceChildren(memberPhoto.cloneNode(true));
    if (teamDetailsName) teamDetailsName.textContent = memberName.textContent;
    if (teamDetailsTitle) {
      teamDetailsTitle.textContent = memberTitle?.textContent.trim() || "";
    }
    teamDetailsBio?.replaceChildren(
      ...[...memberBio].map((paragraph) => paragraph.cloneNode(true)),
    );
    teamDetailsDialog.showModal();
  };

  memberPhoto.dataset.teamDetailsTrigger = "true";
  memberPhoto.tabIndex = 0;
  memberPhoto.setAttribute("role", "button");
  memberPhoto.setAttribute(
    "aria-label",
    `View details for ${memberName.textContent}`,
  );
  memberPhoto.addEventListener("click", openTeamDetails);
  memberPhoto.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openTeamDetails();
    }
  });
});

document
  .querySelector("[data-team-details-close]")
  ?.addEventListener("click", () => {
    teamDetailsDialog?.close();
  });

teamDetailsDialog?.addEventListener("click", (event) => {
  if (event.target === teamDetailsDialog) teamDetailsDialog.close();
});

document.querySelectorAll('a[href="#top"]').forEach((link) => {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
});

const concertTimer = document.querySelector(".centennial__countdown");
if (concertTimer) {
  const concertStart = Date.parse("2027-01-16T23:00:00Z");
  const digits = concertTimer.querySelectorAll("[data-cd]");
  function updateConcertTimer() {
    const remaining = concertStart - Date.now();
    if (remaining <= 0) {
      concertTimer.hidden = true;
      return;
    }
    const seconds = Math.floor(remaining / 1000);
    const parts = {
      d: Math.floor(seconds / 86400),
      h: Math.floor(seconds / 3600) % 24,
      m: Math.floor(seconds / 60) % 60,
      s: seconds % 60
    };
    for (const digit of digits) {
      digit.textContent = String(parts[digit.dataset.cd]).padStart(2, "0");
    }
    window.setTimeout(updateConcertTimer, remaining % 1000 + 1);
  }
  updateConcertTimer();
}

const galleryFilters = document.querySelector(".gallery-filters");
if (galleryFilters) {
  const entries = galleryFilters.parentElement.querySelectorAll("[data-event]");
  const buttons = galleryFilters.querySelectorAll("[data-filter]");
  const observer = "IntersectionObserver" in window
    ? new IntersectionObserver((changes) => {
        for (const change of changes) {
          if (change.isIntersecting && !change.target.hidden) {
            change.target.classList.add("is-entering");
            observer.unobserve(change.target);
          }
        }
      })
    : null;

  function showEvent(selected) {
    for (const button of buttons) {
      button.setAttribute("aria-pressed", String(button.dataset.filter === selected));
    }
    for (const entry of entries) {
      entry.hidden = selected !== "all" && entry.dataset.event !== selected;
      if (entry.matches("figure")) {
        observer?.unobserve(entry);
        entry.classList.remove("is-entering");
        if (!entry.hidden) observer?.observe(entry);
      }
    }
  }

  galleryFilters.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-filter]");
    if (button && button.getAttribute("aria-pressed") !== "true") {
      showEvent(button.dataset.filter);
    }
  });
  showEvent("all");
  galleryFilters.hidden = false;
}
