// One browser-local walk. A seed describes the street. Only deliberate actions
// and completed scenes can change the story Mom remembers.
(() => {
  'use strict';
  const storageKey = 'our-way-home.preview5.walk';
  const finishedKey='our-way-home.preview5.ending';
  let unlocked=false;
  function hasFinished() {
    try { return unlocked || localStorage.getItem(finishedKey)==='yes' } catch { return unlocked }
  }
  function markFinished() {
    unlocked=true;
    try { localStorage.setItem(finishedKey,'yes') } catch {}
  }
  function fresh(seed) {
    const value = seed ?? crypto.getRandomValues(new Uint32Array(1))[0];
    return {
      seed: value, position: 55, home: false, route: null, watched: false, visits: [0,0,0], passed:[false,false,false],
      laundry: false, shared: false, waited:false, oneMore:false, trail:[], beats: [], melody: [], swirls: 0, crossing: null, market: null, history: []
    };
  }
  function read() {
    try {
      const m = JSON.parse(localStorage.getItem(storageKey));
      if (!m || !Number.isInteger(m.seed) || !Number.isFinite(m.position) ||
        ![m.visits,m.passed].every(a=>Array.isArray(a)&&a.length===3) ||
        !Array.isArray(m.beats) || !m.beats.every(Number.isFinite) || !Array.isArray(m.history)) return null;
      // Keep the previous walk playable without inferring preferences from old skips.
      m.trail=Array.isArray(m.trail)?m.trail.filter(p=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isFinite(n)&&n>=0&&n<=1)).slice(0,48):[];
      m.melody=Array.isArray(m.melody)&&m.melody.length===m.beats.length&&m.melody.every(hz=>Number.isFinite(hz)&&hz>=120&&hz<=1000)?m.melody:[];
      return m;
    } catch { return null }
  }
  function save(memory) {
    try { localStorage.setItem(storageKey, JSON.stringify(memory)); } catch { /* Private browsing can be memory-only. */ }
  }
  function record(m, index, skipped) {
    m.passed[index]=true;
    if(!skipped)m.visits[index]++;
    const event = index===0 ? {shared:m.shared, oneMore:!!m.oneMore, beats:[...m.beats],melody:[...(m.melody||[])],swirls:m.swirls}
      : index===1 ? m.crossing : m.market;
    m.history.push({stop:index,skip:skipped,choice:skipped?null:event});
    m.history=m.history.slice(-30);
  }
  // Reproduce the spaces between the player's taps, with a rest between phrases.
  function period(b) { return b.length ? b[b.length-1]+1.24 : 1; }
  function pulse(b,t) {
    if(!b.length || t<0)return 0;
    const phase=t%period(b);
    return b.reduce((v,at)=>Math.max(v,phase>=at?Math.exp(-5.1*(phase-at)):0),0);
  }
  function memoryLine(m,i) {
    if(i===2&&!m.visits[i]&&m.route==='river')return 'We saved the shopping for later.';
    if(!m.visits[i])return m.passed[i]?'We passed by.':'Still ahead.';
    if(i===0&&m.shared&&m.trail?.length)return 'Mom traced my waves beside me.';
    if(i===0&&m.oneMore)return 'We stayed for one more turn.';
    if(i===0) return m.shared ? (m.beats.length>1?'Mom tapped my rhythm back.':'I showed Mom the whale.') :
      m.swirls?'I drew a current through the fish.':m.beats.length?'I made waves of my own.':'I watched the whale.';
    if(i===1){
      const c=m.crossing;
      if(c?.waited)return 'We let a green light go by.';
      if(c?.mode==='hand')return 'I took Mom’s hand.';
      return c?.paused?'Mom stopped with me.':'We crossed side by side.';
    }
    return m.market?.reachedQuiet?'I waited by the shop door.':'I found the oats.';
  }
  window.Journey={fresh,read,save,hasFinished,markFinished,record,period,pulse,memoryLine};
})();
