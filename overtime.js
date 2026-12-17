'use strict';
const byId = id => document.getElementById(id);
const odWidget = byId('sz-od-widget');
const cfg = { odShow:true, odMovable:false, odAlarm:true,
              odAlarmOffset:10, odX:null, odY:null };
      let _odStartTime = null;
      let _odDuration = 87;
      let _odTimerEl = null;
      let _odLastText = '';
      let _odLastClass = '';
let audio, alarmPlayed = false;
function unlock() {
  if (!cfg.odAlarm || !window.AudioContext) return;
  audio ??= new AudioContext();
  if (audio.state === 'suspended') audio.resume().catch(() => {});
}
document.addEventListener('pointerdown', unlock);
function alarm() {
  unlock();
  if (!audio || audio.state !== 'running') return;
  for (const offset of [0, .2, .4]) {
    const tone = audio.createOscillator(), gain = audio.createGain();
    tone.type = 'square';
    tone.frequency.value = 440;
    gain.gain.value = .08;
    tone.connect(gain).connect(audio.destination);
    const at = audio.currentTime + offset;
    tone.start(at);
    tone.stop(at + .1);
  }
}
function begin(startTime) {
  if (!Number.isSafeInteger(startTime)) return;
  if (startTime > Date.now() || Date.now() - startTime >= 87000) return;
  if (_odStartTime !== null && startTime <= _odStartTime) return;
  _odStartTime = startTime;
  alarmPlayed = false;
}
byId('start').onclick = () => { unlock(); begin(Date.now()); };
document.addEventListener('keydown', e => {
  if (e.code === 'Insert' && !e.repeat) byId('sz-menu').hidden = !byId('sz-menu').hidden;
});
function refreshUI() {
  odWidget.style.display = cfg.odShow ? 'flex' : 'none';
  odWidget.classList.toggle('movable', cfg.odMovable);
}
function wireToggle(id, key) {
  const btn = byId(id);
  function paint() {
    btn.textContent = cfg[key] ? 'ON' : 'OFF';
    btn.className = 'sz-btn ' + (cfg[key] ? 'on' : 'off');
  }
  btn.onclick = () => {
    cfg[key] = !cfg[key];
    paint();
    refreshUI();
    unlock();
  };
  paint();
}
wireToggle('sz-odShow','odShow');
wireToggle('sz-odMove','odMovable');
wireToggle('sz-odAlarm','odAlarm');
byId('sz-odOff').oninput = function() {
        cfg.odAlarmOffset = parseInt(this.value);
        document.getElementById('sz-odOff-val').textContent = cfg.odAlarmOffset + 's';
};
odWidget.style.fontSize = '16px';
refreshUI();
      let odDragging = false, odDragOffX = 0, odDragOffY = 0;
      function onOdDragMove(e) {
        e.preventDefault();
        odWidget.style.left = Math.max(0, Math.min(innerWidth - odWidget.offsetWidth, e.clientX - odDragOffX)) + 'px';
        odWidget.style.top  = Math.max(0, Math.min(innerHeight - odWidget.offsetHeight, e.clientY - odDragOffY)) + 'px';
        odWidget.style.right = odWidget.style.bottom = 'auto';
      }
      function onOdDragEnd() {
        odDragging = false;
        document.removeEventListener('mousemove', onOdDragMove);
        document.removeEventListener('mouseup', onOdDragEnd);
        if (odWidget.style.left) {
          cfg.odX = parseInt(odWidget.style.left);
          cfg.odY = parseInt(odWidget.style.top);
        }
      }
      odWidget.addEventListener('mousedown', function(e) {
        if (e.button !== 0 || !cfg.odMovable) return;
        e.preventDefault(); e.stopPropagation(); odDragging = true;
        odDragOffX = e.clientX - odWidget.getBoundingClientRect().left;
        odDragOffY = e.clientY - odWidget.getBoundingClientRect().top;
        document.addEventListener('mousemove', onOdDragMove);
        document.addEventListener('mouseup', onOdDragEnd);
      });
window.addEventListener('blur', onOdDragEnd);
      function odLoop() {
        requestAnimationFrame(odLoop);
        if (_odStartTime === null) return;
        const remaining = Math.max(0, _odDuration - (Date.now() - _odStartTime) / 1000);
        if (!alarmPlayed && remaining <= cfg.odAlarmOffset + 1) {
          alarmPlayed = true;
          if (cfg.odAlarm) alarm();
        }
        if (!cfg || !cfg.odShow) {
           if (odWidget.style.display !== 'none') odWidget.style.display = 'none';
           return;
        } else {
           if (odWidget.style.display === 'none') odWidget.style.display = 'flex';
        }
        
        if (!_odTimerEl) _odTimerEl = document.getElementById('sz-od-timer');
        if (!_odTimerEl) return;
        const m = Math.floor(remaining / 60), s = Math.floor(remaining % 60);
        const txt = m + ':' + (s < 10 ? '0' : '') + s;
        const cls = 'sz-od-time' + (remaining <= 10 ? ' od-alert' : '');
        if (txt !== _odLastText) { _odTimerEl.textContent = txt; _odLastText = txt; }
        if (cls !== _odLastClass) { _odTimerEl.className = cls; _odLastClass = cls; }
      }
      odLoop();
