import styles from '../../styles/Landing.module.css';
import { PHONE_HEIGHT, createPhones } from './phones';

const clamp = (value) => Math.min(1, Math.max(0, value));
/** How far `p` has gone from `from` to `to`, 0 to 1. */
const part = (p, from, to) => clamp((p - from) / (to - from));
const easeOut = (t) => 1 - (1 - t) ** 3;
const easeInOut = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

const COUNTRIES = 35;
const BOOKS_OF_YEAR = 24;
/** The phones sway while the reader scrolls and a little after, then the page stops drawing. */
const SWAY_AFTER_SCROLL = 4000;
/** The sway is slow, it does not need every frame of the screen. */
const SWAY_FRAME = 1000 / 31;
const DECK_EVERY = 2800;
/** Where the stamps lie on the card: left in percent, top in pixels, turn in degrees. */
const STAMPS = [[-4, 150, -9], [34, 118, 6], [62, 170, -5], [8, 262, 5], [46, 280, -8]];

/**
 * The movement of the landing page. Frames are drawn only while something moves: a scroll, a settling scene, the sway after it.
 * Returns what stops everything and frees the video card.
 */
export function startScenes(page, { lang, units, screens }) {
  const one = (name, root = page) => root.querySelector(`.${styles[name]}`);
  const all = (name, root = page) => [...root.querySelectorAll(`.${styles[name]}`)];
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const narrow = () => window.innerWidth <= 820;
  const rules = new Intl.PluralRules(lang);
  const stops = [];
  const listen = (target, name, handler, options) => {
    target.addEventListener(name, handler, options);
    stops.push(() => target.removeEventListener(name, handler, options));
  };
  const watch = (elements, handler, options) => {
    const observer = new IntersectionObserver((entries) => entries.forEach((entry) => handler(entry, observer)), options);
    elements.forEach((element) => observer.observe(element));
    stops.push(() => observer.disconnect());
  };
  /** The number and its word, written only when the number changes. */
  const counter = (number, word, forms) => {
    let shown;
    return (count) => {
      if (count === shown) return;
      shown = count;
      number.textContent = count;
      word.textContent = forms[rules.select(count)];
    };
  };

  page.classList.add(styles.live);
  stops.push(() => page.classList.remove(styles.live));

  let clock = 0;
  let sway = 0;
  let frameId = 0;
  const wake = () => { if (!frameId) frameId = requestAnimationFrame(frame); };

  /** Phones of a scene, made when the reader comes near it. */
  const phonesOf = (section, host, urls) => {
    let phones;
    return {
      get ready() { return Boolean(phones); },
      prepare() {
        if (phones !== undefined) return;
        phones = createPhones(host, {
          screens: urls,
          screenWidth: narrow() ? 540 : 780,
          onChange: () => { scenes.forEach((scene) => { scene.stale = true; }); wake(); },
          onLost: () => { phones = null; section.classList.remove(styles.solid); scenes.forEach((scene) => { scene.stale = true; }); wake(); },
        });
        section.classList.toggle(styles.solid, Boolean(phones));
      },
      draw: (list, view) => phones?.draw(list, view),
      rest: () => phones?.rest(),
      close: () => { phones?.close(); phones = null; section.classList.remove(styles.solid); },
    };
  };

  function opening(section) {
    const pin = one('pin', section);
    const [photo, dark, hero, promise, trio, host] = ['photo', 'dark', 'hero', 'promise', 'trio', 'canvas'].map((name) => one(name, section));
    const [left, right, middle] = trio.children;
    const phones = phonesOf(section, host, [screens.lib, screens.stats, screens.home]);
    let size;
    let x;
    let y;
    let view;
    let empty = false;
    return {
      phones,
      swayFrom: 0.38,
      measure() {
        size = middle.offsetWidth;
        x = trio.offsetLeft - pin.offsetWidth / 2;
        y = trio.offsetTop + (size * PHONE_HEIGHT) / 2 - pin.offsetHeight / 2;
        view = {
          width: host.offsetWidth, height: host.offsetHeight,
          shiftX: pin.offsetWidth / 2 - host.offsetLeft - host.offsetWidth / 2, shiftY: pin.offsetHeight / 2 - host.offsetTop - host.offsetHeight / 2,
        };
      },
      page(p) {
        const leave = easeOut(part(p, 0, 0.3));
        const rise = easeOut(part(p, 0.1, 0.62));
        const spread = easeOut(part(p, 0.38, 0.8));
        photo.style.transform = `scale(${1 + p * 0.14})`;
        photo.style.visibility = p >= 1 ? 'hidden' : 'visible';
        dark.style.opacity = part(p, 0.06, 0.5) * 0.86;
        hero.style.opacity = 1 - part(p, 0.03, 0.24);
        hero.style.transform = `translateY(${-90 * leave}px)`;
        hero.style.visibility = p > 0.26 ? 'hidden' : 'visible';
        promise.style.opacity = part(p, 0.34, 0.52);
        promise.style.transform = `translateY(${50 * (1 - easeOut(part(p, 0.34, 0.62)))}px)`;
        if (phones.ready) return;
        middle.style.transform = `translateY(${(1 - rise) * 95}vh)`;
        for (const [phone, side] of [[left, -1], [right, 1]]) {
          phone.style.transform = `translate(${side * spread * (narrow() ? 72 : 112)}%,${(1 - rise) * 95 + spread * (narrow() ? 5 : 7)}vh) rotate(${side * spread * 7}deg) scale(${1 - spread * 0.1})`;
        }
      },
      solid(p) {
        if (p <= 0.09) {
          if (!empty) phones.draw([], view);
          empty = true;
          return;
        }
        empty = false;
        const rise = easeOut(part(p, 0.1, 0.62));
        const spread = easeOut(part(p, 0.38, 0.8));
        const vh = pin.offsetHeight / 100;
        const turn = Math.sin(clock / 1700) * 1.8 * sway;
        const side = (direction, screen) => ({
          x: x + direction * spread * (narrow() ? 0.72 : 1.14) * size, y: y + ((1 - rise) * 105 + spread * (narrow() ? 5 : 6)) * vh, z: -90,
          size: size * (1 - spread * 0.06), yaw: -direction * (spread * 30 + turn), pitch: 3, roll: -direction * spread * 5, screen,
        });
        phones.draw([side(-1, 0), side(1, 1), { x, y: y + (1 - rise) * 105 * vh, z: 40, size, yaw: (1 - rise) * -300 + turn, pitch: 4 + (1 - rise) * 14, screen: 2 }], view);
      },
    };
  }

  function story(section) {
    const pin = one('pin', section);
    const [stage, phone, shadow, host] = ['stage', 'big', 'shadow', 'canvas'].map((name) => one(name, section));
    const backdrops = all('backdrop', section).map((element) => ({ element, flower: element.firstElementChild }));
    const texts = all('text', section);
    const things = all('things', section).map((element) => ({ element, children: [...element.children] }));
    const pictures = [...one('screen', phone).querySelectorAll('img')];
    const steps = [...one('steps', section).children].map((element) => ({ element, bar: element.querySelector('b') }));
    const phones = phonesOf(section, host, [screens.recs, screens.club, screens.plan, screens.cal]);
    const last = texts.length - 1;
    let size;
    let x;
    let y;
    let view;
    let height;
    const at = (p) => {
      const place = Math.min(p * texts.length, last + 0.999);
      return [Math.floor(place), place % 1];
    };
    return {
      phones,
      swayFrom: 0,
      measure() {
        size = phone.offsetWidth;
        height = pin.offsetHeight;
        view = { width: host.offsetWidth, height: host.offsetHeight, shiftX: 0, shiftY: 0 };
        x = phone.offsetLeft + (size - stage.offsetWidth) / 2;
        y = phone.offsetTop + (phone.offsetHeight - stage.offsetHeight) / 2;
        // The picture of the shadow has a soft edge of 60 around a phone of 187.
        Object.assign(shadow.style, { width: `${size * 1.642}px`, height: `${size * 2.692}px`, left: `${phone.offsetLeft - size * 0.321}px`, top: `${phone.offsetTop + phone.offsetHeight / 2 - size * 1.346 + 26}px` });
      },
      page(p) {
        const [i, t] = at(p);
        const slide = i < last ? easeInOut(part(t, 0.62, 1)) : 0;
        backdrops.forEach(({ element, flower }, n) => {
          const open = n <= i ? 1 : n === i + 1 ? slide : 0;
          const hidden = (1 - open) * height;
          // The colour rolls up while its flowers stay where they are; what is covered or not here yet is not painted.
          element.style.visibility = open === 0 || (n < i) ? 'hidden' : 'visible';
          element.style.transform = `translateY(${hidden}px)`;
          flower.style.transform = `translateY(${-hidden - p * 90}px)`;
        });
        const place = (n, far) => {
          if (n === i && n === last) return [1, 0];
          if (n === i) return [1 - part(t, 0.6, 0.74), -far * easeOut(part(t, 0.6, 0.9))];
          return n === i + 1 ? [part(t, 0.84, 1), far * (1 - easeOut(part(t, 0.76, 1)))] : [0, 0];
        };
        texts.forEach((element, n) => {
          const [opacity, shift] = place(n, 70);
          element.style.opacity = opacity;
          element.style.visibility = opacity ? 'visible' : 'hidden';
          element.style.transform = `translateY(${shift}px)`;
        });
        things.forEach(({ element, children }, n) => {
          const [opacity, shift] = place(n, 160);
          element.style.opacity = opacity;
          element.style.visibility = opacity ? 'visible' : 'hidden';
          if (opacity) children.forEach((child, j) => { child.style.transform = `translateY(${shift * (1 + j * 0.5) - (n === i ? (t - 0.3) * (26 + j * 22) : 0)}px)`; });
        });
        steps.forEach(({ element, bar }, n) => {
          element.classList.toggle(styles.on, n === i);
          bar.style.transform = `scaleX(${n < i ? 1 : n === i ? t : 0})`;
        });
        if (phones.ready) return;
        pictures.forEach((picture, n) => {
          const shift = n < i ? -1 : n === i ? -slide : n === i + 1 ? 1 - slide : 1;
          picture.style.transform = `translateX(${shift > 0 ? shift * 101 : shift * 28}%)`;
        });
      },
      solid(p) {
        const [i, t] = at(p);
        const between = i < last;
        const yaw = -25 + 46 * Math.min(1, between ? t / 0.6 : t) + (between ? 314 * easeInOut(part(t, 0.6, 1)) : 0);
        const turned = yaw + Math.sin(clock / 1500) * 2.2 * sway;
        const lift = Math.sin(clock / 1900) * 5 * sway;
        shadow.style.transform = `translateY(${lift}px) scaleX(${0.25 + Math.abs(Math.cos((turned * Math.PI) / 180)) * 0.75})`;
        // The screen changes while the phone shows its back.
        phones.draw([{ x, y: y + lift, size, yaw: turned, pitch: 5, roll: -2.5 * Math.sin((yaw * Math.PI) / 180), screen: yaw > 176 && between ? i + 1 : i }], view);
      },
    };
  }

  function world(section) {
    const count = counter(one('number', section), section.querySelector('[data-word]'), units.countries);
    const [box, colours] = ['mapBox', 'colours'].map((name) => one(name, section));
    const pins = all('place', section);
    let countries = [];
    let lit = 0;
    let asked = false;
    const scene = {
      prepare() {
        if (asked) return;
        asked = true;
        fetch('/landing/map-read.svg').then((response) => (response.ok ? response.text() : '')).then((svg) => {
          colours.innerHTML = svg;
          countries = [...colours.querySelectorAll('path, circle')];
          lit = 0;
          scene.stale = true;
          wake();
        }).catch(() => {});
      },
      page(p) {
        const go = part(p, 0.08, 0.8);
        count(Math.round(go * COUNTRIES));
        const next = Math.ceil(go * countries.length);
        for (let n = Math.min(lit, next); n < Math.max(lit, next); n++) countries[n].classList.toggle(styles.lit, n < next);
        lit = next;
        pins.forEach((pin, n) => pin.classList.toggle(styles.seen, p > [0.2, 0.42, 0.58, 0.74][n]));
        box.style.transform = narrow() ? `translateX(${-p * 53.5}%)` : `scale(${1.08 - p * 0.08})`;
      },
    };
    return scene;
  }

  function year(section) {
    const count = counter(one('total', section), section.querySelector('[data-word]'), units.books);
    const covers = all('cover', one('fan', section));
    return {
      page(p) {
        count(Math.round(easeOut(part(p, 0.04, 0.68)) * BOOKS_OF_YEAR));
        const small = narrow();
        const step = Math.min(window.innerWidth, 1500) * 0.118 * (small ? 0.46 : 1) + (small ? 14 : 0);
        covers.forEach((cover, n) => {
          const place = n - 3;
          const come = easeOut(part(p, 0.05 + n * 0.07, 0.42 + n * 0.07));
          cover.style.transform = `translate(${place * step}px,${(1 - come) * 60 + place * place * 0.55}vh) rotate(${place * 5 + (1 - come) * place * 16}deg)`;
        });
      },
    };
  }

  const scenes = Object.entries({ opening, story, world, year }).map(([name, build]) => {
    const section = one(name);
    return Object.assign(build(section), { section, p: -1, top: 0, length: 1, stale: true });
  });
  const header = one('header');
  const end = one('end');
  const endFlower = one('endFlower');
  let endTop = 0;
  let viewport = window.innerHeight;

  function measure() {
    viewport = window.innerHeight;
    for (const scene of scenes) {
      const pin = one('pin', scene.section).offsetHeight;
      scene.top = scene.section.getBoundingClientRect().top + window.scrollY;
      scene.length = scene.section.offsetHeight - pin;
      scene.bottom = scene.top + scene.length + pin;
      scene.measure?.();
      scene.stale = true;
    }
    endTop = end.getBoundingClientRect().top + window.scrollY;
    wake();
  }

  let before = 0;
  let scrolledAt = -Infinity;
  let swayDrawnAt = 0;
  function frame(now) {
    frameId = 0;
    const passed = Math.min(0.05, (now - before) / 1000 || 0.016);
    before = now;
    clock += passed * 1000;
    const y = window.scrollY;
    let moving = false;

    const wanted = !still && now - scrolledAt < SWAY_AFTER_SCROLL ? 1 : 0;
    sway += (wanted - sway) * (1 - Math.exp(-passed * 2.2));
    if (Math.abs(wanted - sway) < 0.004) sway = wanted;
    const swayFrame = now - swayDrawnAt >= SWAY_FRAME - 4;

    for (const scene of scenes) {
      const goal = clamp((y - scene.top) / scene.length);
      const seen = y + viewport > scene.top && y < scene.bottom;
      if (!seen) {
        scene.phones?.rest();
        scene.rested = true;
        if (scene.p !== goal) { scene.p = goal; scene.stale = true; }
        continue;
      }
      if (scene.p < 0 || still) {
        scene.stale ||= scene.p !== goal;
        scene.p = goal;
      } else if (scene.p !== goal) {
        scene.p += (goal - scene.p) * (1 - Math.exp(-passed * 11));
        if (Math.abs(goal - scene.p) < 0.0004) scene.p = goal;
        else moving = true;
        scene.stale = true;
      }
      const changed = scene.stale;
      if (changed) { scene.stale = false; scene.page(scene.p); }
      if (!scene.phones?.ready) continue;
      const swaying = sway > 0 && scene.p >= scene.swayFrom;
      moving ||= swaying;
      if (changed || scene.rested || (swaying && swayFrame)) { scene.solid(scene.p); swayDrawnAt = now; }
      scene.rested = false;
    }

    header.classList.toggle(styles.raised, y > viewport * 0.5);
    if (!still && y + viewport > endTop) endFlower.style.transform = `translateY(${(endTop - y) * 0.12}px)`;
    if (moving) wake();
  }

  // Ribbons run on the compositor, the page itself does nothing for them; a scroll only pushes them on.
  const ribbons = all('ribbon').map((element) => ({ track: element.firstElementChild, element, speed: Number(element.dataset.speed), seen: false }));
  function layRibbons() {
    if (still) return;
    for (const ribbon of ribbons) {
      const { track, speed } = ribbon;
      const width = (track.scrollWidth + parseFloat(getComputedStyle(track).columnGap)) / 2;
      if (width === ribbon.width) continue;
      const done = ribbon.run ? (ribbon.run.currentTime / ribbon.time) % 1 : 0;
      ribbon.run?.cancel();
      ribbon.width = width;
      ribbon.time = (width / Math.abs(speed)) * 1000;
      ribbon.run = track.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${-width}px)` }], { duration: ribbon.time, iterations: Infinity, direction: speed < 0 ? 'reverse' : 'normal' });
      ribbon.run.currentTime = done * ribbon.time;
      if (!ribbon.seen) ribbon.run.pause();
    }
  }
  watch(ribbons.map((ribbon) => ribbon.element), ({ target, isIntersecting }) => {
    const ribbon = ribbons.find(({ element }) => element === target);
    ribbon.seen = isIntersecting;
    if (isIntersecting) ribbon.run?.play();
    else ribbon.run?.pause();
  });
  // A picture further along the row is not on the screen, so the browser would leave it until it is already running past.
  watch(ribbons.map((ribbon) => ribbon.element), ({ target, isIntersecting }, observer) => {
    if (!isIntersecting) return;
    observer.unobserve(target);
    target.querySelectorAll('img').forEach((image) => { image.loading = 'eager'; });
  }, { rootMargin: '100% 0px' });
  stops.push(() => ribbons.forEach((ribbon) => ribbon.run?.cancel()));

  let scrolled = window.scrollY;
  listen(window, 'scroll', () => {
    const distance = Math.abs(window.scrollY - scrolled);
    scrolled = window.scrollY;
    scrolledAt = performance.now();
    for (const ribbon of ribbons) {
      if (ribbon.seen && ribbon.run) ribbon.run.currentTime += ((distance * 0.35) / Math.abs(ribbon.speed)) * 1000;
    }
    wake();
  }, { passive: true });

  const resized = new ResizeObserver(() => { measure(); layRibbons(); });
  resized.observe(page);
  resized.observe(one('pin'));
  stops.push(() => resized.disconnect());

  // Phones and the map are fetched a screen and a half before they are needed.
  watch(scenes.filter((scene) => scene.phones || scene.prepare).map((scene) => scene.section), ({ target, isIntersecting }, observer) => {
    if (!isIntersecting) return;
    observer.unobserve(target);
    const scene = scenes.find(({ section }) => section === target);
    const prepare = () => { (scene.phones ?? scene).prepare(); scene.stale = true; wake(); };
    if (scene !== scenes[0]) { prepare(); return; }
    // The first screen has to appear first.
    if (window.requestIdleCallback) {
      const id = window.requestIdleCallback(prepare, { timeout: 1500 });
      stops.push(() => window.cancelIdleCallback(id));
    } else {
      const id = setTimeout(prepare, 300);
      stops.push(() => clearTimeout(id));
    }
  }, { rootMargin: '150% 0px' });
  stops.push(() => scenes.forEach((scene) => scene.phones?.close()));

  watch(all('reveal'), ({ target, isIntersecting }, observer) => {
    if (!isIntersecting) return;
    target.classList.add(styles.shown);
    observer.unobserve(target);
  }, { threshold: 0.18 });

  const spoiler = one('spoiler');
  listen(spoiler, 'click', () => spoiler.classList.toggle(styles.open));

  const deck = one('deck');
  const cards = all('cover', deck);
  let first = 0;
  let pulled;
  let timer;
  const deal = (out) => cards.forEach((card, n) => {
    const place = (n - first + cards.length) % cards.length;
    const angle = [0, -15, 15, -29, 29][place];
    card.style.zIndex = cards.length - place;
    card.style.transform = place === 0 && out ? 'translateY(-74px) scale(1.12)' : `rotate(${angle}deg) translateY(${Math.abs(angle) * 0.5}px)`;
  });
  const pull = () => {
    clearTimeout(pulled);
    deal(false);
    first = (first + 1) % cards.length;
    pulled = setTimeout(() => deal(true), 260);
  };
  deal(false);
  listen(deck, 'click', pull);
  watch([deck], ({ isIntersecting }) => {
    clearInterval(timer);
    if (isIntersecting && !still) timer = setInterval(() => { if (!document.hidden) pull(); }, DECK_EVERY);
  });
  stops.push(() => { clearInterval(timer); clearTimeout(pulled); });

  const stamps = all('stamp');
  stamps.forEach((stamp, n) => {
    const [left, top, turn] = STAMPS[n];
    Object.assign(stamp.style, { left: `${left}%`, top: `${top}px`, transform: `translateY(340px) rotate(${turn * 4}deg)`, transitionDelay: `${250 + n * 130}ms` });
  });
  watch([one('stamps').parentNode], ({ isIntersecting }, observer) => {
    if (!isIntersecting) return;
    observer.disconnect();
    stamps.forEach((stamp, n) => { stamp.style.transform = `rotate(${STAMPS[n][2]}deg)`; });
  }, { threshold: 0.35 });

  return () => {
    cancelAnimationFrame(frameId);
    stops.forEach((stop) => stop());
    frameId = -1;
  };
}
