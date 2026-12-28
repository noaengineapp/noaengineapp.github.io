'use strict';

const one = (selector, root = document) => root.querySelector(selector);
const all = (selector, root = document) => Array.from(root.querySelectorAll(selector));
const clamp = (value, low = 0, high = 1) => Math.max(low, Math.min(high, value));
const ease = t => t * t * (3 - 2 * t);
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
const root = document.documentElement;
const portal = one('.portal');
const portalStage = one('.portal-stage');
const portalPhone = one('.portal-phone');
const portalHeading = one('.portal-heading');
const dawn = all('.portal-dawn i');
const story = one('.day-story');
const stage = one('.day-stage');
const controls = all('[data-phase]');
const product = one('.product');
const skies = all('.skies > div');
const starField = one('.stars');
for (let i = 0; i < (innerWidth <= 760 ? 8 : 18); i++) {
  const star = document.createElement('i');
  star.style.cssText = 'left:' + ((i * 37 + 5) % 96) + '%;top:' + ((i * 23 + 13) % 72) + '%;animation-delay:-' + (i * 1.7) + 's';
  starField.append(star);
}
const rail = one('.reading-progress i');
const swipeTrack = matchMedia('(max-width: 760px), (pointer: coarse)');
let lenis = null;
let lenisTick = null;
const sun = one('.sun');
const moon = one('.moon');
const mailbox = one('.mailbox');
const boxImages = all('img', mailbox);
const lamp = one('.lamp');
const bori = one('.bori');
const poses = all('.bori img');
const handset = one('.handset');
const envelope = one('.envelope');
const clock = one('.clock');
const clockText = one('.clock-text', clock);
const clockReels = all('.reels i', clock);
const cards = all('.fragment');
const collector = one('.collector');
const companions = one('.companions');
const friendsStage = one('.friends-stage');
const track = one('.friend-track');
const friends = all('.friend');
const tech = one('.technology');
const trace = one('.trace');
const blocked = one('.blocked');
const barrier = one('.barrier');
const studioPrint = one('.print img');
const contactType = one('.end-type');
const hero = one('.hero');
const heroCanvas = one('.field canvas');
const logo = one('.hero-mark');
const minutes = [420, 780, 1080, 1320];
const entries = [[-.62,-.28], [.66,-.41], [-.8,-.08], [.78,-.16]];
// 언덕 세 겹의 아침·낮·저녁·밤 색
const hillTones = [
  ['#ecdac6','#c9d5d6','#dd9a78','#1b2747'],
  ['#e3cbb1','#d6d5c6','#c98468','#141d39'],
  ['#f0dfc9','#ebe0cd','#e7b592','#0b1329']
].map(row => row.map(hex => [1,3,5].map(k => parseInt(hex.slice(k, k + 2), 16))));
const rgb = hex => [1,3,5].map(k => parseInt(hex.slice(k, k + 2), 16));
const twilight = ['#4e3966','#3f2f59','#33284d'].map(rgb);
const blend = (a, b, t) => 'rgb(' + a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(' ') + ')';
const span = (value, from, to) => ease(clamp((value - from) / (to - from)));
let animated = false;
let bounds = {};
let shoot = 0;
let phase = -1;
let previousTime = '';
let scrollPending = false;
let layoutPending = false;
let gsapDriver = null;
let lastDay = -1;
let lastZoom = -1;
let lastSlide = -1;

// 각 창에는 직전 숫자와 새 숫자만 지나가도록 한다.
let clockTimer = 0;
let lastRoll = 0;
function rollClock() {
  clearTimeout(clockTimer);
  clockTimer = 0;
  lastRoll = performance.now();
  const digits = clockText.textContent.replace(':', '');
  clockReels.forEach((slot, i) => {
    const before = slot.lastElementChild?.textContent;
    if (before === digits[i]) return;
    const next = document.createElement('span');
    next.textContent = digits[i];
    const old = slot.lastElementChild;
    slot.replaceChildren(next);
    if (!animated || !old || !slot.animate) return;
    old.getAnimations().forEach(animation => animation.cancel());
    slot.prepend(old);
    old.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-100%)' }], 95).onfinish = () => old.remove();
    next.animate([{ transform: 'translateY(100%)' }, { transform: 'translateY(0)' }], 95);
  });
}
function dayAt(progress) {
  if (progress === lastDay) return;
  lastDay = progress;
  const position = progress * 3;
  const base = Math.min(2, Math.floor(position));
  const mix = position - base;
  // 노을은 보랏빛 어스름을 거쳐 밤이 된다. 글자가 안 읽히는 중간색에는 멈출 수 없게
  // 그 구간은 스크롤 대신 짧은 전환(style.css)으로 건너뛴다.
  const sinking = base === 2 ? span(mix, .3, .46) : 0;
  const dusk = sinking < .5 ? sinking * .56 : .92 + (sinking - .5) * .16;
  const tone = base === 2 ? span(mix, .5, .78) : ease(mix);
  skies.forEach((sky, i) => { sky.style.opacity = i === 4 ? dusk * (1 - tone) : i === base ? 1 : i === base + 1 ? (base === 2 ? Number(mix > .48) : tone) : 0; });
  hillTones.forEach((row, i) => product.style.setProperty('--h' + (i + 1), base === 2 ? (tone ? blend(twilight[i], row[3], tone) : blend(row[2], twilight[i], dusk)) : blend(row[base], row[base + 1], tone)));
  stage.classList.toggle('is-night', dusk > .5);
  stage.classList.toggle('at-dusk', sinking > .3 && tone === 0);
  const nextPhase = Math.round(position);
  if (phase !== nextPhase) {
    phase = nextPhase;
    controls.forEach((button, i) => button.setAttribute('aria-pressed', String(i === phase)));
  }
  const total = Math.round(minutes[base] + mix * (minutes[base + 1] - minutes[base]));
  const time = String(Math.floor(total / 60)).padStart(2, '0') + ':' + String(total % 60).padStart(2, '0');
  if (time !== previousTime) {
    clockText.textContent = time;
    clock.dateTime = time;
    if (performance.now() - lastRoll >= 115 || !animated) rollClock();
    else if (!clockTimer) clockTimer = setTimeout(rollClock, 116 - (performance.now() - lastRoll));
    previousTime = time;
  }
  // 해는 언덕 뒤에서 떠서 저물고, 달은 밤에만 나온다.
  const daylight = clamp(position / 2);
  sun.style.left = (bounds.narrow ? 83 + 8 * daylight : 60 + 31 * daylight) + '%';
  // 좁은 화면의 해는 글 아래 낮은 하늘로만 지나간다.
  sun.style.top = (bounds.narrow ? 59 - 12 * Math.sin(daylight * Math.PI) + 20 * clamp(position - 2) : 58 - 43 * Math.sin(daylight * Math.PI) + 34 * clamp(position - 2)) + '%';
  sun.style.opacity = 1 - span(position, 2.3, 2.6);
  moon.style.opacity = span(position, 2.5, 2.85);
  moon.style.top = (20 - 9 * span(position, 2.5, 3)) + '%';
  stage.style.setProperty('--depth', animated ? (progress - .5).toFixed(3) : '0');
  starField.style.opacity = span(position, 2.45, 2.85);
  starField.classList.toggle('lit', animated && position > 2.4);
  // 쪽지가 하나씩 우체통에 들어가면 문이 열리고, 편지가 도착한다.
  // 차례: 마지막 쪽지 → 문 열림 → 봉투가 앞으로 → 보리가 뛰고 편지 화면
  const opened = span(progress, .812, .842);
  boxImages[1].style.opacity = opened;
  lamp.style.opacity = opened;
  // 봉투는 투입구 위로 떠올라 .885~.935 동안 혼자 머문 뒤 편지 화면에 자리를 내준다.
  const out = span(progress, .842, .885);
  const close = span(progress, .935, .957);
  envelope.style.opacity = clamp((progress - .838) / .01) * (1 - close);
  envelope.style.transform = 'translateY(' + (-bounds.rise * out - 40 * close) + '%) scale(' + (1 + 1.3 * out) + ')';
  const pose = progress >= .94 ? 3 : progress >= .815 ? 1 : Math.min(2, phase);
  poses.forEach((image, i) => image.classList.toggle('on', i === pose));
  const arrived = span(progress, .93, .975);
  // 편지가 잘 보이게 우체통과 보리는 조금 물러선다.
  const [aside, small] = bounds.yieldTo;
  bori.style.transform = 'translate(' + aside * arrived + '%,' + -9 * Math.sin(clamp((progress - .94) / .045) * Math.PI) + '%) scale(' + (1 - small * arrived) + ')';
  handset.style.transform = 'translateY(' + (107 * (1 - arrived)) + '%)';
  one('img', handset).setAttribute('aria-hidden', String(arrived <= .5));
  let gulp = 0;
  cards.forEach((card, i) => {
    // 선명한 쪽지는 넓은 화면에서 세 장, 그 밖에는 두 장까지만 머문다.
    // 폰에서는 앞 두 장이 모두 들어간 뒤 다음 두 장이 온다.
    const come = bounds.narrow ? [.03, .1, .49, .56][i] : i * .126 + .025;
    const leave = (bounds.narrow ? [.36, .425, .69, .75] : bounds.few ? [.27, .4, .69, .75] : [.4, .69, .72, .75])[i];
    const arrive = span(progress, come, come + (bounds.narrow ? .07 : .16));
    const pull = span(progress, leave, leave + .06);
    if (pull > .8) gulp = Math.max(gulp, Math.sin((pull - .8) * 5 * Math.PI));
    const [side] = entries[i];
    const [restX, restY] = bounds.rest[i];
    // 폰에서는 옆으로 먼저 비켜 보리 얼굴 앞을 지나지 않는다.
    const across = bounds.narrow ? clamp(pull * 1.7) : pull;
    const down = bounds.narrow ? clamp((pull - .4) / .6) : pull;
    const x = (restX + (bounds.narrow ? 0 : (1 - arrive) * side * 26)) * (1 - across) + bounds.slotX * across;
    const y = (restY - (1 - arrive) * (bounds.narrow ? 0 : bounds.few ? 24 : 60)) * (1 - down) + bounds.slotY * down - Math.sin(pull * Math.PI) * (bounds.narrow ? 0 : 50);
    card.style.transform = 'translate(-50%, -50%) translate(' + x + 'px,' + y + 'px) rotate(' + side * (bounds.narrow ? 2.4 : 8 - 4 * arrive) * (1 - pull) + 'deg) scale(' + (bounds.narrow ? .92 + .08 * arrive : 1) * (1 - .82 * across) + ')';
    card.style.opacity = arrive * (1 - span(pull, .86, 1));
  });
  const size = 1 - bounds.yieldTo[1] * arrived;
  mailbox.style.transform = 'scale(' + size * (1 + gulp * .035) + ',' + size * (1 - gulp * .045) + ')';
}

// 첫 장면에 덮여 있는 동안 키보드로 들어오면 아침 장면을 보여 준다.
stage.addEventListener('focusin', () => {
  if (!animated || scrollY >= bounds.story.top) return;
  if (lenis) lenis.scrollTo(bounds.story.top, {immediate:true, force:true});
  else window.scrollTo({top:bounds.story.top, behavior:'instant'});
});
controls.forEach((button, i) => button.addEventListener('click', () => {
  const progress = i / 3;
  if (animated && bounds.story.distance > 0) {
    const target = bounds.story.top + bounds.story.distance * progress;
    if (lenis) lenis.scrollTo(target, {immediate:true, force:true});
    else window.scrollTo({top:target, behavior:'instant'});
  }
  dayAt(progress);
}));

function region(section, sticky) {
  return { top: section.getBoundingClientRect().top + scrollY, distance: Math.max(0, section.offsetHeight - sticky.offsetHeight) };
}
function at(y, range) { return clamp((y - range.top) / Math.max(1, range.distance)); }

function paintScroll() {
  scrollPending = false;
  const y = scrollY;
  rail.style.transform = 'scaleX(' + clamp(y / Math.max(1, bounds.pageTravel)) + ')';
  if (!animated) return;
  shoot = ease(clamp((y - bounds.heroTop) / (bounds.heroHeight * .72)));
  const zoom = at(y, bounds.portal);
  if (zoom !== lastZoom) {
    lastZoom = zoom;
    // 폰 속 우체통이 아침 장면의 우체통 자리와 크기로 이어진다.
    const { left, top, startX, startY, x, y: base, endX, endY, scale: full } = bounds.phone;
    const scale = Math.pow(full, span(zoom, 0, .72));
    const near = full > 1 ? (scale - 1) / (full - 1) : 1;
    portalPhone.style.transform = 'translate(' + (startX + (endX - startX) * near - left - x * scale) + 'px,' + (startY + (endY - startY) * near - top - base * scale) + 'px) scale(' + scale + ')';
    portalHeading.style.opacity = 1 - clamp(zoom * 4);
    const frame = 1 - span(zoom, .46, .64);
    portalPhone.classList.toggle('fading', frame < 1);
    portalPhone.style.setProperty('--frame', frame);
    dawn[0].style.opacity = span(zoom, .3, .48);
    dawn[1].style.opacity = span(zoom, .44, .64);
    // 폰 속 보리가 비운 자리에 아침의 보리가 바로 들어선다.
    portalPhone.style.setProperty('--pup', 1 - span(zoom, .73, .77));
    stage.style.setProperty('--dog', span(zoom, .75, .79));
    const veil = 1 - span(zoom, .62, .9);
    portalStage.style.opacity = veil;
    portalStage.style.visibility = veil ? '' : 'hidden';
  }
  dayAt(at(y, bounds.story));
  if (!swipeTrack.matches) paintFriends(at(y, bounds.friends));
  const flow = clamp((y - bounds.techTop + innerHeight * .78) / bounds.techSpan);
  trace.style.strokeDashoffset = 1 - clamp(flow * 1.25);
  blocked.style.strokeDashoffset = 1 - clamp((flow - .55) / .28);
  barrier.style.opacity = .25 + .75 * clamp((flow - .75) / .12);
  const studio = clamp((y + innerHeight - bounds.aboutTop) / (innerHeight + bounds.aboutHeight));
  studioPrint.style.transform = 'perspective(720px) rotateY(' + ((studio - .5) * 64) + 'deg) rotateX(' + ((.5 - studio) * 16) + 'deg) rotateZ(' + (-12 + studio * 19) + 'deg)';
}
function paintFriends(slide) {
  if (lastSlide === slide) return;
  lastSlide = slide;
  track.style.transform = 'translate3d(' + (-bounds.travel * slide) + 'px,0,0)';
  friends.forEach((card, index) => {
    const offset = clamp((index * bounds.friendStep - slide * bounds.travel + bounds.friendStep / 2 - innerWidth / 2) / innerWidth, -1, 1);
    card.style.setProperty('--bank', (offset * 2.5) + 'deg');
    card.querySelector('img').style.transform = 'translateX(' + (offset * -14) + 'px)';
  });
}
function scheduleScroll() {
  if (!scrollPending) { scrollPending = true; requestAnimationFrame(paintScroll); }
}
function measure() {
  layoutPending = false;
  animated = !motionPreference.matches && innerHeight >= (innerWidth <= 760 ? 610 : 390);
  root.classList.toggle('motion', animated);
  const travel = Math.max(0, track.scrollWidth - innerWidth);
  const pinnedFriends = animated && !swipeTrack.matches;
  companions.classList.toggle('pinned', pinnedFriends);
  if (!pinnedFriends) {
    track.style.removeProperty('transform');
    friends.forEach(card => {
      card.style.removeProperty('--bank');
      one('img', card).style.removeProperty('transform');
    });
  }
  companions.style.height = pinnedFriends ? (friendsStage.offsetHeight + travel * .48) + 'px' : '';
  contactType.style.removeProperty('font-size');
  const contactWidth = contactType.parentElement.getBoundingClientRect().width - 2 * parseFloat(getComputedStyle(contactType.parentElement).paddingLeft);
  const letterSize = parseFloat(getComputedStyle(contactType).fontSize);
  if (contactType.offsetWidth) contactType.style.fontSize = (letterSize * contactWidth / contactType.offsetWidth) + 'px';
  const hub = collector.getBoundingClientRect();
  mailbox.style.transform = 'none';
  const box = mailbox.getBoundingClientRect();
  portalStage.style.minHeight = animated ? stage.offsetHeight + 'px' : '';
  const entry = animated ? region(portal, portalStage) : { top: 0, distance: 0 };
  const field = stage.getBoundingClientRect();
  const glass = portalPhone.clientWidth;
  // 앱 화면 그림에서 우체통이 놓인 자리: 가로 39%, 바닥 95.3%, 몸통 너비 27.6%
  const phone = {
    left: portalPhone.offsetLeft, top: portalPhone.offsetTop,
    startX: portalPhone.offsetLeft - portalPhone.offsetWidth / 2 + 4 + glass * .39, startY: portalPhone.offsetTop - portalPhone.offsetHeight / 2 + 4 + glass * .953,
    x: 4 + glass * .39, y: 4 + glass * .953, scale: box.width * .541 / (glass * .276),
    endX: box.left + box.width * .494 - field.left, endY: box.top + box.height * .941 - field.top
  };
  const slot = { x: box.left + box.width * .5 - hub.left - hub.width / 2, y: box.top + box.height * .335 - hub.top - hub.height / 2 };
  const narrow = innerWidth <= 760;
  const few = innerWidth <= 1100;
  const middle = hub.left + hub.width / 2;
  // 폰의 쪽지 자리: 단추 아래와 모자 위 사이, 양쪽 여백 16px
  const band = (one('.day-intro').getBoundingClientRect().bottom + box.top - box.height * .05) / 2 - hub.top - hub.height / 2;
  const rest = cards.map((card, i) => {
    if (narrow) return [(i % 2 ? innerWidth - 17 - card.offsetWidth / 2 : 17 + card.offsetWidth / 2) - middle, band];
    const [side, altitude] = entries[i];
    const half = card.offsetWidth / 2 + 10;
    if (few) return [Math.max(slot.x + (i % 2 ? 62 : -14), hub.left + half - middle), slot.y - (i % 2 ? 262 : 168)];
    return [clamp(hub.width * .44 * side, hub.left + half - middle, innerWidth - half - middle), Math.min(hub.height, 760) * altitude];
  });
  bounds = {
    pageTravel: root.scrollHeight - innerHeight,
    portal: entry, story: { top: entry.top + entry.distance, distance: Math.max(0, region(story, stage).distance - entry.distance) }, friends: region(companions, friendsStage),
    heroTop: hero.getBoundingClientRect().top + scrollY, heroHeight: hero.offsetHeight,
    phone,
    narrow, few, rest,
    rise: narrow ? 385 : 430, yieldTo: narrow ? [5, .14] : [9, .1],
    slotX: slot.x, slotY: slot.y,
    friendStep: friends[1].offsetLeft - friends[0].offsetLeft, travel,
    techTop: tech.getBoundingClientRect().top + scrollY, techSpan: Math.max(240, tech.offsetHeight * .7),
    aboutTop: one('.about').getBoundingClientRect().top + scrollY, aboutHeight: one('.about').offsetHeight
  };
  lastDay = lastSlide = lastZoom = -1;
  if (animated) {
    trace.style.strokeDasharray = blocked.style.strokeDasharray = '1';
    paintScroll();
  } else {
    [portalPhone,portalHeading,portalStage,...dawn,track,trace,blocked,barrier,studioPrint,contactType,...friends.map(card => card.querySelector('img'))].forEach(el => el.removeAttribute('style'));
    friends.forEach(card => card.style.removeProperty('transform'));
    shoot = 0;
    stage.style.removeProperty('--dog');
    dayAt(Math.max(0, phase) / 3);
    paintScroll();
  }
  resizeField();
  stage.classList.add('day-ready');
}
function scheduleLayout() {
  if (!layoutPending) { layoutPending = true; requestAnimationFrame(measure); }
}

// 동일 출처가 보장되지 않는 file:// 미리보기에서 사용할 원본 로고의 122 × 87 명암 표본.
const fileMask = 'egB6AHoAbwABBAoAbwABBAoAXAAFBQEEAgUKAAEDAQQKAFQAAgUEBA8DBQABBAEFCgBQAAEFAwQXAwMAAQQBBgEDCQBMAAEFAwQEAxMABQMBAAEDAQUBBgEECQBJAAEFAwQCAx0AAgQDBgEECABGAAEFBAQgAAIEBQYBBAEDBgBDAAEFAwQhAAMEAQUHBgEFAgQEAEEAAwQkAAEEAgUIBgIFAgQDAA8AFAUcAAIECQAbBQYAAQQBBQUGAgQGABAAAwQPBQMGAQUXAAEEDQAWBQEEAwMHAAEEAQUDBgEECAASAAIDAQQOBQQGFAABBBAAEwUBAwMCCgABBAIGAQQCAAEFBgATAAMDDgUEBiUAAQQPBQEDBAIMAAEFAQYBBAIAAgQFABQAAwMBBAwFBQYlAA4FAQMEAg0AAQQBBQQAAgQEABQABQMMBQUGJQAMBQEDBQINAAEDAQQEAAIEBAAVAAUDCwUGBiQACwUBAwUCDwABBAQAAQQCAwMAFQAEAwECAQMKBQcGIwABBAkFAQQGAg8AAQQEAAEEAgMDABYABgMJBQgGIwAJBQEDBgIPAAEDBAABBAIDAwAWAAcDCAUJBiIACAUBBAcCFQACAwMAFgAIAxEGIQAIBQEEBwIVAAMDAgAWAAgDAQQRBiAACAUBAwcCFQADAwIAFgAJAwEEEQYfAAgFAQMHAhQAAQQDAwIAFgACBAgDAQQRBh4ACAUBAwcCFAABBAMDAgAWAAQEBwMBBREGHQAIBQEDBwIUAAEEAwMCABYABQQHAwEFEAYdAAgFAQMHAhQAAwMDABYACAQEAwEEEQYcAAgFAQMHAhQAAwMDABYADgQRBhsAAQQHBQEDBwITAAEEAwMDABYADwQRBhoAAQQFBQIEAgMGAhMABAMDABYADwQBBREGGQABBAEFBgQBAwcCEwADAwQAFgABBAsFBAQBBREGGAAIBAEDBwISAAEEAwMEABYAAQQMBQEEAwULBgUFAQYBBRcACAQBAwcCEgAEAwQAFgABBAwFAQEBBAMFCQYJBRYACAQBAwECAQMFAhEAAQQDAwUAFgANBQEBAQIBBAEGAgUHBgsFFQAIBAEDAgIBAwQCEAABBAQDBQAWAAoFAgYBBQMCAQQBBgIFBQYNBRQACAQBAwcCEAAEAwYAFgAIBQQGAQUEAgEEBwYOBRMACAQBAwcCDwABBAQDBgAWAAgFBAYBBQUCAQUFBhAFEgAIBAEDBwIOAAEEBAMHABYABwUFBgEFBgIBBQUGEAURAAgEAQMHAg4ABAMIABYACgUCBgEFBgIBAwUGEQUQAAgEAQMHAg0AAQQEAwgAFgABBQEGCQUBBgEFBgICAAQGEQUBBA8AAQMCBAUDCAIMAAEEBAMJABYAAQUBBgsFBgIDAAQGEQUPAAgDCAILAAEEBAMKABYAAQUBBgsFBgIDAAEFBAYRBQ4ACAMIAgoAAQQEAwsAFgANBQYCBAABBQMGCQUGBAMFDQAIAwgCCQABBAQDDAASAAEEAwANBQYCBQABBQMGCAUIBAIFDAAIAwgCCAABBQUDDAARAAEEBAAMBQEEBgIGAAEFAgYHBQoEAgULAAgDCAIHAAEFAQQEAw0AEAABBAUADAUBBAYCBwABBQIGBgULBAIFCgAIAwgCBgABBQEEBAMOAA8AAQQGAAwFAQQGAggAAgYHBQsEAgUJAAgDCAIFAAMEAwMPAA4AAQQHAAwFAQQGAgkAAgYGBQwEAQUBBAgACAMIAgQAAwQCAxEADQABBAgADAUBBAYCCgACBgYFDgQHAAgDCAICAAEFBAQBAxIADAABBAkADAUBBAYCCwACBgUFDwQGAAUDCwIBAAEFBAQBAxMACwABBQEDCQAMBQEEBAICAwsAAQUCBgUFDwQFAA8CAQMBBQQEAQMUAAoAAQUBAwoADAUBBAICBAMMAAEFAQYGBQ8EBAAOAgEDAQUEBAEDFQAJAAEGAQQLAAEECwUBBAECBQMNAAEFAQYGBQ8EAwANAgEEAQUEBAEDFgAIAAEGAQUMAAEECwUBBAYDDgABBQEGBQUQBAIADAIBBAIFAwQYAAcAAQYBBQEEDAABBAsFAQQGAw8AAQUBBgUFDwQCAAoCAQMEBQIEGQAHAAEGAQQNAAEECQUBBAEFAQQGAxAAAgYFBQ8EAQAJAgEEBAUBBAEDGgAGAAEGAQUBBA0AAQQHBQUEBgMRAAIGBAUQBAcCAQMFBQEEAgIaAAUAAgYBBA4AAQQHBQUEBgMSAAIGBAUQBAUCAQQFBQEDAwIaAAUAAQYBBQ8AAQQFBQcEBgMTAAIGBAUQBAICAQMFBQEEBQIaAAQAAgUBBA8AAQQEBQgEBgMTAAEFAgYEBREEBAYBBQEDBgIaAAQAAgUBBA8AAQQDBQkEBgMUAAEFAQYFBQ0EAQUEBgEFAQMIAhoAAwACBQEEEAABBAIFCgQGAxUAAQUBBgQFDAQBBQQGAQQKAhoAAwACBQEEEAABBAIFCgQGAxYAAQUBBgQFCQQBBQQGAQUBAwsCGgADAAEFAgQQAAEEAQULBAYDFwABBQEGBAUGBAEFBQYBBAMDCgIaAAIAAgUCBBAADQQGAxgAAgYEBQMEAQUFBgEEBgMJAhoAAgADBBEAAQQBBQQEAgUDBAEFAQQGAxkAAgYFBQUGAQUHAwIEBgICAxoAAgADBBEAAQQLBQEEBgMaAAIGAgUFBgEFAQQIAwMEBQICAxoAAgADBBEAAQQMBQYDGwAHBgEECQMFBAQCAgMaAAIAAwQRAA0FAQQGAxkABgYBBAoDBQQBBQEEAwICAxoAAgAEBBAADQUBBAYDFwAGBgEFAQQKAwUEAwUBBAICAgMaAAIABAQPAA8FBgMVAAYGAQAMAwYEBAUBBAECAwMZAAIABAQPAA8FAQQGAxIAAQUEBgEFBAAJAwcEBwUDAxkAAgABAwQEDQAPBQIGAQQFAxAABgUHAAcDBgQKBQIDGQADAAQEDAATBgEFBQMMAAcFCgAEAwcECAUDBgEFAgMYAAMAAQMEBAkAAQUWBgEFAQQEAwgABgUBBA0AAgMGBAgFBgYBBQIDFwAEAAEDBAQGAAcFAwYJBQIGBQUBBgEFAwQCAwQABgURAAEDBQQHBQkGAQUBBAEDFgAFAAEDBAQnAAIGBAUWAAMEBgUNBgEFAQMVAAYAAQMFBCIABAYCBQEEGQACBAQFDwYDBQEEEwAHAAEDBgQcAAYGAQUhAAEEAgUBAAIFAwABBQIAAQUFAAEFFQAJAAcEFgAHBgEFTAALAAcEBAUJAAoGUQAPAAUEBwUIBgEFVgB6AHoA';
function cachedLogoSamples() {
  const encoded = atob(fileMask);
  const points = [];
  let cell = 0;
  for (let i = 0; i < encoded.length; i += 2) {
    const count = encoded.charCodeAt(i);
    const light = encoded.charCodeAt(i + 1);
    for (let j = 0; j < count; j++, cell++) {
      if (light) points.push([cell % 122 / 122, Math.floor(cell / 122) / 87, light / 7]);
    }
  }
  return {points, resolution:122};
}
function readLogo() {
  const raster = document.createElement('canvas');
  raster.width = 300;
  raster.height = Math.round(raster.width * logo.naturalHeight / logo.naturalWidth);
  const pen = raster.getContext('2d', {willReadFrequently:true});
  pen.drawImage(logo, 0, 0, raster.width, raster.height);
  const pixels = pen.getImageData(0, 0, raster.width, raster.height).data;
  const points = [];
  for (let y = 0; y < raster.height; y++) {
    for (let x = 0; x < raster.width; x++) {
      const k = (y * raster.width + x) * 4;
      if (pixels[k + 3] > 90) points.push([x / raster.width, y / raster.height, (.24 * pixels[k] + .66 * pixels[k+1] + .1 * pixels[k+2]) / 255]);
    }
  }
  return {points, resolution:raster.width};
}

const ctx = heroCanvas.getContext('2d');
const palette = ['#0b3a2c','#0f4c3a','#13604a','#1a755b','#24896d','#3fa385','#79c6a8','#c6eedb'];
const pointer = {x:-10000, y:-10000};
let source = null;
let dust = [];
let stars = [];
let width = 0;
let height = 0;
let fieldVisible = true;
let fieldFrame = 0;
let start = 0;
let previousFrame = 0;
let dotSize = 1;
function resizeField() {
  if (!ctx || !source || motionPreference.matches) {
    hero.classList.remove('particles-ready');
    if (ctx) ctx.clearRect(0,0,width,height);
    return;
  }
  const field = heroCanvas.getBoundingClientRect();
  const mark = logo.getBoundingClientRect();
  width = Math.round(field.width); height = Math.round(field.height);
  const mobile = width < 761;
  const dpr = Math.min(devicePixelRatio || 1, mobile ? 1.2 : 1.6);
  heroCanvas.width = Math.round(width * dpr); heroCanvas.height = Math.round(height * dpr);
  ctx.setTransform(dpr,0,0,dpr,0,0);
  const count = mobile ? 1250 : 4700;
  dotSize = Math.max(.8, mark.width / (mobile ? 170 : 280));
  const originX = mark.left - field.left, originY = mark.top - field.top;
  dust = Array.from({length:count}, () => {
    const sample = source.points[Math.floor(Math.random() * source.points.length)];
    const angle = Math.random() * Math.PI * 2, burst = (.35 + Math.random()) * width;
    return {
      x:originX + (sample[0] + Math.random()/source.resolution)*mark.width,
      y:originY + (sample[1] + Math.random()/source.resolution)*mark.height,
      dx:Math.cos(angle)*burst, dy:Math.sin(angle)*burst*.7, offsetX:0, offsetY:0,
      size:(.65 + Math.random()*1.12)*dotSize, color:clamp(Math.floor(sample[2]*6+Math.random()*1.8),0,7)
    };
  }).sort((a,b) => a.color-b.color);
  stars = Array.from({length:mobile ? 100 : 320}, () => ({x:Math.random()*width, y:Math.random()*height, r:.4+Math.random()*1.1, phase:Math.random()*6.28}));
  if (!start) start = performance.now();
  drawField(performance.now());
}
function queueField() {
  if (!fieldFrame && fieldVisible && !document.hidden && !motionPreference.matches && source) fieldFrame = requestAnimationFrame(t => { fieldFrame = 0; drawField(t); });
}
function drawField(now) {
  if (!source || motionPreference.matches || !fieldVisible || document.hidden) return;
  const minInterval = width < 761 ? 1000/32 : 1000/50;
  if (now - previousFrame < minInterval && hero.classList.contains('particles-ready')) {queueField(); return;}
  previousFrame = now;
  const assemble = Math.pow(1-clamp((now-start)/1150),3);
  const explosion = assemble*.7 + shoot;
  ctx.clearRect(0,0,width,height);
  for (const star of stars) {
    ctx.globalAlpha = .18 + .28*(1+Math.sin(now*.0008+star.phase));
    ctx.fillStyle = '#6fc2a0';
    ctx.fillRect(star.x + Math.cos(star.phase)*shoot*55,star.y + Math.sin(star.phase)*shoot*40,star.r,star.r);
  }
  ctx.globalAlpha = 1;
  const radius = width < 761 ? 62 : 90;
  let lastColor = -1;
  for (const dot of dust) {
    const x = dot.x + dot.dx * explosion, y = dot.y + dot.dy * explosion;
    const vx = x-pointer.x, vy = y-pointer.y;
    const distance2 = vx*vx + vy*vy;
    let push = 0;
    if (distance2 < radius*radius) {const distance = Math.max(1, Math.sqrt(distance2));push = (radius-distance)*.94/distance;}
    dot.offsetX += (vx*push-dot.offsetX)*.19;
    dot.offsetY += (vy*push-dot.offsetY)*.19;
    if (lastColor !== dot.color) {ctx.fillStyle=palette[dot.color]; lastColor=dot.color;}
    ctx.fillRect(x+dot.offsetX,y+dot.offsetY,dot.size,dot.size);
  }
  hero.classList.add('particles-ready');
  queueField();
}
function beginField() {
  if (!ctx || !logo.naturalWidth) return;
  try { source = readLogo(); } catch { source = cachedLogoSamples(); }
  if (source.points.length) resizeField();
}
function clearPointer() {pointer.x = pointer.y = -10000;}
function locatePointer(event) {
  const rect = heroCanvas.getBoundingClientRect();
  pointer.x = event.clientX-rect.left;
  pointer.y = event.clientY-rect.top;
}
hero.addEventListener('pointermove',locatePointer,{passive:true});
hero.addEventListener('pointerdown',locatePointer,{passive:true});
hero.addEventListener('pointerleave',clearPointer);
hero.addEventListener('pointercancel',clearPointer);
hero.addEventListener('pointerup',event => {if(event.pointerType !== 'mouse') clearPointer();});
if ('IntersectionObserver' in window) new IntersectionObserver(([entry]) => {fieldVisible = entry.isIntersecting;queueField();}).observe(hero);
document.addEventListener('visibilitychange',queueField);

function scrambleTitle() {
  if (motionPreference.matches) return;
  const lines = all('h1 > span').map(el => {
    const node = el.querySelector('.title-word')?.firstChild || el.firstChild;
    return {node, text:node.nodeValue};
  });
  const glyphs = '나다마라해새별빛온결';
  const began = performance.now();
  let last = -1;
  function tick(now) {
    const frame = Math.floor((now-began)/54);
    if (frame !== last) {
      lines.forEach(({node,text}, row) => {
        node.nodeValue = Array.from(text, (c,i) => motionPreference.matches || frame > i+row*2 || !/[가-힣]/.test(c) ? c : glyphs[(i+frame*3+row)%glyphs.length]).join('');
      });
      last = frame;
    }
    if (frame < 14 && !motionPreference.matches) requestAnimationFrame(tick);
    else lines.forEach(({node,text}) => {node.nodeValue=text;});
  }
  requestAnimationFrame(tick);
}

const cursor = one('.cursor');
const magnets = all('.nav-contact,.email,.copy-address,.cue-arrow');
document.addEventListener('pointermove', event => {
  if (!finePointer.matches || motionPreference.matches || event.pointerType !== 'mouse') return;
  cursor.classList.add('active');
  const action = event.target.closest('a,button:not(:disabled)');
  cursor.classList.toggle('over', Boolean(action));
  cursor.classList.toggle('image-hover', Boolean(event.target.closest('img,.friend,.field,.skies,.tech-device,.print')));
  cursor.textContent = action ? (action.matches('.copy-address') ? '복사' : '보기') : '';
  cursor.style.transform = 'translate('+event.clientX+'px,'+event.clientY+'px) translate(-50%,-50%)';
},{passive:true});
document.documentElement.addEventListener('pointerleave',() => cursor.classList.remove('active'));
magnets.forEach(el => {
  el.addEventListener('pointermove',event => {
    if (!finePointer.matches || motionPreference.matches) return;
    const r = el.getBoundingClientRect();
    el.style.transform = 'translate('+(event.clientX-r.left-r.width/2)*.16+'px,'+(event.clientY-r.top-r.height/2)*.16+'px)';
  });
  el.addEventListener('pointerleave',() => el.style.removeProperty('transform'));
});

function attachScrollDriver() {
  if (!window.gsap || !window.ScrollTrigger) return;
  if (!gsapDriver) {
    gsap.registerPlugin(ScrollTrigger);
    gsapDriver = ScrollTrigger.create({start:0, end:'max', onUpdate:scheduleScroll, onRefresh:scheduleLayout});
  }
  if (motionPreference.matches || document.hidden) {
    if (lenis) {
      gsap.ticker.remove(lenisTick);
      lenis.destroy();
      lenis = null;
    }
    return;
  }
  if (lenis || !window.Lenis) return;
  lenis = new Lenis({smoothWheel:true, syncTouch:false, lerp:.105});
  lenis.on('scroll', ScrollTrigger.update);
  lenisTick = seconds => lenis.raf(seconds * 1000);
  gsap.ticker.add(lenisTick);
  gsap.ticker.lagSmoothing(0);
}
document.addEventListener('DOMContentLoaded', attachScrollDriver);
document.addEventListener('visibilitychange', attachScrollDriver);
motionPreference.addEventListener('change', attachScrollDriver);
window.addEventListener('scroll',scheduleScroll,{passive:true});
window.addEventListener('resize',scheduleLayout);
window.addEventListener('load',() => { attachScrollDriver(); scheduleLayout(); });
motionPreference.addEventListener('change',() => {clearPointer(); magnets.forEach(el => el.style.removeProperty('transform'));scheduleLayout();});
if (document.fonts) document.fonts.addEventListener('loadingdone',scheduleLayout);
measure();
if (logo.complete) beginField(); else logo.addEventListener('load',beginField,{once:true});
initHeadings();
initSceneMotion();
initCardInteraction();
initContact();

function initHeadings() {
  const observer = 'IntersectionObserver' in window && new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('title-enter');
      observer.unobserve(entry.target);
    }
  }, {threshold:.12});
  function mask(content, index) {
    const frame = document.createElement('span');
    const word = document.createElement('span');
    frame.className = 'title-mask';
    word.className = 'title-word';
    word.style.setProperty('--beat', index);
    word.append(content);
    frame.append(word);
    return frame;
  }
  all('main h1,main h2,main h3').forEach(heading => {
    if (heading.tagName === 'H1') {
      all(':scope > span', heading).forEach((line, i) => {
        const contents = document.createDocumentFragment();
        contents.append(...line.childNodes);
        line.append(mask(contents, i));
      });
      const curtain = one('.intro-curtain');
      const delay = curtain.hidden ? 0 : Math.max(0, parseFloat(curtain.style.getPropertyValue('--draw-time')) - performance.now() + 250);
      setTimeout(() => {
        heading.classList.add('title-enter');
        if (hero.getBoundingClientRect().bottom > 0) scrambleTitle();
      }, delay);
      return;
    }
    let index = 0;
    const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const node of nodes) {
      const words = node.textContent.split(/(\s+)/).map(part =>
        part.trim() ? mask(part, index++) : document.createTextNode(part));
      node.replaceWith(...words);
    }
    if (observer) observer.observe(heading);
  });
}

function initSceneMotion() {
  const circuit = one('.circuit');
  const scenes = [stage, one('.marquee'), tech, one('.print')];
  const visible = new Set();
  function sync() {
    for (const scene of scenes) {
      const active = visible.has(scene) && !motionPreference.matches && !document.hidden;
      scene.classList.toggle('in-view', active);
      if (scene === tech) {
        if (active) circuit.unpauseAnimations();
        else circuit.pauseAnimations();
      }
    }
  }
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      }
      sync();
    });
    scenes.forEach(scene => observer.observe(scene));
  }
  document.addEventListener('visibilitychange', sync);
  motionPreference.addEventListener('change', sync);
  sync();
}

function initCardInteraction() {
  const strip = one('.track-window');
  for (const card of friends) {
    const reset = () => {
      for (const key of ['--tilt-x','--tilt-y','--shine-x','--shine-y']) card.style.removeProperty(key);
      card.classList.remove('tilting');
    };
    card.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse' || !finePointer.matches || motionPreference.matches) return;
      const rect = card.getBoundingClientRect();
      const x = clamp((event.clientX - rect.left) / rect.width);
      const y = clamp((event.clientY - rect.top) / rect.height);
      card.style.setProperty('--tilt-y', ((x - .5) * 13) + 'deg');
      card.style.setProperty('--tilt-x', ((.5 - y) * 10) + 'deg');
      card.style.setProperty('--shine-x', (100 * x) + '%');
      card.style.setProperty('--shine-y', (100 * y) + '%');
      card.classList.add('tilting');
    }, {passive:true});
    card.addEventListener('pointerleave', reset);
    card.addEventListener('pointercancel', reset);
  }
  let lastX = 0;
  let settle;
  strip.addEventListener('scroll', () => {
    const x = strip.scrollLeft;
    if (animated && swipeTrack.matches) {
      track.style.setProperty('--swipe', clamp((x - lastX) * .18, -4, 4) + 'deg');
      clearTimeout(settle);
      settle = setTimeout(() => track.style.removeProperty('--swipe'), 100);
    }
    lastX = x;
  }, {passive:true});
}

function initContact() {
  const address = one('.address');
  const button = one('.copy-address');
  const label = one('span', button);
  const status = one('.copy-status');
  let timer;
  button.addEventListener('click', async () => {
    clearTimeout(timer);
    try {
      await navigator.clipboard.writeText(address.textContent);
      label.textContent = '복사됨';
      status.textContent = '메일 주소를 복사했습니다.';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(address);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      label.textContent = '주소 선택됨';
      status.textContent = '선택된 주소를 복사해 주세요.';
    }
    timer = setTimeout(() => {
      label.textContent = '주소 복사';
      status.textContent = '';
    }, 3200);
  });
  button.hidden = false;

  const letters = Array.from(contactType.textContent, char => {
    const span = document.createElement('span');
    span.textContent = char === ' ' ? '\u00a0' : char;
    return span;
  });
  contactType.replaceChildren(...letters);
  scheduleLayout();
  contactType.addEventListener('pointermove', event => {
    if (!finePointer.matches || event.pointerType !== 'mouse' || motionPreference.matches) return;
    const rect = contactType.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const direction = clamp((event.clientY - rect.top) / rect.height) - .5;
    for (const letter of letters) {
      const distance = x - letter.offsetLeft - letter.offsetWidth / 2;
      const lift = Math.max(0, 1 - Math.abs(distance) / (rect.height * 1.45));
      letter.style.transform = 'translateY(' + (-lift * (6 + direction * 6)) + 'px) skewY(' + (clamp(distance / rect.height, -1, 1) * lift * 5) + 'deg)';
    }
  }, {passive:true});
  contactType.addEventListener('pointerleave', () => letters.forEach(letter => letter.style.removeProperty('transform')));
}
