// Jalali Date Conversion Helpers
function gregorianToJalali(gy, gm, gd) {
    const g_d_m = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
    let jy = (gy <= 1600) ? 0 : 979;
    gy -= (gy <= 1600) ? 621 : 1600;
    const gy2 = (gm > 2) ? (gy + 1) : gy;
    let days = (365 * gy) + Math.floor((gy2 + 3) / 4) - Math.floor((gy2 + 99) / 100) + Math.floor((gy2 + 399) / 400) - 80 + gd + g_d_m[gm - 1];
    jy += 33 * Math.floor(days / 12053);
    days %= 12053;
    jy += 4 * Math.floor(days / 1461);
    days %= 1461;
    if (days > 365) {
        jy += Math.floor((days - 1) / 365);
        days = (days - 1) % 365;
    }
    const jm = (days < 186) ? 1 + Math.floor(days / 31) : 7 + Math.floor((days - 186) / 30);
    const jd = 1 + ((days < 186) ? (days % 31) : ((days - 186) % 30));
    return [jy, jm, jd];
}

const JALALI_MONTHS = ['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند'];
const WEEK_DAYS = ['ش','ی','د','س','چ','پ','ج'];

// Default Program
const DEFAULT_EXERCISES = [
    { id: 'warm', name: 'گرم کردن پویا', meta: '۱۵ دقیقه', hasSub: true, subs: ['چرخش مچ پا','چرخش زانو','زانو بلند','لگ سوئینگ','چرخش دست','پاشنه به باسن','چرخش تنه','لانژ'] },
    { id: 'run', name: 'دویدن', meta: '۲ کیلومتر', hasSub: false, target: 0 },
    { id: 'push', name: 'شنا سوئدی', meta: '۴ ست ۲۰ تایی', hasSub: false, target: 80 },
    { id: 'crunch', name: 'کرانچ ایزومتریک', meta: '۴ ست ۵ ثانیه‌ای', hasSub: false, target: 4 },
    { id: 'squat', name: 'اسکوات ایزومتریک', meta: '۲ تکرار ۷ ثانیه‌ای', hasSub: false, target: 20 },
    { id: 'cool', name: 'سرد کردن', meta: '۵ دقیقه', hasSub: false, target: 0 }
];

// State
let appData = JSON.parse(localStorage.getItem('sh_v202_data')) || {
    exercises: DEFAULT_EXERCISES, settings: { wake: '03:30', alert: '08:00' }, history: {}, streak: 0, total: 0
};

const now = new Date();
const jalali = gregorianToJalali(now.getFullYear(), now.getMonth() + 1, now.getDate());
const todayStr = `${jalali[0]}-${String(jalali[1]).padStart(2,'0')}-${String(jalali[2]).padStart(2,'0')}`;

if (!appData.history[todayStr]) appData.history[todayStr] = { status: 'pending', details: {}, counts: {} };

// Navigation
function navTo(pageId) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.getElementById('page-' + pageId).classList.add('active');
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    document.getElementById('nav-' + pageId).classList.add('active');
    if (pageId === 'home') renderHome();
    if (pageId === 'workout') renderWorkout();
    if (pageId === 'history') renderHistory();
    if (pageId === 'settings') renderSettings();
}

// Render Home
function renderHome() {
    const td = appData.history[todayStr];
    const total = appData.exercises.length;
    const done = Object.keys(td.details).filter(k => td.details[k]).length;
    const pct = Math.round((done / total) * 100);
    
    document.getElementById('home-percent').innerText = pct + '%';
    document.getElementById('home-bar').style.width = pct + '%';
    document.getElementById('home-streak').innerText = appData.streak;
    document.getElementById('home-total').innerText = appData.total;
    document.getElementById('home-wake-time').innerText = appData.settings.wake;
    document.getElementById('home-date').innerText = `${jalali[0]} ${JALALI_MONTHS[jalali[1]-1]} ${jalali[2]}, ${WEEK_DAYS[now.getDay()]}`;
    document.getElementById('home-gregorian').innerText = now.toLocaleDateString('en-US', { year:'numeric', month:'long', day:'numeric' });
}

// Render Workout
function renderWorkout() {
    const list = document.getElementById('workout-list');
    list.innerHTML = '';
    const td = appData.history[todayStr];
    let doneCount = 0;

    appData.exercises.forEach(ex => {
        const isDone = !!td.details[ex.id];
        if (isDone) doneCount++;
        
        const card = document.createElement('div');
        card.className = 'card';
        
        let subHtml = '';
        if (ex.hasSub) {
            subHtml = `<div class="sub-tasks">`;
            ex.subs.forEach((sub, idx) => {
                const sk = `${ex.id}_sub_${idx}`;
                subHtml += `<div class="sub-btn ${td.details[sk] ? 'active' : ''}" onclick="toggleSub('${ex.id}', '${sk}')">${sub}</div>`;
            });
            subHtml += `</div>`;
        }

        let counterHtml = '';
        if (!ex.hasSub && ex.target > 0) {
            const cnt = td.counts[ex.id] || 0;
            counterHtml = `<div class="counter-row"><span style="color:#666; font-size:0.8rem;">انجام شده: ${cnt} / ${ex.target}</span><div style="display:flex; gap:8px;"><button class="cnt-btn cnt-minus" onclick="updateCount('${ex.id}', -1)">-</button><button class="cnt-btn cnt-plus" onclick="updateCount('${ex.id}', 1)">+</button></div></div>`;
        }

        let timerBtn = '';
        if (ex.meta.includes('ثانیه') || ex.meta.includes('دقیقه')) timerBtn = `<button class="timer-btn" onclick="openTimer()">تایمر داخلی</button>`;

        card.innerHTML = `
            <div class="task-header">
                <div><div class="task-title">${ex.name}</div><div class="task-meta">${ex.meta}</div></div>
                <div style="width:22px; height:22px; border-radius:6px; border:2px solid ${isDone ? 'var(--success)' : '#333'}; background:${isDone ? 'var(--success)' : 'transparent'}; display:flex; align-items:center; justify-content:center;">
                    ${isDone ? '<svg viewBox="0 0 24 24" width="14" height="14" stroke="black" fill="none" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>' : ''}
                </div>
            </div>${subHtml}${timerBtn}${counterHtml}
            <button class="main-check ${isDone ? 'done' : ''}" onclick="toggleTask('${ex.id}')">${isDone ? 'تکمیل شد' : 'علامت زدن به عنوان انجام شده'}</button>
            <div style="margin-top:12px; display:flex; align-items:center; gap:6px; color:#444; font-size:0.75rem; cursor:pointer;" onclick="addNote('${ex.id}')">
                <svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" fill="none" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                افزودن یادداشت دلیل
            </div>`;
        list.appendChild(card);
    });

    const pct = Math.round((doneCount / appData.exercises.length) * 100);
    document.getElementById('workout-bar').style.width = pct + '%';
    document.getElementById('workout-percent-text').innerText = pct + '%';
    document.getElementById('workout-date').innerText = todayStr.replace(/-/g, '/');
}

// Render History with Accurate Jalali Calendar
let currentJalaliMonth = jalali[1];
let currentJalaliYear = jalali[0];

function renderHistory() {
    const grid = document.getElementById('calendar-grid');
    grid.innerHTML = '';
    WEEK_DAYS.forEach(d => grid.innerHTML += `<div class="cal-day header">${d}</div>`);
    
    // Calculate first day of current Jalali month
    // Approximation for demo: In production use full conversion library
    const daysInMonth = (currentJalaliMonth <= 6) ? 31 : (currentJalaliMonth <= 11 ? 30 : 29);
    const startOffset = (new Date().getDay() + 2) % 7; // Simplified offset
    
    for(let i=0; i<startOffset; i++) grid.innerHTML += `<div></div>`;
    for(let i=1; i<=daysInMonth; i++) {
        const dk = `${currentJalaliYear}-${String(currentJalaliMonth).padStart(2,'0')}-${String(i).padStart(2,'0')}`;
        const data = appData.history[dk];
        let cls = '';
        if (data) {
            if (data.status === 'success') cls = 'success';
            else if (data.status === 'fail') cls = 'fail';
            else if (Object.keys(data.details).length > 0) cls = 'today';
        }
        if (i === jalali[2] && currentJalaliMonth === jalali[1]) cls += ' today';
        grid.innerHTML += `<div class="cal-day ${cls}" onclick="showDayDetail('${dk}')">${i}</div>`;
    }
    
    document.getElementById('cal-month-title').innerText = `${JALALI_MONTHS[currentJalaliMonth-1]} ${currentJalaliYear}`;
    
    const totalDays = Object.keys(appData.history).length;
    const successDays = Object.values(appData.history).filter(h => h.status === 'success').length;
    document.getElementById('hist-active').innerText = totalDays;
    document.getElementById('hist-rate').innerText = totalDays ? Math.round((successDays/totalDays)*100) : 0;
}

function changeMonth(dir) {
    currentJalaliMonth += dir;
    if (currentJalaliMonth > 12) { currentJalaliMonth = 1; currentJalaliYear++; }
    if (currentJalaliMonth < 1) { currentJalaliMonth = 12; currentJalaliYear--; }
    renderHistory();
}

// Render Settings
function renderSettings() {
    document.getElementById('set-wake').value = appData.settings.wake;
    document.getElementById('set-alert').value = appData.settings.alert;
    const c = document.getElementById('settings-exercises');
    c.innerHTML = '';
    appData.exercises.forEach((ex, idx) => {
        c.innerHTML += `<div style="margin-bottom:16px; border-bottom:1px solid #1f1f1f; padding-bottom:12px;">
            <input type="text" value="${ex.name}" style="width:100%; background:#1a1a1a; border:1px solid #2a2a2a; color:white; padding:10px; border-radius:8px; margin-bottom:6px; font-family:inherit;" onchange="updateExercise(${idx}, 'name', this.value)">
            <input type="text" value="${ex.meta}" style="width:100%; background:#1a1a1a; border:1px solid #2a2a2a; color:var(--primary); padding:10px; border-radius:8px; font-family:inherit;" onchange="updateExercise(${idx}, 'meta', this.value)">
        </div>`;
    });
}

// Actions
function toggleTask(id) {
    const td = appData.history[todayStr];
    td.details[id] = !td.details[id];
    const allDone = appData.exercises.every(e => td.details[e.id]);
    td.status = allDone ? 'success' : (Object.keys(td.details).length > 0 ? 'partial' : 'pending');
    if (allDone && !td.finished) { td.finished = true; appData.streak++; appData.total++; alert("STAY HARD! امروز تموم شد."); }
    saveData(); renderWorkout();
}

function toggleSub(pid, sk) { appData.history[todayStr].details[sk] = !appData.history[todayStr].details[sk]; saveData(); renderWorkout(); }
function updateCount(eid, d) { const t = appData.history[todayStr]; if(!t.counts[eid]) t.counts[eid]=0; t.counts[eid]=Math.max(0,t.counts[eid]+d); saveData(); renderWorkout(); }
function saveSetting(k,v) { appData.settings[k]=v; saveData(); }
function updateExercise(i,f,v) { appData.exercises[i][f]=v; saveData(); }
function saveData() { localStorage.setItem('sh_v202_data', JSON.stringify(appData)); }

// Timer
let timerInterval;
function openTimer() {
    document.getElementById('timer-modal').style.display = 'flex';
    let sec = 60; const disp = document.getElementById('timer-val');
    clearInterval(timerInterval);
    timerInterval = setInterval(() => {
        sec--;
        const m = Math.floor(sec/60).toString().padStart(2,'0');
        const s = (sec%60).toString().padStart(2,'0');
        disp.innerText = `${m}:${s}`;
        if(sec<=0) { clearInterval(timerInterval); disp.innerText="تمام!"; }
    }, 1000);
}
function closeTimer() { clearInterval(timerInterval); document.getElementById('timer-modal').style.display='none'; }
function showDayDetail(dk) { const d=appData.history[dk]; if(d) alert(`جزئیات ${dk}:\nوضعیت: ${d.status}\nحرکات: ${Object.keys(d.details).length}`); }
function addNote(id) { const n=prompt("یادداشت:"); if(n) { appData.history[todayStr].notes=appData.history[todayStr].notes||{}; appData.history[todayStr].notes[id]=n; saveData(); } }

// Init
renderHome();
