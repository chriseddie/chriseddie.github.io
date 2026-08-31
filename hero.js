// Hero: ambient waveform canvas + AI-style streaming intro bubble.
(function () {
	var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

	document.addEventListener("DOMContentLoaded", function () {
		initAmbience();
		initBubble();
		initAvatarTilt();
		initTimeline();
		initModal();
	});

	/* --- Detail modal: landing pages imported over the timeline ---------- */

	function initModal() {
		var overlay = document.getElementById("modalOverlay");
		var modal = document.getElementById("modal");
		var brand = document.getElementById("modalBrand");
		var body = document.getElementById("modalBody");
		var closeBtn = document.getElementById("modalClose");
		var list = document.querySelector(".tl-list");
		if (!overlay || !list) return;

		var cache = {};
		var lastFocus = null;
		var openSlug = null;

		// slug ("netflix") -> the timeline link that points at netflix.html
		function findLink(slug) {
			return list.querySelector('a[href="' + slug + '.html"]');
		}

		list.addEventListener("click", function (e) {
			var a = e.target.closest ? e.target.closest("a") : null;
			if (!a) return;
			var href = a.getAttribute("href") || "";
			if (!/^[a-z-]+\.html$/.test(href)) return; // external links pass through
			e.preventDefault();
			open(href.replace(".html", ""), true);
		});

		function load(slug) {
			if (cache[slug]) return Promise.resolve(cache[slug]);
			return fetch(slug + ".html", { cache: "no-cache" }).then(function (res) {
				if (!res.ok) throw new Error(res.status);
				return res.text();
			}).then(function (html) {
				var doc = new DOMParser().parseFromString(html, "text/html");
				var card = doc.querySelector(".card");
				if (!card) throw new Error("no content");
				// the page's header photo becomes the modal's hero image
				var top = card.querySelector(".img-top");
				var header = top ? top.getAttribute("src") : null;
				// strip standalone-page chrome the modal replaces
				var junk = card.querySelectorAll(
					".breadcrumb, .pagenav, .img-top, hr, .back-btn, .back-btn-top");
				Array.prototype.forEach.call(junk, function (el) { el.remove(); });
				// drop <br> spacers between blocks (keep the ones inside paragraphs)
				Array.prototype.forEach.call(card.querySelectorAll("br"), function (el) {
					if (el.parentElement.tagName !== "P") el.remove();
				});
				cache[slug] = { html: card.innerHTML, header: header };
				return cache[slug];
			});
		}

		function open(slug, push) {
			var link = findLink(slug);
			if (!link) return;
			load(slug).then(function (data) {
				var item = link.closest(".tl-item");
				var logo = item.querySelector(".tl-logo img");
				var title = item.querySelector(".tl-title");
				brand.innerHTML = "";
				if (data.header) {
					brand.style.setProperty("--brand-img", 'url("' + data.header + '")');
					brand.classList.add("has-image");
				} else {
					brand.style.removeProperty("--brand-img");
					brand.classList.remove("has-image");
				}
				// plates in images/headers/ are backgrounds only, so the logo
				// rides on top; older headers bake the branding in and stand alone
				var plate = data.header && data.header.indexOf("images/headers/") === 0;
				if (data.header && !plate) {
					/* header art stands alone */
				} else if (logo) {
					var mark = logo.cloneNode(true);
					// a brand can swap in a stacked lockup for the taller band
					var stack = mark.getAttribute("data-brand-stack");
					if (stack) {
						mark.setAttribute("src", stack);
						mark.removeAttribute("data-brand-stack");
						mark.classList.add("stacked");
					}
					brand.appendChild(mark);
				} else if (title) {
					var t = document.createElement("span");
					t.className = "modal-brand-title";
					t.textContent = title.textContent;
					brand.appendChild(t);
				}
				body.innerHTML = data.html;
				// innerHTML-inserted <video> needs a nudge to start in some browsers
				Array.prototype.forEach.call(body.querySelectorAll("video"), function (v) {
					v.muted = true;
					v.playsInline = true;
					addMuteToggle(v);
					if (!reduced) {
						var p = v.play();
						if (p && p.catch) p.catch(function () {});
					}
				});
				// meta line under the page title, reusing the card's meta
				var meta = item.querySelector(".tl-meta");
				if (meta && !body.querySelector(".case-meta")) {
					var m = meta.cloneNode(true);
					var h1 = body.querySelector("h1");
					if (h1) h1.insertAdjacentElement("afterend", m);
					else body.insertAdjacentElement("afterbegin", m);
				}
				// scale the (tall) work section about the point the user is
				// looking at, so the push-back reads as receding in place
				var work = document.querySelector(".work");
				if (work) {
					var wr = work.getBoundingClientRect();
					work.style.transformOrigin = "50% " + (window.innerHeight / 2 - wr.top) + "px";
				}
				overlay.hidden = false;
				document.documentElement.classList.add("modal-open");
				overlay.scrollTop = 0;
				setModalOrigin();
				requestAnimationFrame(function () {
					overlay.classList.add("open");
				});
				lastFocus = document.activeElement;
				closeBtn.focus();
				openSlug = slug;
				if (push) history.pushState({ modal: slug }, "", "#" + slug);
			}).catch(function () {
				window.location.href = slug + ".html"; // graceful fallback
			});
		}

		// Zoom about the part of the modal that's on screen: its own center
		// when it fits the viewport, otherwise the point under the viewport
		// center — so tall modals settle back instead of dropping in.
		function setModalOrigin() {
			var y = Math.min(
				modal.offsetHeight / 2,
				overlay.scrollTop + window.innerHeight / 2 - modal.offsetTop);
			modal.style.transformOrigin = "50% " + Math.max(y, 0) + "px";
		}

		function close(viaHistory) {
			if (openSlug === null) return;
			openSlug = null;
			setModalOrigin(); // exit zoom centers on what's currently visible
			overlay.classList.remove("open");
			document.documentElement.classList.remove("modal-open");
			// stop playback while the modal is closed
			Array.prototype.forEach.call(body.querySelectorAll("video"), function (v) {
				v.pause();
			});
			setTimeout(function () { overlay.hidden = true; }, 300);
			if (lastFocus) lastFocus.focus();
			if (!viaHistory && history.state && history.state.modal) history.back();
		}

		closeBtn.addEventListener("click", function () { close(false); });
		overlay.addEventListener("mousedown", function (e) {
			if (e.target === overlay) close(false);
		});
		document.addEventListener("keydown", function (e) {
			if (e.key === "Escape") close(false);
		});
		window.addEventListener("popstate", function (e) {
			if (e.state && e.state.modal) open(e.state.modal, false);
			else close(true);
		});

		// deep link: chriseddie.com/#netflix opens the modal directly
		var hash = window.location.hash.replace("#", "");
		if (hash && findLink(hash)) {
			history.replaceState({ modal: hash }, "", "#" + hash);
			open(hash, false);
		}
	}


	// Ghosted mute/unmute control pinned inside each video frame
	var ICON_OFF = '<svg class="icon-off" viewBox="0 0 24 24" aria-hidden="true"><path d="M16.5 12A4.5 4.5 0 0 0 14 7.97v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51A8.8 8.8 0 0 0 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3 3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06a8.94 8.94 0 0 0 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4 9.91 6.09 12 8.18V4z"/></svg>';
	var ICON_ON = '<svg class="icon-on" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 7.97v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/></svg>';

	function addMuteToggle(v) {
		var wrap = document.createElement("div");
		wrap.className = "video-wrap";
		v.parentNode.insertBefore(wrap, v);
		wrap.appendChild(v);

		var btn = document.createElement("button");
		btn.type = "button";
		btn.className = "video-mute";
		btn.setAttribute("aria-label", "Unmute video");
		btn.innerHTML = ICON_OFF + ICON_ON;
		btn.addEventListener("click", function () {
			v.muted = !v.muted;
			btn.classList.toggle("on", !v.muted);
			btn.setAttribute("aria-label", v.muted ? "Unmute video" : "Mute video");
			if (v.paused) {
				var p = v.play();
				if (p && p.catch) p.catch(function () {});
			}
		});
		wrap.appendChild(btn);
	}

	/* --- Timeline: gold scroll progress + topbar reveal ----------------- */

	function initTimeline() {
		var tl = document.getElementById("timeline");
		var fill = document.getElementById("tlFill");
		if (!tl || !fill) return;
		var topbar = document.getElementById("topbar");
		var hero = document.querySelector(".hero");
		var items = Array.prototype.slice.call(tl.querySelectorAll(".tl-item"));
		var endCap = document.querySelector(".tl-end");
		var ticking = false;

		// cards hide and fly in synced to the fill — only once JS is running
		if (!reduced) tl.classList.add("sync");

		function update() {
			ticking = false;
			// topography: 100% at the top, fading to 25% by the bottom of the fold
			if (hero) {
				var p = Math.min(window.scrollY / Math.max(hero.offsetHeight, 1), 1);
				document.body.style.setProperty("--topo-opacity", (1 - p * 0.75).toFixed(3));
			}
			// parallax: both fixed layers drift up as the page runs out,
			// the particles a touch further than the topography behind them
			if (!reduced) {
				var maxY = document.documentElement.scrollHeight - window.innerHeight;
				var far = maxY > 0 ? Math.min(window.scrollY / maxY, 1) : 0;
				document.body.style.setProperty("--parallax", (-far * 70).toFixed(1) + "px");
				document.body.style.setProperty("--parallax-far", (-far * 90).toFixed(1) + "px");
			}
			var rect = tl.getBoundingClientRect();
			// the line "paints" up to this viewport height as you scroll
			var playhead = window.innerHeight * 0.65;
			var fillH = Math.max(0, Math.min(playhead - rect.top, rect.height));
			// at the very bottom of the page, always complete the line
			var maxScroll = document.documentElement.scrollHeight - window.innerHeight;
			if (window.scrollY >= maxScroll - 2) fillH = rect.height;
			fill.style.height = fillH + "px";
			if (endCap) endCap.classList.toggle("lit", fillH >= rect.height - 1);
			for (var i = 0; i < items.length; i++) {
				var node = items[i].querySelector(".tl-node");
				var center = node.getBoundingClientRect().top + 6 - rect.top;
				items[i].classList.toggle("lit", center <= fillH);
			}
			if (topbar && hero) {
				topbar.classList.toggle("on", hero.getBoundingClientRect().bottom < 80);
			}
		}

		function onScroll() {
			if (!ticking) {
				ticking = true;
				requestAnimationFrame(update);
			}
		}

		window.addEventListener("scroll", onScroll, { passive: true });
		window.addEventListener("resize", onScroll);
		update();
	}

	/* --- Avatar hover: press in toward the cursor ----------------------- */

	function initAvatarTilt() {
		var wrap = document.querySelector(".hero-avatar-wrap");
		var el = wrap && wrap.querySelector(".hero-avatar");
		if (!el || reduced) return;
		var MAX = 8; // degrees of tilt at the token's edge

		wrap.addEventListener("mousemove", function (e) {
			var r = wrap.getBoundingClientRect();
			var dx = ((e.clientX - r.left) / r.width) * 2 - 1;  // -1 left … 1 right
			var dy = ((e.clientY - r.top) / r.height) * 2 - 1;  // -1 top … 1 bottom
			// signs chosen so the side under the cursor sinks away
			el.style.transform =
				"perspective(480px)" +
				" rotateX(" + (-dy * MAX).toFixed(2) + "deg)" +
				" rotateY(" + (dx * MAX).toFixed(2) + "deg)" +
				" scale(.98)";
		});

		wrap.addEventListener("mouseleave", function () {
			el.style.transform = "";
		});
	}

	/* --- Drifting particles over the topography image ------------------- */

	function initAmbience() {
		var canvas = document.getElementById("ambience");
		if (!canvas || !canvas.getContext) return;
		var ctx = canvas.getContext("2d");
		var w, h, particles = [];

		function spawn() {
			return {
				x: Math.random() * w,
				y: Math.random() * h,
				r: 0.7 + Math.random() * 1.5,
				gold: Math.random() < 0.3,
				base: 0.10 + Math.random() * 0.22,      // peak opacity
				tw: Math.random() * Math.PI * 2,        // twinkle phase
				twSpeed: 0.4 + Math.random() * 0.8,
				vx: (Math.random() - 0.5) * 0.10,
				vy: -0.03 - Math.random() * 0.10        // slow upward drift
			};
		}

		function resize() {
			var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
			w = canvas.clientWidth;
			h = canvas.clientHeight;
			canvas.width = Math.round(w * dpr);
			canvas.height = Math.round(h * dpr);
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			var count = Math.max(40, Math.min(110, Math.round((w * h) / 22000)));
			particles = [];
			for (var i = 0; i < count; i++) particles.push(spawn());
		}

		function draw(t, step) {
			ctx.clearRect(0, 0, w, h);
			for (var i = 0; i < particles.length; i++) {
				var p = particles[i];
				if (step) {
					p.x += p.vx * step;
					p.y += p.vy * step;
					if (p.y < -4) { p.y = h + 4; p.x = Math.random() * w; }
					if (p.x < -4) p.x = w + 4;
					else if (p.x > w + 4) p.x = -4;
				}
				var twinkle = 0.65 + 0.35 * Math.sin(t * 0.001 * p.twSpeed + p.tw);
				var alpha = p.base * twinkle;
				ctx.fillStyle = p.gold
					? "rgba(182, 141, 80, " + alpha + ")"
					: "rgba(255, 255, 255, " + alpha + ")";
				ctx.beginPath();
				ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
				ctx.fill();
			}
		}

		resize();
		window.addEventListener("resize", function () {
			resize();
			if (reduced) draw(4000, 0);
		});

		if (reduced) {
			draw(4000, 0); // static sprinkle, no motion
			return;
		}

		var visible = true;
		var last = null;
		function loop(t) {
			if (visible && !document.hidden) {
				// step is time-normalized so drift speed is framerate-independent
				var step = last === null ? 1 : Math.min((t - last) / 16.7, 4);
				draw(t, step);
			}
			last = t;
			requestAnimationFrame(loop);
		}
		requestAnimationFrame(loop);

		if ("IntersectionObserver" in window) {
			new IntersectionObserver(function (entries) {
				visible = entries[0].isIntersecting;
			}).observe(canvas);
		}
	}

	/* --- Streaming speech bubble ---------------------------------------- */

	function initBubble() {
		var bubble = document.getElementById("bubble");
		if (!bubble || reduced) return; // reduced motion: bubble is simply shown

		var words = [];
		wrapWords(bubble, words);
		// skip anything the layout hides (e.g. the sign-off line on mobile)
		// so the caret doesn't stall on words nobody can see
		words = words.filter(function (w) { return w.getClientRects().length > 0; });
		bubble.classList.add("typing", "hidden");
		var waveEl = bubble.querySelector(".bubble-wave");

		var caret = document.createElement("span");
		caret.className = "caret";
		caret.setAttribute("aria-hidden", "true");

		setTimeout(function () {
			bubble.classList.remove("hidden"); // pop in from the avatar
			setTimeout(function () { reveal(0); }, 450);
		}, 350);

		function reveal(i) {
			if (i >= words.length) {
				caret.remove();
				bubble.classList.remove("typing");
				return;
			}
			var word = words[i];
			word.classList.add("on");
			if (waveEl && waveEl.contains(word)) waveEl.classList.add("waving");
			word.insertAdjacentElement("afterend", caret);
			var delay = 26 + Math.random() * 42;
			var txt = word.textContent;
			if (/[.!?]$/.test(txt)) delay += 240;
			else if (/[,;:]$/.test(txt)) delay += 100;
			setTimeout(function () { reveal(i + 1); }, delay);
		}
	}

	// Wraps every word in span.tw (descending into links) so words can be
	// revealed one at a time. The DOM text stays intact for screen readers.
	function wrapWords(node, out) {
		Array.prototype.slice.call(node.childNodes).forEach(function (child) {
			if (child.nodeType === 3) {
				if (!child.textContent.trim()) return;
				var frag = document.createDocumentFragment();
				child.textContent.split(/(\s+)/).forEach(function (tok) {
					if (!tok) return;
					if (/^\s+$/.test(tok)) {
						frag.appendChild(document.createTextNode(tok));
					} else {
						var s = document.createElement("span");
						s.className = "tw";
						s.textContent = tok;
						frag.appendChild(s);
						out.push(s);
					}
				});
				node.replaceChild(frag, child);
			} else if (child.nodeType === 1) {
				wrapWords(child, out);
			}
		});
	}
})();
