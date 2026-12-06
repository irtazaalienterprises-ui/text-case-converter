/**
 * Shared Utilities for Text Case Converter & Text Tools
 */

function copyToClipboard(text, buttonElement) {
    if (!text) return;

    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => {
            showCopyFeedback(buttonElement);
        }).catch(() => {
            fallbackCopy(text, buttonElement);
        });
    } else {
        fallbackCopy(text, buttonElement);
    }
}

function fallbackCopy(text, buttonElement) {
    const textArea = document.createElement("textarea");
    textArea.value = text;
    document.body.appendChild(textArea);
    textArea.select();
    try {
        document.execCommand("copy");
        showCopyFeedback(buttonElement);
    } catch (err) {
        console.error("Copy failed", err);
    }
    document.body.removeChild(textArea);
}

function showCopyFeedback(buttonElement) {
    if (!buttonElement) return;
    const originalText = buttonElement.textContent;
    buttonElement.textContent = "Copied!";
    buttonElement.classList.add("copied");
    setTimeout(() => {
        buttonElement.textContent = originalText;
        buttonElement.classList.remove("copied");
    }, 1500);
}

function downloadTextFile(filename, content) {
    if (!content) return;
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename || "text-tool-output.txt";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
}

function calculateTextStats(text) {
    const raw = text || "";
    const trimmed = raw.trim();

    const charsWithSpaces = raw.length;
    const charsNoSpaces = raw.replace(/\s/g, "").length;

    const words = trimmed ? trimmed.split(/\s+/).length : 0;

    // Accurate sentence counting handling abbreviations & punctuation
    let sentences = 0;
    if (trimmed) {
        const sanitized = trimmed.replace(/(?:Mr|Mrs|Ms|Dr|Prof|Sr|Jr|vs|etc|e\.g|i\.e)\./gi, "$1_DOT_");
        const matches = sanitized.match(/[^.!?\s][^.!?]*[.!?]+(?=\s|$)/g);
        sentences = matches ? matches.length : 1;
    }

    const paragraphs = trimmed ? raw.split(/\n+/).filter(p => p.trim().length > 0).length : 0;
    const lines = raw ? raw.split(/\r?\n/).length : 0;

    return {
        charsWithSpaces,
        charsNoSpaces,
        words,
        sentences,
        paragraphs,
        lines
    };
}

// Highlight active nav item automatically
document.addEventListener("DOMContentLoaded", () => {
    const currentPath = window.location.pathname.split("/").pop() || "index.html";
    const navLinks = document.querySelectorAll("nav a");
    navLinks.forEach(link => {
        const href = link.getAttribute("href");
        if (href === currentPath || (currentPath === "" && href === "index.html")) {
            link.classList.add("active");
        }
    });
});

// Cookie consent banner
// Shows a small bottom bar until the visitor accepts or declines.
// The choice is stored in localStorage so the banner stays hidden on later visits.
(function () {
    var CHOICE_KEY = "tct-cookie-choice";

    function getChoice() {
        try {
            return window.localStorage.getItem(CHOICE_KEY);
        } catch (err) {
            return null;
        }
    }

    function applyAcceptedConsent() {
        if (typeof gtag === "function") {
            gtag("consent", "update", { "analytics_storage": "granted" });
        }
    }

    function saveChoice(choice) {
        try {
            window.localStorage.setItem(CHOICE_KEY, choice);
        } catch (err) {
            // Storage unavailable (for example private mode): the banner simply shows again next visit.
        }
    }

    function showBanner() {
        if (getChoice()) {
            return;
        }

        var style = document.createElement("style");
        style.textContent = [
            "#cookie-banner { position: fixed; left: 0; right: 0; bottom: 0; z-index: 1000; background: #07111f; color: #f5f7fb; border-top: 1px solid rgba(110, 231, 255, 0.35); padding: 14px 18px; display: flex; flex-wrap: wrap; align-items: center; gap: 12px 16px; font-size: 14px; line-height: 1.5; box-shadow: 0 -4px 24px rgba(0, 0, 0, 0.35); }",
            "#cookie-banner p { margin: 0; flex: 1 1 260px; }",
            "#cookie-banner a { color: #6ee7ff; }",
            "#cookie-banner .cookie-banner-buttons { display: flex; gap: 10px; flex: 0 0 auto; }",
            "#cookie-banner .cookie-btn { cursor: pointer; border-radius: 8px; padding: 8px 18px; font-size: 14px; font-weight: 600; }",
            "#cookie-banner .cookie-accept { background: #6ee7ff; color: #06101d; border: 1px solid #6ee7ff; }",
            "#cookie-banner .cookie-decline { background: transparent; color: #f5f7fb; border: 1px solid #9eabc0; }",
            "@media (max-width: 650px) { #cookie-banner { padding: 12px 14px; } #cookie-banner .cookie-banner-buttons { flex: 1 1 100%; } #cookie-banner .cookie-btn { flex: 1; } }"
        ].join("\n");
        document.head.appendChild(style);

        var banner = document.createElement("div");
        banner.id = "cookie-banner";
        banner.setAttribute("role", "dialog");
        banner.setAttribute("aria-label", "Cookie consent");
        banner.innerHTML = "<p>We use cookies to understand how visitors use this site and improve it. You can read more in our <a href=\"privacy-policy.html\">Privacy policy</a>.</p>" +
            "<div class=\"cookie-banner-buttons\">" +
            "<button type=\"button\" class=\"cookie-btn cookie-accept\">Accept</button>" +
            "<button type=\"button\" class=\"cookie-btn cookie-decline\">Decline</button>" +
            "</div>";
        document.body.appendChild(banner);

        banner.querySelector(".cookie-accept").addEventListener("click", function () {
            saveChoice("accepted");
            applyAcceptedConsent();
            banner.remove();
        });
        banner.querySelector(".cookie-decline").addEventListener("click", function () {
            saveChoice("declined");
            banner.remove();
        });
    }

    // A returning visitor who already accepted: re-apply consent immediately.
    if (getChoice() === "accepted") {
        applyAcceptedConsent();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", showBanner);
    } else {
        showBanner();
    }
})();
