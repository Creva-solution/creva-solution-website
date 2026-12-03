// Homepage stats (Projects Delivered, Happy Clients, Years of Experience): slot-machine style rolling digits.
// Each digit spins through 0-9 several times and settles on the final number; digits further right spin
// longer, so the number locks in from left to right.
//
// Markup: <span class="cs-stat-num" data-count="20" data-suffix="+">20+</span>
// "Happy Clients" also has data-stat="clients": its number is the count of rows in Admin Panel -> Clients
// (sent by dynamic-content.js). If that count is not available within 2.5s, the number in the HTML is used.
(function () {
    var nums = Array.prototype.slice.call(document.querySelectorAll('.cs-stat-num[data-count]'));
    if (!nums.length) return;

    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var BASE_SPINS = 3;          // full 0-9 turns for the leftmost digit
    var EXTRA_SPINS = 2;         // each digit to the right turns this many more times
    var BASE_MS = 1900;          // spin time of the leftmost digit
    var STEP_MS = 450;           // each digit to the right spins this much longer

    function setFinal(el, value) {
        el.setAttribute('data-count', String(value));
        el.setAttribute('aria-label', value + (el.getAttribute('data-suffix') || ''));
    }

    function build(el) {
        var value = String(parseInt(el.getAttribute('data-count'), 10) || 0);
        var suffix = el.getAttribute('data-suffix') || '';
        setFinal(el, value);
        if (reduceMotion) { el.textContent = value + suffix; return; }

        var odo = document.createElement('span');
        odo.className = 'cs-odo';
        odo.setAttribute('aria-hidden', 'true');
        var strips = [];
        value.split('').forEach(function (ch, i) {
            var d = parseInt(ch, 10);
            var spins = BASE_SPINS + i * EXTRA_SPINS;
            var win = document.createElement('span');
            win.className = 'cs-odo-digit';
            var strip = document.createElement('span');
            strip.className = 'cs-odo-strip';
            var html = '';
            for (var n = 0; n < spins * 10 + d + 1; n++) html += '<span>' + (n % 10) + '</span>';
            strip.innerHTML = html;
            win.appendChild(strip);
            odo.appendChild(win);
            strips.push({ strip: strip, stop: spins * 10 + d, ms: BASE_MS + i * STEP_MS });
        });
        if (suffix) {
            var s = document.createElement('span');
            s.className = 'cs-odo-suffix';
            s.textContent = suffix;
            odo.appendChild(s);
        }
        el.textContent = '';
        el.appendChild(odo);
        el.classList.add('cs-odo-ready');
        return strips;
    }

    function spin(strips) {
        if (!strips) return;
        // two frames so the browser paints the start position before the transition begins
        requestAnimationFrame(function () {
            requestAnimationFrame(function () {
                strips.forEach(function (s) {
                    s.strip.style.transitionDuration = s.ms + 'ms';
                    s.strip.style.transform = 'translateY(-' + s.stop + 'em)';
                });
            });
        });
    }

    function whenVisible(el, fn) {
        if (!('IntersectionObserver' in window)) { fn(); return; }
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (e) {
                if (e.isIntersecting) { io.disconnect(); fn(); }
            });
        }, { threshold: 0.4 });
        io.observe(el);
    }

    function start(el) {
        var strips = build(el);
        whenVisible(el, function () { spin(strips); });
    }

    nums.forEach(function (el) {
        if (el.getAttribute('data-stat') !== 'clients') { start(el); return; }

        var done = false;
        el.classList.add('cs-odo-wait');   // hide the placeholder number while the real count loads
        function go(count) {
            if (done) return;
            done = true;
            el.classList.remove('cs-odo-wait');
            if (typeof count === 'number' && count > 0) el.setAttribute('data-count', String(count));
            start(el);
        }
        if (typeof window.__crevaClientsCount === 'number') { go(window.__crevaClientsCount); return; }
        window.addEventListener('creva:clients-count', function (e) { go(e.detail); });
        setTimeout(function () { go(null); }, 2500);
    });
})();
