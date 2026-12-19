/* Shared level numbering, 50-level classes and reversible progress migration. */
(() => {
  'use strict';
  const previousId = 'goldy-five-sentences-v1';
  const id = 'goldy-classroom-900-v1';
  const added = 89;
  const classSize = 50;
  const levels = [
    {id:'A1', zh:'入门级'}, {id:'A2', zh:'初级'}, {id:'B1', zh:'中级'},
    {id:'B2', zh:'中高级'}, {id:'C1', zh:'高级'}, {id:'C2', zh:'精通级'}
  ];
  const forLesson = number => ([1001,1002].includes(Number(number)) || (Number(number) >= 1 && Number(number) <= 6)) && Number.isInteger(Number(number))
    ? levels[0] : null;
  const label = number => forLesson(number)?.id || '待分级';
  const levelUrl = code => 'level-road.html?cefr=' + encodeURIComponent(code);
  function renderSteps(active) {
    const list = document.createElement('div');
    list.className = 'wm-cefr-steps';
    list.setAttribute('aria-label', 'CEFR 能力等级');
    for (const level of levels) {
      const step = document.createElement('a');
      step.href = levelUrl(level.id);
      step.textContent = level.id;
      step.title = level.id + ' · ' + level.zh;
      step.setAttribute('aria-label', step.title);
      if (level.id === active) step.setAttribute('aria-current', 'step');
      list.append(step);
    }
    return list;
  }
  window.WMCEFR = {levels, forLesson, label, levelUrl, renderSteps};

  // Historical storage and navigation identifiers remain stable.
  const definitions = [
    ['kindergarten',3], ['primary',6], ['junior',3],
    ['senior',3], ['university',2], ['postgraduate',1]
  ];
  let next = 1;
  let sequence = 0;
  const ranges = definitions.map(([id, length], index) => {
    const start = next;
    const groups = Array.from({length}, (_, i) => {
      const start = next;
      next += classSize;
      const number = ++sequence;
      const name = '学习阶段 ' + number;
      return {id:id+'-'+(i+1),stage:id,zh:name,en:'Learning Stage '+number,className:name,classIndex:i,start,end:next-1};
    });
    return {id,zh:'待分级路线 '+(index+1),en:'Unrated Route '+(index+1),
      classes:groups.map(group=>group.className),groups,start,end:next-1};
  });
  const groups = ranges.flatMap(stage => stage.groups);
  const groupFor = level => Number.isInteger(level) && level >= 1 && level < next ? groups[Math.floor((level - 1) / classSize)] : undefined;
  window.WMClassGroups = {classSize, groups, forLevel: groupFor};
  window.WMUnifiedCourseMeta = {id, previousId, version: 6464, levelCount: next - 1, added, ranges, classSize};
  const selectionKey = 'wm-journey-selection-v21::' + id;
  window.WMJourneySelectionKey = selectionKey;

  function copy(oldKey, key, convert) {
    try {
      if (localStorage.getItem(key) !== null) return;
      const value = JSON.parse(localStorage.getItem(oldKey) || 'null');
      if (value !== null) localStorage.setItem(key, JSON.stringify(convert(value)));
    } catch {}
  }
  function shifted(records, first, convert) {
    return Object.fromEntries(Object.entries(records || {}).filter(([level]) => {
      const n = Number(level);
      return Number.isInteger(n) && n >= first && n < first + 811;
    }).map(([level, value]) => [Number(level) + added, convert(value)]));
  }
  function classroomState(state) {
    return {...state, level: Number.isInteger(state.level) ? state.level + added : state.level};
  }
  const scoped = (key, convert) => copy(key + '::' + previousId, key + '::' + id, convert);
  scoped('wm-sentences-v9-progress', classroomState);
  scoped('wm-journey-game-progress-v21', records => shifted(records, 0, classroomState));
  scoped('wm-wordmatch-v35', state => ({
    ...state,
    level: Number.isInteger(state.level) ? state.level + added : state.level,
    completed: shifted(state.completed, 1, value => value),
    rounds: shifted(state.rounds, 1, round => ({...round, level: round.level + added, courseId: id}))
  }));
  copy('wm-journey-selection-v21', selectionKey, level => Number.isInteger(level) && level >= 1 && level <= 811 ? level + added : 1);
  function read(key) {
    try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch { return null; }
  }
  function currentLevel() {
    const selected = read(selectionKey);
    const last = read('wm-sentences-v9-progress::' + id);
    return groupFor(selected) ? selected : groupFor(last?.level + 1) ? last.level + 1 : 1;
  }
  function earned() {
    const cache = read('wm-journey-game-progress-v21::' + id) || {};
    const last = read('wm-sentences-v9-progress::' + id);
    const match = read('wm-wordmatch-v35::' + id);
    let index = 0;
    for (const [i, group] of groups.slice(0, -1).entries()) {
      const level = group.end - 1;
      const done = cache[level]?.completed || (last?.level === level ? last.completed : []) || [];
      const unit = window.WMUnifiedCourseData?.units[level] || window.WMFoundationData?.units[level];
      const needed = unit?.questionCount || 5;
      if (new Set(done.filter(n => Number.isInteger(n) && n >= 0 && n < needed)).size === needed ||
          match?.completed?.[group.end] || match?.rounds?.[group.end]?.finished) index = i + 1;
    }
    return groups[index];
  }
  Object.assign(window.WMClassGroups, {currentLevel, earned});
  window.WMMatchProgressKey = () => {
    const key = 'wm-wordmatch-v35::' + id;
    try {
      if (localStorage.getItem(key) !== null) return key;
      const previous = 'wm-wordmatch-v35::' + previousId;
      if (localStorage.getItem(previous) !== null) return previous;
    } catch {}
    return 'wm-wordmatch-v35';
  };
})();
