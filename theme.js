(function () {
	var saved = null;
	try { saved = localStorage.getItem("theme"); } catch (e) {}
	if (saved === "light") {
		document.documentElement.setAttribute("data-theme", "light");
	}

	function syncThemeColor() {
		var light = document.documentElement.getAttribute("data-theme") === "light";
		var meta = document.querySelector('meta[name="theme-color"]');
		if (!meta) {
			meta = document.createElement("meta");
			meta.name = "theme-color";
			document.head.appendChild(meta);
		}
		meta.content = light ? "#ECEEF1" : "#191919";
	}

	function toggleTheme() {
		var root = document.documentElement;
		var toLight = root.getAttribute("data-theme") !== "light";
		if (toLight) {
			root.setAttribute("data-theme", "light");
		} else {
			root.removeAttribute("data-theme");
		}
		try { localStorage.setItem("theme", toLight ? "light" : "dark"); } catch (e) {}
		syncThemeColor();
	}

	syncThemeColor();

	document.addEventListener("DOMContentLoaded", function () {
		var btn = document.createElement("button");
		btn.className = "theme-toggle";
		btn.type = "button";
		btn.setAttribute("aria-label", "Toggle light or dark mode");
		btn.innerHTML =
			'<svg class="icon-sun" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="M12 17a5 5 0 1 1 0-10 5 5 0 0 1 0 10zm0-2a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM11 1h2v3h-2V1zm0 19h2v3h-2v-3zM3.5 4.9l1.4-1.4 2.1 2.1-1.4 1.4-2.1-2.1zm13.5 13.5 1.4-1.4 2.1 2.1-1.4 1.4-2.1-2.1zm2.1-15 1.4 1.4-2.1 2.1-1.4-1.4 2.1-2.1zM5.6 16.9 7 18.3l-2.1 2.1-1.4-1.4 2.1-2.1zM23 11v2h-3v-2h3zM4 11v2H1v-2h3z"/></svg>' +
			'<svg class="icon-moon" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="M10 6a8 8 0 0 0 11.96 6.96A10 10 0 1 1 11.04 2.04 7.98 7.98 0 0 0 10 6zm-8 6a8 8 0 0 0 13.16 6.13A10 10 0 0 1 5.87 8.84 7.97 7.97 0 0 0 2 12z"/></svg>';
		btn.addEventListener("click", toggleTheme);
		document.body.appendChild(btn);

		// Day-of-week greeting (index footer)
		var dayEl = document.getElementById("myDay");
		if (dayEl) {
			var dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday",
				"Thursday", "Friday", "Saturday"];
			dayEl.innerHTML = dayNames[new Date().getDay()] + "!";
		}

		// Scroll reveals — skipped entirely for reduced-motion users
		var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
		if (!reduced && "IntersectionObserver" in window) {
			var rows = document.querySelectorAll(".flex-container, .content-child, .fig");
			var observer = new IntersectionObserver(function (entries) {
				entries.forEach(function (entry) {
					if (entry.isIntersecting) {
						entry.target.classList.add("in");
						observer.unobserve(entry.target);
					}
				});
			}, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
			rows.forEach(function (el) {
				el.classList.add("reveal");
				observer.observe(el);
			});
		}
	});
})();
