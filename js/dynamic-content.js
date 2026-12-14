// dynamic-content.js
// Fetches content from Supabase for the public website

document.addEventListener('DOMContentLoaded', async () => {
    // Home page testimonials scroll on their own, also when the CMS can't load
    const tmBox = document.getElementById('testimonials-container');
    if (tmBox) initTestimonialMarquee(tmBox);

    // 1. Check for Supabase Client
    if (typeof supabase === 'undefined' || !window.supabaseClient) {
        console.warn('Supabase client not initialized. CMS content cannot be loaded.');
        return;
    }
    const client = window.supabaseClient;

    // Loading placeholders on every live section at once (the lists below load one after another)
    [['clients-container', 'clients-scroll'], ['testimonials-container', 'testimonials'], ['portfolio-grid', 'portfolio'], ['team-container', 'team']]
        .forEach(([id, type]) => { const el = document.getElementById(id); if (el && hasPrerendered(el)) startLoading(el, type); });

    // 2. Load Clients (Partners)
    const clientsContainer = document.getElementById('clients-container');
    if (clientsContainer) {
        const clientsStatic = hasPrerendered(clientsContainer);
        if (!clientsStatic) showSkeleton(clientsContainer, 'clients-scroll'); // Show skeleton
        else startLoading(clientsContainer, 'clients-scroll'); // skeleton over the cards already in the HTML
        try {
            const { data: clients, error } = await client
                .from('clients')
                .select('*')
                .order('created_at', { ascending: false });

            if (error) throw error;

            shareClientsCount(clients ? clients.length : 0);

            stopLoading(clientsContainer);
            if (clients && clients.length > 0) {
                renderClients(clients, clientsContainer);
            } else if (!clientsStatic) {
                clientsContainer.innerHTML = ''; // Clear loading text
            }
        } catch (err) {
            console.error('Error loading clients:', err);
            shareClientsCount(null);
            if (!clientsStatic) clientsContainer.innerHTML = ''; // Hide on error
            stopLoading(clientsContainer); // no network: show the cards already in the HTML
        }
    }

    // 3. Load Testimonials
    const testimonialsContainer = document.getElementById('testimonials-container');
    if (testimonialsContainer) {
        const testimonialsStatic = hasPrerendered(testimonialsContainer);
        if (!testimonialsStatic) showSkeleton(testimonialsContainer, 'testimonials'); // Show skeleton
        else startLoading(testimonialsContainer, 'testimonials'); // skeleton over the cards already in the HTML
        try {
            const { data: testimonials, error } = await client
                .from('testimonials')
                .select('*')
                .order('created_at', { ascending: false }); // Limit? .limit(3)

            if (error) throw error;

            stopLoading(testimonialsContainer); // first, so the strip measures cards that are visible
            if (testimonials && testimonials.length > 0) {
                renderTestimonials(testimonials, testimonialsContainer);
            }
            if (!(testimonials && testimonials.length > 0) && !testimonialsStatic) {
                const section = testimonialsContainer.closest('section');
                if (section) section.style.display = 'none'; // no empty "What Our Clients Say" block
            }
        } catch (err) {
            console.error('Error loading testimonials:', err);
            stopLoading(testimonialsContainer); // no network: show the cards already in the HTML
            if (!testimonialsStatic) testimonialsContainer.innerHTML = '';
        }
    }

    // 4. Load Services (for services.html)
    const itContainer = document.getElementById('it-services-grid');
    const civilContainer = document.getElementById('civil-services-grid');

    if (itContainer || civilContainer) {
        if (itContainer) showSkeleton(itContainer, 'services');
        if (civilContainer) showSkeleton(civilContainer, 'services');

        try {
            const { data: services, error } = await client
                .from('services')
                .select('*')
                .order('created_at', { ascending: false });

            if (error) throw error;

            if (services && services.length > 0) {
                if (itContainer) {
                    const itServices = services.filter(s => s.category === 'IT' || s.category === 'IT Service');
                    renderServices(itServices, itContainer);
                }
                if (civilContainer) {
                    const civilServices = services.filter(s => s.category === 'Civil' || s.category === 'Civil Service');
                    renderServices(civilServices, civilContainer);
                }
            } else {
                if (itContainer) itContainer.innerHTML = '<p class="text-gray-500 col-span-3 text-center">No IT services listed.</p>';
                if (civilContainer) civilContainer.innerHTML = '<p class="text-gray-500 col-span-3 text-center">No Civil services listed.</p>';
            }

        } catch (err) {
            console.error('Error loading services:', err);
            const errorMsg = `<div class="col-span-3 text-center text-red-500 p-4 border border-red-100 rounded-lg bg-red-50"><p class="font-bold">Error loading services</p><p class="text-sm">${err.message}</p></div>`;
            if (itContainer) itContainer.innerHTML = errorMsg;
            if (civilContainer) civilContainer.innerHTML = errorMsg;
        }
    }

    // 5. Load Team Members (for about.html)
    const teamContainer = document.getElementById('team-container');
    if (teamContainer) {
        const teamStatic = hasPrerendered(teamContainer); // cards already written into the HTML (for search engines)
        if (!teamStatic) showSkeleton(teamContainer, 'team');
        try {
            const { data: team, error } = await client.from('team_members').select('*').order('created_at', { ascending: true });
            if (error) throw error;
            stopLoading(teamContainer);
            if (team && team.length > 0) {
                renderTeam(team, teamContainer);
            } else if (!teamStatic) {
                teamContainer.innerHTML = '<p class="tm-note">No team members listed yet.</p>';
            }
        } catch (err) {
            console.error('Error loading team:', err);
            stopLoading(teamContainer); // no network: show the cards already in the HTML
            if (!teamStatic) teamContainer.innerHTML = '<p class="tm-note">Team details could not be loaded right now. Please refresh the page.</p>';
        }
    }

    // 6. Dynamic Clients Page (clients.html)
    const itClientsGrid = document.getElementById('it-clients-grid');
    const civilClientsGrid = document.getElementById('civil-clients-grid');
    if (itClientsGrid || civilClientsGrid || document.getElementById('portfolio-grid')) {
        if (itClientsGrid) showSkeleton(itClientsGrid, 'clients-grid');
        if (civilClientsGrid) showSkeleton(civilClientsGrid, 'clients-grid');
        const portfolioGrid = document.getElementById('portfolio-grid');
        if (portfolioGrid) startLoading(portfolioGrid, 'portfolio');

        try {
            const { data: clients, error } = await client.from('clients').select('*').order('created_at', { ascending: false });
            if (error) throw error;
            if (portfolioGrid) stopLoading(portfolioGrid);
            if (clients && clients.length > 0) {
                renderPortfolioClients(clients);
                if (itClientsGrid) {
                    const itList = clients.filter(c => c.category === 'IT');
                    renderClientsGrid(itList, itClientsGrid);
                    hideIfEmpty(itList, itClientsGrid);
                }
                if (civilClientsGrid) {
                    const civilList = clients.filter(c => c.category === 'Civil');
                    renderClientsGrid(civilList, civilClientsGrid);
                    hideIfEmpty(civilList, civilClientsGrid);
                }
            } else {
                const noDataMsg = '<p class="text-gray-500 col-span-4 text-center">No clients listed.</p>';
                if (itClientsGrid) itClientsGrid.innerHTML = noDataMsg;
                if (civilClientsGrid) civilClientsGrid.innerHTML = noDataMsg;
            }
        } catch (err) {
            console.error('Error loading clients page:', err);
            if (portfolioGrid) stopLoading(portfolioGrid); // no network: show the cards already in the HTML
            const errorMsg = `<div class="col-span-4 text-center text-red-500 p-4 border border-red-100 rounded-lg bg-red-50"><p class="font-bold">Error loading clients</p><p class="text-sm">${err.message}</p></div>`;
            if (itClientsGrid) itClientsGrid.innerHTML = errorMsg;
            if (civilClientsGrid) civilClientsGrid.innerHTML = errorMsg;
        }
    }

});

// Home page client logos: continuous right-to-left marquee on every screen size.
// Slots visible: 2-3 (mobile), 3-4 (tablet), 5-7 (desktop). Pauses on hover/touch; swipe/drag scrolls it.
let clientState = { clients: null, container: null, raf: 0, width: 0, bound: false };

function clientSlots(clientCount) {
    const w = window.innerWidth;
    let n = w >= 1280 ? 7 : w >= 1024 ? 6 : w >= 768 ? 4 : w >= 640 ? 3 : 2;
    // One set must be wider than the viewport for a gap-free loop, so never use more slots than logos - 1.
    return Math.max(2, Math.min(n, clientCount - 1));
}

// Content written into the HTML by tools/update-sitemap.mjs so search engines and AI tools can read it without JavaScript.
// The homepage "Happy Clients" number (js/stats-counter.js) shows how many clients are in Admin Panel -> Clients.
function shareClientsCount(count) {
    window.__crevaClientsCount = count;
    window.dispatchEvent(new CustomEvent('creva:clients-count', { detail: count }));
}

function hasPrerendered(container) {
    return !!(container && container.querySelector('[data-prerendered]'));
}

// One review card in the style of a Google review: coloured initial, name, stars, then the full text.
// Stars use the testimonial's rating (1 to 5) when Admin Panel saves one, otherwise 5.
function testimonialCardHtml(item) {
    const name = String(item.name || 'Client').trim();
    const r = Math.round(Number(item.rating));
    const rating = r >= 1 && r <= 5 ? r : 5;
    const colors = ['#1a73e8', '#d93025', '#188038', '#e37400', '#9334e6', '#007b83'];
    let h = 0; for (const ch of name) h += ch.codePointAt(0);
    const stars = '★'.repeat(rating) + (rating < 5 ? `<span class="off">${'★'.repeat(5 - rating)}</span>` : '');
    return `<div class="gr-card">
        <div class="gr-head"><span class="gr-avatar" style="--gr-c:${colors[h % colors.length]}" aria-hidden="true">${escapeAttr(name.charAt(0).toUpperCase())}</span><p class="gr-name">${escapeAttr(name)}</p></div>
        <div class="gr-stars" role="img" aria-label="${rating} out of 5 stars">${stars}</div>
        <blockquote class="gr-text"><p>${escapeAttr(String(item.quote || '').trim())}</p></blockquote>
    </div>`;
}

function escapeAttr(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function renderClients(clients, container) {
    clientState.clients = clients;
    clientState.container = container;
    drawClients();

    if (!clientState.bound) {
        clientState.bound = true;
        let t;
        window.addEventListener('resize', () => {
            clearTimeout(t);
            t = setTimeout(() => {
                // Only rebuild when the width really changes (ignores mobile address-bar height changes).
                if (clientState.container && clientState.container.clientWidth !== clientState.width) drawClients();
            }, 200);
        });
    }
}

function drawClients() {
    const { clients, container } = clientState;
    if (!clients || !clients.length || !container) return;
    cancelAnimationFrame(clientState.raf);

    const item = (c, hidden) => {
        const name = escapeAttr((c.name || '').trim());
        const inner = c.logo_url
            ? `<img src="${escapeAttr(c.logo_url)}" alt="${hidden ? '' : name}" loading="lazy" decoding="async" draggable="false">`
            : `<span class="cl-text">${name}</span>`;
        return `<div class="cl-item"${hidden ? ' aria-hidden="true"' : ''}>${inner}</div>`;
    };
    const set = hidden => clients.map(c => item(c, hidden)).join('');

    // Three identical sets: the loop wraps inside the middle one, so there is never a visible jump.
    container.className = 'cl-wrap is-carousel';
    container.innerHTML = `<div class="cl-scroller" tabindex="0" aria-label="Client logos">${set(false)}${set(true)}${set(true)}</div>`;
    const el = container.querySelector('.cl-scroller');

    // Whole-pixel slot width => the set width is an exact integer and the wrap point is exact.
    const width = container.clientWidth;
    clientState.width = width;
    const slotW = Math.max(60, Math.round(width / clientSlots(clients.length)));
    container.style.setProperty('--cl-w', slotW + 'px');
    const setW = slotW * clients.length;

    let pos = setW;
    el.scrollLeft = pos;

    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const SPEED = 32; // px per second, right to left
    let paused = reduce;
    let resumeTimer;
    let last = performance.now();

    const pause = () => { paused = true; clearTimeout(resumeTimer); };
    const resume = delay => {
        if (reduce) return;
        clearTimeout(resumeTimer);
        resumeTimer = setTimeout(() => { pos = el.scrollLeft; paused = false; }, delay);
    };
    container.addEventListener('mouseenter', pause);
    container.addEventListener('mouseleave', () => resume(0));
    el.addEventListener('focusin', pause);
    el.addEventListener('focusout', () => resume(0));
    el.addEventListener('touchstart', pause, { passive: true });
    el.addEventListener('touchend', () => resume(1500), { passive: true });
    el.addEventListener('touchcancel', () => resume(1500), { passive: true });

    // While the user swipes, keep the position inside the middle set (identical sets, so the jump is invisible).
    el.addEventListener('scroll', () => {
        if (el.scrollLeft >= 2 * setW) el.scrollLeft -= setW;
        else if (el.scrollLeft < 0.5 * setW) el.scrollLeft += setW;
        if (paused) pos = el.scrollLeft;
    }, { passive: true });

    const frame = t => {
        const dt = Math.min(t - last, 100);
        last = t;
        if (!paused) {
            pos += (SPEED * dt) / 1000;
            if (pos >= 2 * setW) pos -= setW;
            el.scrollLeft = pos;
        }
        clientState.raf = requestAnimationFrame(frame);
    };
    clientState.raf = requestAnimationFrame(frame);
}

// What a review card shows (name, stars, text), to tell whether the live reviews differ from the HTML ones
function testimonialKey(fig) {
    const q = (sel) => { const el = fig.querySelector(sel); return el ? el.textContent.replace(/\s+/g, ' ').trim() : ''; };
    const stars = fig.querySelector('.gr-stars');
    return q('.gr-name') + '|' + (stars ? stars.getAttribute('aria-label') : '') + '|' + q('.gr-text');
}

function renderTestimonials(items, container) {
    // Same reviews as the cards already on the page: keep those, so the strip doesn't jump (layout shift)
    const shown = Array.from(container.querySelectorAll('figure')).filter(f => !f.hasAttribute('data-tm-clone'));
    const live = items.filter(item => String(item.quote || '').trim()).map(item => {
        const f = document.createElement('figure');
        f.innerHTML = testimonialCardHtml(item);
        return testimonialKey(f);
    });
    if (shown.length && shown.length === live.length && shown.every((f, i) => testimonialKey(f) === live[i])) return;

    container.innerHTML = ''; // Clear hardcoded

    // Every testimonial goes into the auto-scrolling strip (no AOS here: the strip moves the cards itself)
    items.forEach((item) => {
        if (!String(item.quote || '').trim()) return;
        const fig = document.createElement('figure');
        fig.className = 'h-full';
        fig.innerHTML = testimonialCardHtml(item);
        container.appendChild(fig);
    });

    // Re-init generic icons/animations if needed, though Lucide usually needs explicit re-run
    if (window.lucide) window.lucide.createIcons();
    initTestimonialMarquee(container);
}

// Home page testimonials: a strip that moves right to left on its own, one review after another without
// stopping. On a phone people swipe it like a photo gallery: a swipe left brings the next review, a swipe right
// the previous one. With a mouse they can drag it the same way. It stops while a finger is on it or the mouse
// is over it, and carries on shortly after they let go or move the mouse away.
// It moves the strip with a CSS transform (not the browser's scroll position), which behaves the same on every
// phone and browser. Vertical page scrolling still works over it (touch-action: pan-y).
// The real cards stay in the HTML for search engines; the copies added to make the loop seamless are hidden
// from screen readers and keyboard.
function initTestimonialMarquee(container) {
    if (container._tmRaf) cancelAnimationFrame(container._tmRaf);
    const old = container.querySelector(':scope > .tm-track');
    const cards = old
        ? Array.from(old.children).filter(el => !el.hasAttribute('data-tm-clone'))
        : Array.from(container.children).filter(el => !el.classList.contains('dc-skel'));
    if (!cards.length) return;

    const track = document.createElement('div');
    track.className = 'tm-track';
    cards.forEach(c => { c.removeAttribute('data-aos'); c.removeAttribute('data-aos-delay'); track.appendChild(c); });
    container.querySelectorAll(':scope > :not(.dc-skel)').forEach(el => el.remove());
    container.appendChild(track);
    container.classList.add('tm-ready');

    const addSet = () => cards.forEach(c => {
        const copy = c.cloneNode(true);
        copy.setAttribute('data-tm-clone', '');
        copy.setAttribute('aria-hidden', 'true');
        copy.inert = true;
        track.appendChild(copy);
    });
    // One full copy of the reviews after the real ones, plus more until a screen is always filled
    addSet();
    const setWidth = () => track.children[cards.length].offsetLeft - track.children[0].offsetLeft;
    let guard = 0;
    while (track.scrollWidth < setWidth() + container.clientWidth + 50 && guard++ < 8) addSet();

    // Where each real review starts, so a swipe can stop exactly at the next or previous one
    const stops = () => {
        const base = track.children[0].offsetLeft;
        return cards.map(c => c.offsetLeft - base);
    };

    const st = container._tm || (container._tm = { x: 0, held: false, anim: null });
    const SPEED = 40; // pixels a second
    const norm = (v) => { const w = setWidth(); return w > 0 ? ((v % w) + w) % w : 0; };
    const render = () => { track.style.transform = 'translate3d(' + (-norm(st.x)).toFixed(2) + 'px,0,0)'; };
    st.render = render;
    st.norm = norm;

    // Glide to the review that starts at "target" (used after a swipe)
    st.glideTo = (target) => {
        st.anim = { from: st.x, to: target, start: 0, dur: 350 };
    };
    st.nextStop = (dir) => {
        const w = setWidth();
        const x = norm(st.x);
        const list = stops();
        const all = list.concat(list.map(s => s + w)).concat(list.map(s => s - w));
        if (dir > 0) {
            const next = all.filter(s => s > x + 2).sort((a, b) => a - b)[0];
            return st.x + (next - x);
        }
        if (dir < 0) {
            const prev = all.filter(s => s < x - 2).sort((a, b) => b - a)[0];
            return st.x + (prev - x);
        }
        const near = all.sort((a, b) => Math.abs(a - x) - Math.abs(b - x))[0];
        return st.x + (near - x);
    };

    let last = 0;
    const tick = (now) => {
        const dt = last ? Math.min(100, now - last) : 0;
        last = now;
        if (st.anim) {
            if (!st.anim.start) st.anim.start = now;
            const p = Math.min(1, (now - st.anim.start) / st.anim.dur);
            const ease = 1 - Math.pow(1 - p, 3);
            st.x = st.anim.from + (st.anim.to - st.anim.from) * ease;
            if (p >= 1) { st.anim = null; st.x = norm(st.x); }
        } else if (!st.held && !st.drag && !document.hidden) {
            st.x = norm(st.x + SPEED * dt / 1000);
        }
        render();
        container._tmRaf = requestAnimationFrame(tick);
    };
    render();
    container._tmRaf = requestAnimationFrame(tick);

    // The listeners below are added once; they reach the current strip through st (st.render, st.nextStop,
    // st.glideTo), which every call of this function refreshes, so they keep working after a resize or reload
    if (container.dataset.tmBound) return;
    container.dataset.tmBound = '1';

    let resumeTimer;
    const hold = () => { clearTimeout(resumeTimer); st.held = true; };
    const release = (delay) => { clearTimeout(resumeTimer); resumeTimer = setTimeout(() => { st.held = false; }, delay); };

    // Swipe (finger) or drag (mouse), using pointer events with a fallback to touch events for old phones
    const start = (x, y, type) => {
        hold();
        st.anim = null;
        st.drag = { x0: x, y0: y, from: st.x, t0: Date.now(), type, dir: 0, lastX: x, lastT: Date.now(), v: 0 };
    };
    const move = (x, y, e) => {
        const d = st.drag;
        if (!d) return;
        const dx = x - d.x0, dy = y - d.y0;
        if (!d.dir) {
            if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
            d.dir = Math.abs(dx) > Math.abs(dy) ? 'h' : 'v';
            if (d.dir === 'h') container.classList.add('tm-dragging');
        }
        if (d.dir !== 'h') return; // up/down: let the page scroll
        if (e && e.cancelable) e.preventDefault();
        const now = Date.now();
        if (now > d.lastT) d.v = (x - d.lastX) / (now - d.lastT);
        d.lastX = x; d.lastT = now;
        st.x = d.from - dx;
        st.render();
    };
    const end = () => {
        const d = st.drag;
        if (!d) return;
        st.drag = null;
        container.classList.remove('tm-dragging');
        if (d.dir === 'h') {
            const dx = d.lastX - d.x0;
            // A swipe left shows the next review, a swipe right the previous one (like a photo gallery)
            let dir = 0;
            if (dx < -40 || d.v < -0.3) dir = 1;
            else if (dx > 40 || d.v > 0.3) dir = -1;
            st.glideTo(st.nextStop(dir));
            container._tmSuppressClick = true;
            setTimeout(() => { container._tmSuppressClick = false; }, 50);
        }
        // Mouse: carry on when the mouse leaves; finger: carry on shortly after it lifts
        if (d.type === 'mouse') { if (!container.matches(':hover')) release(0); }
        else release(1500);
    };

    if (window.PointerEvent) {
        container.addEventListener('pointerdown', (e) => {
            if (e.pointerType === 'mouse' && e.button !== 0) return;
            start(e.clientX, e.clientY, e.pointerType);
        });
        container.addEventListener('pointermove', (e) => {
            const d = st.drag;
            move(e.clientX, e.clientY, e);
            if (d && d.dir === 'h' && container.setPointerCapture && !d.captured) {
                try { container.setPointerCapture(e.pointerId); d.captured = true; } catch (_) {}
            }
        });
        container.addEventListener('pointerup', end);
        container.addEventListener('pointercancel', end);
        container.addEventListener('lostpointercapture', end);
        // Mouse only: stop while the mouse is over it (taps on phones also send these, so they are ignored there)
        container.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hold(); });
        container.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !st.drag) release(0); });
    } else {
        container.addEventListener('touchstart', (e) => { const t = e.touches[0]; start(t.clientX, t.clientY, 'touch'); }, { passive: true });
        container.addEventListener('touchmove', (e) => { const t = e.touches[0]; move(t.clientX, t.clientY, e); }, { passive: false });
        container.addEventListener('touchend', end);
        container.addEventListener('touchcancel', end);
        container.addEventListener('mousedown', (e) => { if (e.button === 0) { start(e.clientX, e.clientY, 'mouse'); e.preventDefault(); } });
        window.addEventListener('mousemove', (e) => { if (st.drag && st.drag.type === 'mouse') move(e.clientX, e.clientY, e); });
        window.addEventListener('mouseup', () => { if (st.drag && st.drag.type === 'mouse') end(); });
        container.addEventListener('mouseenter', hold);
        container.addEventListener('mouseleave', () => { if (!st.drag) release(0); });
    }
    // Don't follow a link or open anything by mistake at the end of a swipe
    container.addEventListener('click', (e) => { if (container._tmSuppressClick) { e.preventDefault(); e.stopPropagation(); } }, true);
    // Stop pictures and text from being dragged out of the strip
    container.addEventListener('dragstart', (e) => e.preventDefault());
    // Keyboard: stop while something inside has focus
    container.addEventListener('focusin', hold);
    container.addEventListener('focusout', () => release(0));

    let w = window.innerWidth, t;
    window.addEventListener('resize', () => {
        clearTimeout(t);
        t = setTimeout(() => { if (window.innerWidth !== w) { w = window.innerWidth; initTestimonialMarquee(container); } }, 250);
    });
}


function renderServices(items, container) {
    container.innerHTML = '';
    items.forEach((item, index) => {
        const div = document.createElement('div');
        div.setAttribute('data-aos', 'fade-up');
        div.setAttribute('data-aos-delay', (index * 100).toString());

        // Determine icon background color based on container/category context strictly for visuals if needed, 
        // but we can stick to the generic blue/orange theme used in the HTML.
        // Actually, let's detect category from item to set color:
        const isCivil = item.category.includes('Civil');
        const bgClass = isCivil ? 'bg-orange-100 text-orange-500 group-hover:bg-orange-500' : 'bg-blue-50 text-primary group-hover:bg-primary';
        const borderClass = isCivil ? 'hover:border-orange-100' : 'hover:border-blue-100';

        div.innerHTML = `
            <div class="h-full flex flex-col items-start p-8 border border-gray-100 ${borderClass} transition-colors group bg-white rounded-xl shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-300">
                <div class="w-14 h-14 rounded-xl ${bgClass} flex items-center justify-center mb-6 group-hover:text-white transition-colors duration-300">
                    <i data-lucide="${item.icon || 'star'}" class="w-7 h-7"></i>
                </div>
                <h3 class="text-xl font-bold font-heading text-dark mb-3 group-hover:text-primary transition-colors">
                    ${item.title}
                </h3>
                <p class="text-gray-600 mb-6 flex-grow leading-relaxed">${item.description}</p>
            </div>
         `;
        container.appendChild(div);
    });
    if (window.lucide) window.lucide.createIcons();
}

// Team cards (styles in css/team.css). Built with DOM APIs so names/bios are always shown as plain text.
function renderTeam(items, container) {
    container.innerHTML = '';
    const clean = (v) => String(v || '').trim();
    const safeUrl = (v) => /^https?:\/\//i.test(clean(v)) ? clean(v) : '';   // empty = icon hidden in the modal
    const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };

    items.forEach(member => {
        const name = clean(member.name);
        const role = clean(member.role);
        const photo = safeUrl(member.photo_url);

        const card = el('button', 'tm-card');
        card.type = 'button';
        card.setAttribute('aria-label', `View profile of ${name}${role ? ', ' + role : ''}`);

        const frame = el('div', 'tm-photo');
        const initials = () => {
            frame.textContent = '';
            frame.appendChild(el('span', 'tm-initials', name.split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase()));
        };
        if (photo) {
            const img = el('img');
            img.src = photo; img.alt = name; img.loading = 'lazy'; img.decoding = 'async'; img.width = 264; img.height = 330;
            img.addEventListener('error', initials, { once: true });
            frame.appendChild(img);
        } else {
            initials();
        }
        const label = el('div', 'tm-label');
        label.appendChild(el('h3', 'tm-name', name));
        if (role) label.appendChild(el('p', 'tm-role', role));
        card.append(frame, label);

        card.addEventListener('click', () => {
            if (!window.openTeamModal) return console.error('openTeamModal function not found');
            window.openTeamModal({
                name, role,
                image: photo || 'assets/creva-logo.svg',
                bio: clean(member.bio),
                linkedin: safeUrl(member.linkedin_url),
                instagram: safeUrl(member.instagram_url),
                facebook: safeUrl(member.facebook_url)
            });
        });
        container.appendChild(card);
    });
}

function renderClientsGrid(items, container) {
    container.innerHTML = '';
    items.forEach(client => {
        // Theme based on category
        const isCivil = client.category === 'Civil';
        const hoverBorder = isCivil ? 'hover:border-orange-100' : 'hover:border-blue-100';
        const shadowColor = isCivil ? 'hover:shadow-orange-500/5' : 'hover:shadow-blue-500/5';
        const textColor = isCivil ? 'group-hover:text-orange-500' : 'group-hover:text-primary';
        const bgOverlay = isCivil ? 'bg-orange-50/50' : 'bg-blue-50/50';

        const div = document.createElement('div');
        div.className = `group bg-white border border-gray-100 ${hoverBorder} rounded-2xl p-8 flex items-center justify-center h-48 transition-all duration-300 hover:shadow-lg ${shadowColor} hover:-translate-y-1 cursor-pointer relative overflow-hidden`;

        // Use addEventListener directly
        div.addEventListener('click', () => {
            if (window.openClientModal) {
                window.openClientModal({
                    name: client.name,
                    category: client.category,
                    review: client.description || '',
                    website: client.website_url || '#',
                    logo: client.logo_url || ''
                });
            }
        });

        let content = '';
        if (client.logo_url) {
            content = `<img src="${client.logo_url}" alt="${client.name}" class="relative z-10 max-h-28 max-w-full object-contain transition-all duration-300">`;
        } else {
            content = `<span class="relative z-10 text-lg font-bold text-gray-400 ${textColor} transition-colors duration-300">${client.name}</span>`;
        }

        div.innerHTML = `
            ${content}
            <div class="absolute inset-0 ${bgOverlay} opacity-0 group-hover:opacity-100 transition-opacity duration-300 transform scale-95 group-hover:scale-100 rounded-2xl"></div>
        `;
        container.appendChild(div);
    });
}

// Skeleton Loader Function
// Loading placeholders for sections whose cards are already written into the HTML (for search engines).
// The cards stay in the page but are hidden behind grey placeholder shapes until the live list arrives;
// if it can't load (no network), the placeholders go away and the cards from the HTML show.
function startLoading(container, type) {
    if (!container || container.querySelector(':scope > .dc-skel')) return;
    setTimeout(() => stopLoading(container), 8000); // slow network: show the cards in the HTML after 8 seconds
    const one = {
        'testimonials': `<div class="dc-skel-card bg-white rounded-xl p-5 flex flex-col">
                <div class="flex items-center mb-3"><div class="w-10 h-10 rounded-full skeleton mr-3"></div><div class="h-4 w-28 skeleton"></div></div>
                <div class="h-4 w-24 skeleton mb-4"></div>
                <div class="h-4 w-full skeleton mb-3"></div><div class="h-4 w-full skeleton mb-3"></div>
                <div class="h-4 w-full skeleton mb-3"></div><div class="h-4 w-2/3 skeleton"></div></div>`,
        'portfolio': `<div class="dc-skel-card bg-white rounded-2xl overflow-hidden">
                <div class="h-48 skeleton"></div><div class="p-6"><div class="h-4 w-24 skeleton mb-4"></div>
                <div class="h-5 w-1/2 skeleton mb-3"></div><div class="h-4 w-full skeleton mb-2"></div><div class="h-4 w-5/6 skeleton"></div></div></div>`,
        'clients-scroll': '<div class="w-32 h-16 skeleton rounded-lg"></div>',
        'team': `<div class="tm-card tm-skel"><div class="tm-photo skeleton"></div>
                <div class="tm-label"><div class="h-5 w-32 skeleton mb-2"></div><div class="h-4 w-24 skeleton"></div></div></div>`
    }[type] || '';
    const n = type === 'clients-scroll' ? 5 : type === 'team' ? 2 : 3;
    const skel = document.createElement('div');
    skel.className = 'dc-skel dc-skel-' + type;
    skel.setAttribute('aria-hidden', 'true');
    skel.innerHTML = Array(n).fill(one).join('');
    // Keep the section exactly as tall as the cards already in the HTML while the placeholders show, so the
    // page below doesn't jump when the placeholders come and go (Google counts that as layout shift)
    const h = container.offsetHeight;
    if (h > 0) {
        container.style.height = h + 'px';
        container.style.overflow = 'hidden';
        container.dataset.dcLock = '1';
    }
    container.classList.add('dc-loading');
    container.setAttribute('aria-busy', 'true');
    container.prepend(skel);
}

function stopLoading(container) {
    if (!container) return;
    container.querySelectorAll(':scope > .dc-skel').forEach(el => el.remove());
    container.classList.remove('dc-loading');
    container.removeAttribute('aria-busy');
    if (container.dataset.dcLock) {
        container.style.height = '';
        container.style.overflow = '';
        delete container.dataset.dcLock;
    }
}

function showSkeleton(container, type) {
    container.innerHTML = ''; // Clear previous content
    let skeletonHTML = '';
    const count = 3; // Default number of skeletons

    if (type === 'services') {
        const itemHTML = `
            <div class="h-full p-8 bg-white rounded-xl">
                <div class="w-14 h-14 rounded-xl skeleton mb-6"></div>
                <div class="h-6 w-3/4 skeleton mb-3"></div>
                <div class="h-4 w-full skeleton mb-2"></div>
                <div class="h-4 w-5/6 skeleton mb-6"></div>
            </div>
        `;
        skeletonHTML = Array(count).fill(itemHTML).join('');

    } else if (type === 'testimonials') {
        const itemHTML = `
            <div class="bg-white rounded-xl p-8 h-full">
               <div class="h-4 w-full skeleton mb-2"></div>
               <div class="h-4 w-full skeleton mb-2"></div>
               <div class="h-4 w-2/3 skeleton mb-6"></div>
               <div class="flex items-center pt-6">
                   <div class="w-14 h-14 rounded-full skeleton mr-4"></div>
                   <div>
                       <div class="h-4 w-32 skeleton mb-2"></div>
                       <div class="h-3 w-20 skeleton"></div>
                   </div>
               </div>
            </div>
        `;
        skeletonHTML = Array(count).fill(itemHTML).join('');

    } else if (type === 'team') {
        const itemHTML = `
            <div class="tm-card tm-skel" aria-hidden="true">
                <div class="tm-photo skeleton"></div>
                <div class="tm-label"><div class="h-5 w-32 skeleton mb-2"></div><div class="h-4 w-24 skeleton"></div></div>
            </div>
        `;
        skeletonHTML = Array(3).fill(itemHTML).join('');

    } else if (type === 'clients-grid') {
        const itemHTML = `
            <div class="bg-white rounded-2xl p-8 flex items-center justify-center h-48">
                <div class="w-32 h-16 skeleton rounded-lg"></div>
            </div>
        `;
        skeletonHTML = Array(4).fill(itemHTML).join('');

    } else if (type === 'clients-scroll') {
        // Horizontal scroll skeleton
        const itemHTML = `
            <div class="flex items-center gap-16 md:gap-32 px-16">
                 ${Array(5).fill('<div class="w-32 h-16 skeleton rounded-lg"></div>').join('')}
            </div>
        `;
        skeletonHTML = itemHTML;
        // Adjust container for simple flex display momentarily
        container.className = "flex w-full overflow-hidden py-4 justify-center opacity-50";
    }

    container.innerHTML = skeletonHTML;
}


// ---------- Portfolio page ----------
// Portfolio cards are built only from real client records (logo, name, category and the client's own words).
function renderPortfolioClients(clients) {
    const grid = document.getElementById('portfolio-grid');
    if (!grid) return;
    grid.querySelectorAll('[data-prerendered]').forEach(el => el.remove());
    clients.filter(c => (c.description || '').trim()).forEach((c, i) => {
        const civil = c.category === 'Civil';
        const desc = c.description.trim();
        const tag = civil ? 'Civil Services' : (/web/i.test(desc) ? 'Web Development' : 'IT Services');
        const name = escapeAttr((c.name || '').trim());
        const cta = c.website_url
            ? `<a class="pf-cta" href="${escapeAttr(c.website_url)}" target="_blank" rel="noopener noreferrer">View Project <i data-lucide="arrow-up-right" class="w-4 h-4"></i></a>`
            : `<a class="pf-cta" href="contact.html">Start a Similar Project <i data-lucide="arrow-right" class="w-4 h-4"></i></a>`;
        const media = c.logo_url
            ? `<img src="${escapeAttr(c.logo_url)}" alt="${name} logo" loading="lazy" decoding="async">`
            : `<span class="pf-media-name">${name}</span>`;
        const el = document.createElement('article');
        el.className = 'pf-card';
        el.dataset.cat = civil ? 'civil' : 'it';
        el.innerHTML = `
            <div class="pf-media pf-media-logo">${media}<div class="pf-overlay">${cta}</div></div>
            <div class="pf-body">
                <span class="pf-chip${civil ? ' pf-chip-civil' : ''}">${tag}</span>
                <h3>${name}</h3>
                <p class="pf-quote">\u201C${escapeAttr(desc)}\u201D</p>
            </div>`;
        grid.appendChild(el);
    });
    if (window.lucide) window.lucide.createIcons();
    applyPortfolioFilter();
}

function applyPortfolioFilter() {
    const active = document.querySelector('.pf-filter.is-active');
    const f = active ? active.dataset.filter : 'all';
    let shown = 0;
    document.querySelectorAll('#portfolio-grid .pf-card').forEach(card => {
        const show = f === 'all' || card.dataset.cat === f;
        card.hidden = !show;
        if (show) shown++;
    });
    const empty = document.getElementById('portfolio-empty');
    if (empty) empty.hidden = shown > 0;
}

document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.pf-filter').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.pf-filter').forEach(b => {
                const on = b === btn;
                b.classList.toggle('is-active', on);
                b.setAttribute('aria-pressed', String(on));
            });
            applyPortfolioFilter();
        });
    });
});

// Hide a client section that has no clients, so the page has no empty headed blocks.
function hideIfEmpty(list, grid) {
    const section = grid && grid.closest('section');
    if (section && !list.length) section.style.display = 'none';
}
