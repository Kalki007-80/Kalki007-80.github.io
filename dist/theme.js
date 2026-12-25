// Sets the theme before the page is drawn, so it never flashes. A file of its own, because the page policy blocks inline scripts.
try { var t = localStorage.getItem("guss-theme"); } catch (e) { /* storage is blocked */ }
document.documentElement.dataset.theme = t === "light" ? "light" : "dark";
// Another website may not show this one inside its own page, which is a common trick for fooling visitors.
if (window.top !== window.self) document.documentElement.style.display = "none";
