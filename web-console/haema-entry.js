// @editedBy SherrySherry 2027-01-02
// @editedBy SherrySherry 2026-12-27
// @editedBy SherrySherry 2026-12-24
// @editedBy SherrySherry 2026-12-21
// @editedBy SherrySherry 2026-12-20
// @editedBy SherrySherry 2026-12-19
// @editedBy SherrySherry 2026-12-16
// @editedBy SherrySherry 2026-12-14
// @editedBy SherrySherry 2026-12-03
// @editedBy YAONG1230 2026-12-03
// @editedBy SherrySherry 2026-11-30
(() => {
    const MOBILE_CONSOLE_ENABLED = false;
    const isMobileDevice = navigator.userAgentData?.mobile === true ||
        /Android|iPhone|iPad|iPod|Windows Phone/i.test(navigator.userAgent) ||
        (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

    if (!MOBILE_CONSOLE_ENABLED && isMobileDevice) {
        document.documentElement.style.visibility = "hidden";
        location.replace("./mobile-notice.html");
        return;
    }

    if (!isMobileDevice) document.documentElement.classList.add("desktop-device");
    // Load the console only after the entry decision and its mount point are ready.
    document.addEventListener("DOMContentLoaded", () => {
        if (new URLSearchParams(location.search).get("preview") === "conversation") {
            void import("./haema-conversation-session.js?v=20270102-thunder-memory").then(module =>
                module.previewConversation(document.getElementById("app"), "main"));
            return;
        }
        const entry = document.createElement("script");
        entry.type = "module";
        entry.src = "./web-console/haema-bootstrap.mjs?v=20270102-thunder-maintenance-17941deb";
        document.body.append(entry);
    }, { once: true });
})();
