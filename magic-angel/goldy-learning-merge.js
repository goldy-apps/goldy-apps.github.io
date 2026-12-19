/* Three-way merges for the original learning save formats. */
(function (root) {
  'use strict';

  const keys = /^(?:goldy-(?:(?:getting-started-1|a1-course-guide):(?:assessment|complete)|last-selection-v1-(?:classroom|match|listening|speaking|reading|writing)|noun-split-(?:4|6|7|8|9|1[0-5]):assessment|quiz-review(?:-local-v1|-history-v1)?|error-ledger(?:-config)?-v1|mini-lessons-v1|a1-letter-sounds-1:classification|a1-first-sounds-2:onset-assessment|a1-phonics-3:word-sound-assessment|vocabulary-4:practice)|word-match-home-preview-v1|wordmatch-current-week-v2|wm-wordmatch-catalog-v2|wm-(?:wordmatch-v(?:32|35)|journey-(?:selection|game-progress)-v21|sentences-v9-progress|assessment-blocks-v21|match-(?:last-completed-rating-v1|review-words-v6451)|learning-(?:stats-v6453|activities)|stage-practice-v6430-(?:reading|speaking|writing)|practice-assessment-v17|shared-stage-library-v6430|listening-(?:progress-v13|learned-v6444|lessons)|study-(?:learned-v6446|favorites-v6447|order-v6460)-(?:listening|reading|speaking|writing)|v64-(?:learning|classroom-progress)|active-course-v23))(?:\:\:[\w.-]+)?$/;
  const quizKey = key => /^(?:goldy-(?:getting-started-1|a1-course-guide|noun-split-(?:4|6|7|8|9|1[0-5]))):assessment$/.test(key);
  const isKey = key => typeof key === 'string' && (key === 'goldy-home-custom-shortcut-v1' || keys.test(key));
  const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  const same = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);
  const range = (...items) => [...new Set(items.flatMap(item => Object.keys(item || {})))];
  const rank = (a, b, fields) => {
    for (const field of fields) {
      const av = a[field] ?? 0;
      const bv = b[field] ?? 0;
      if (av !== bv) return av > bv ? a : b;
    }
    return b;
  };
  const empty = value => value == null || value === '' || value === false || value === 0 ||
    ((isObject(value) || Array.isArray(value)) && Object.keys(value).length === 0);

  function decode(raw) {
    try { return JSON.parse(raw); } catch { return raw; }
  }

  // An older course's finish flag cannot complete an expanded catalog.
  const playableIDs = round => new Set(round?.levelWords || []);
  function widerCatalog(a, b) {
    if (!a || !b || a.schema !== b.schema || a.courseId !== b.courseId || a.level !== b.level) return 0;
    const aa = playableIDs(a), bb = playableIDs(b);
    const official = id => typeof id === 'string' && !id.startsWith('review:');
    const aOnly = [...aa].some(id => official(id) && !bb.has(id));
    const bOnly = [...bb].some(id => official(id) && !aa.has(id));
    return aOnly === bOnly ? 0 : aOnly ? 1 : -1;
  }
  function combineRounds(a, b) {
    const wider = widerCatalog(a, b);
    if (!wider && a.finished && b.finished) return rank(a,b,['completedAt','pairs','score']);
    if (!wider && (a.finished || b.finished)) return a.finished ? a : b;
    const keep = wider ? (wider > 0 ? a : b) : rank(a,b,['pairs','attempts','score']);
    const extra = keep === a ? b : a;
    if (keep.finished) return keep;
    const allowed = playableIDs(keep);
    const done = [...new Set([...(keep.done || []), ...(extra.done || [])])].filter(id=>allowed.has(id));
    if (done.length <= (keep.done || []).length && !keep.catalogCheckpoint) return keep;
    const carriedReviews=keep.catalogCheckpoint ? {
      reviewOut:(extra.reviewOut||[]).filter(id=>allowed.has(id)),
      reviewItems:{...extra.reviewItems,...keep.reviewItems}
    } : {};
    return {...keep,...carriedReviews,done,pairs:done.length,finished:false,completedAt:null,batchFormat:0};
  }
  const matchKey = key => /^wm-wordmatch-v35(?:::|$)/.test(key);
  const catalogKey = key => key.replace(/^wm-wordmatch-v35/,'wm-wordmatch-catalog-v2');
  function protectCatalog(primary, other) {
    if (!isObject(primary) || !isObject(other) || !isObject(primary.rounds)) return primary;
    let out = primary;
    for (const [level, olderOrNewer] of Object.entries(other.rounds || {})) {
      const own = primary.rounds[level];
      const wider=widerCatalog(own,olderOrNewer);
      const playable=playableIDs(own);
      const sameRound=own && olderOrNewer && own.schema===olderOrNewer.schema &&
        own.courseId===olderOrNewer.courseId && own.level===olderOrNewer.level &&
        Array.isArray(own.levelWords) && Array.isArray(olderOrNewer.levelWords) &&
        own.levelWords.length===olderOrNewer.levelWords.length &&
        olderOrNewer.levelWords.every(id=>playable.has(id)) &&
        !primary.replaying?.[level] && !other.replaying?.[level] &&
        !own.finished && !olderOrNewer.finished;
      if (wider!==-1 && !(sameRound && wider===0 &&
        olderOrNewer.done?.some(id=>!own.done?.includes(id)))) continue;
      const value = combineRounds(own,olderOrNewer);
      if (out === primary) out = {...primary,rounds:{...primary.rounds}};
      out.rounds[level]=value;
    }
    return out;
  }
  function protectCatalogRaw(primary, other) {
    const p=decode(primary), result=protectCatalog(p,decode(other));
    return result===p ? primary : JSON.stringify(result);
  }
  function catalogCheckpoint(current, previous) {
    const a=decode(current), b=decode(previous);
    if (!isObject(a?.rounds)) return previous;
    const rounds={...b?.rounds}; let changed=false;
    for(const [level,round] of Object.entries(a.rounds)){
      if (!Array.isArray(round?.levelWords) || !Array.isArray(round.done) || !round.done.length) continue;
      const {schema,courseId,levelWords,done,score,rng,serial,attempts,correct,ordinary,bestCombo}=round;
      let copy={schema,courseId,level:round.level,levelWords,done,score,rng,serial,attempts,correct,ordinary,bestCombo,
        pairs:done.length,batchFormat:0,finished:false,catalogCheckpoint:true};
      const prior=rounds[level];
      if (prior && widerCatalog(prior,copy)===1) continue;
      if (prior && widerCatalog(prior,copy)===-1 && (round.done?.length||0) < (prior.done?.length||0)) copy=combineRounds(copy,prior);
      if (!same(prior,copy)){rounds[level]=copy;changed=true;}
    }
    return changed ? JSON.stringify({rounds}) : previous;
  }

  function mergeSave(key, baseRaw, localRaw, remoteRaw, importing = false) {
    if(key==='goldy-home-custom-shortcut-v1'||key.startsWith('goldy-last-selection-v1-')){const a=decode(localRaw),b=decode(remoteRaw);return !isObject(a)?remoteRaw:!isObject(b)?localRaw:Number(a.at)>=Number(b.at)?localRaw:remoteRaw;}
    const protect = matchKey(key)
      ? value => protectCatalogRaw(protectCatalogRaw(value,localRaw),remoteRaw)
      : value => {
        if(value===null || (!quizKey(key) && !key.startsWith('wm-stage-practice-v6430-')))return value;
        const target=decode(value), copies=[decode(localRaw),decode(remoteRaw)].filter(isObject);
        if(!isObject(target))return value;
        if(quizKey(key)){
          const correct={...target.correct};let changed=false;
          for(const copy of copies)for(const [id,passed] of Object.entries(copy?.correct||{})){
            if(/^(?:\d+|noun-focus-(?:4|6)-[a-z-]+-[\w:.-]+|noun-part-\d+-(?:[a-f0-9]+-\d+:meaning|pattern-\d+))$/.test(id)&&passed===true&&correct[id]!==true){correct[id]=true;changed=true;}
          }
          return changed?JSON.stringify({...target,correct}):value;
        }
        const best=Math.max(...[target,...copies].map(item=>item.correct).filter(Number.isFinite));
        return Number.isFinite(best)&&best!==target.correct?JSON.stringify({...target,correct:best}):value;
      };
    if (localRaw === baseRaw && !importing) return protect(remoteRaw);
    if (remoteRaw === null || (!importing && remoteRaw === baseRaw)) return protect(localRaw);
    const previousSave = baseRaw === null ? undefined : decode(baseRaw);
    const localSave = localRaw === null ? undefined : decode(localRaw);
    const remoteSave = decode(remoteRaw);
    const match = key.startsWith('wm-wordmatch-');
    const ledger = key === 'goldy-error-ledger-v1';
    const reviewHistory = key === 'goldy-quiz-review-history-v1';
    const assessment = key === 'wm-practice-assessment-v17';
    const exam = key.startsWith('wm-assessment-blocks-');
    const activity = key.startsWith('wm-learning-activities');
    const order = key.startsWith('wm-study-order-');
    const home = key === 'word-match-home-preview-v1';
    const stats = key === 'wm-learning-stats-v6453';
    const skillProgress=key.startsWith('wm-stage-practice-v6430-');
    const simpleProgress = key.startsWith('wm-listening-progress-') ||
      key.startsWith('wm-journey-game-progress') || key.startsWith('wm-sentences-');
    const matchWeight = save => Object.values(save?.completed || {}).filter(Boolean).length * 100000 +
      Object.values(save?.rounds || {}).reduce((sum, round) => sum + (round?.pairs || 0), 0);

    function combineList(base, local, remote, path, merge) {
      const label = path.at(-1);
      if (home && label === 'examScores') {
        if (importing) return local.length > remote.length ? local : remote;
        if (Array.isArray(base) && same(local.slice(0, base.length), base) &&
            same(remote.slice(0, base.length), base)) {
          return [...remote, ...local.slice(base.length)];
        }
        return local.length >= remote.length ? local : remote;
      }
      const isSet = ['learnedWords', 'passedLevels', 'wordsSeen', 'studyDays', 'completed', 'words',
        'letters', 'sounds', 'reviewOut', 'wrongs', 'examHistory', 'examMistakes', 'history'].includes(label) ||
        /^goldy-quiz-review(?:-local-v1)?$/.test(key);
      if (!isSet) return importing ? remote : local;
      const id = item => isObject(item) && item.id !== undefined
        ? 'id:' + item.id : JSON.stringify(item);
      const toMap = list => new Map((list || []).map(item => [id(item), item]));
      const before = toMap(Array.isArray(base) ? base : []);
      const left = toMap(local);
      const right = toMap(remote);
      const result = [];
      for (const index of new Set([...right.keys(), ...left.keys()])) {
        const value = merge(before.get(index), left.get(index), right.get(index), [...path, index]);
        if (value !== undefined) result.push(value);
      }
      if (label === 'wrongs') return result.sort((a, b) => (a.at || '').localeCompare(b.at || '')).slice(-5);
      return result;
    }

    function merge(base, local, remote, path) {
      const label = path.at(-1);
      if(quizKey(key) && path[0]==='correct' && typeof local==='boolean' && typeof remote==='boolean') return local || remote;
      const matchesRound = match && path.length === 2 &&
        ['rounds', 'completedRounds'].includes(path[0]);
      const isCounter = ((ledger || reviewHistory || assessment) &&
        ['count', 'quiz', 'match', 'correct', 'attempts', 'wrong'].includes(label)) ||
        (match && label === 'total') ||
        (key === 'wm-shared-stage-library-v6430' && path[0] === 'stats' &&
          ['plays', 'wordPlays'].includes(label));
      if (matchesRound && widerCatalog(local,remote)) return combineRounds(local,remote);
      if (!importing && same(local, base)) return remote;
      if (remote === undefined || (!importing && same(remote, base))) return local;
      if (local === undefined) {
        if (importing) return remote;
        // A deletion affects only entries the originating device had seen.
        if (isObject(base) && isObject(remote) && !matchesRound) local = {};
        else if (Array.isArray(base) && Array.isArray(remote)) local = [];
        else return undefined;
      }
      if (isCounter && Number.isFinite(local) && Number.isFinite(remote)) {
        const previous = Number.isFinite(base) ? base : 0;
        return importing ? Math.max(local, remote) : Math.max(0, remote + local - previous);
      }
      if (!isObject(local) && !(home && label === 'examScores') && same(local, remote)) return remote;
      if (matchesRound && isObject(local) && isObject(remote)) return combineRounds(local, remote);
      if (exam && ['active', 'latest'].includes(label) && isObject(local) && isObject(remote)) {
        if (label === 'latest') return rank(local, remote, ['at']);
        return (local.answers?.length || 0) > (remote.answers?.length || 0) ? local : remote;
      }
      if (key === 'wm-match-last-completed-rating-v1' && !path.length && isObject(local) && isObject(remote)) {
        return rank(local, remote, ['completedAt', 'attempts']);
      }
      if (label === 'firstAt' || label === 'firstWrongAt' || label === 'doneAt' ||
          (order && ['learned', 'learnedDays'].includes(path[0]) && path.length === 2) ||
          (stats && path[0] === 'verifiedDates' && path.length === 3) || (activity && path.length === 2)) {
        if (activity && (local === null || remote === null)) return null;
        if (empty(local)) return remote;
        if (empty(remote)) return local;
        return local < remote ? local : remote;
      }
      if (importing && match && path.length === 1 && label === 'level') {
        return matchWeight(localSave) > matchWeight(remoteSave) ? local : remote;
      }
      if (skillProgress && path.length===1 && label==='correct' && Number.isFinite(local) && Number.isFinite(remote)) {
        return Math.max(local,remote);
      }
      if (simpleProgress && Number.isFinite(local) && Number.isFinite(remote)) {
        return Math.max(local, remote);
      }
      if (key === 'wm-v64-learning' && Number.isFinite(local) && Number.isFinite(remote)) {
        return Math.max(local, remote);
      }
      if (label === 'lastAt' || label === 'lastWrongAt') return local > remote ? local : remote;
      if ((match && label === 'bestCombo') || (home && label === 'wordsEliminated')) return Math.max(local, remote);
      if (typeof local === 'boolean' && typeof remote === 'boolean' &&
          (label === 'mastered' || (match && path[0] === 'completed'))) return local || remote;
      if (Array.isArray(local) && Array.isArray(remote)) return combineList(base, local, remote, path, merge);
      if (isObject(local) && isObject(remote)) {
        const old = isObject(base) ? base : {};
        const fields = range(remote, local, old).flatMap(field => {
          const own = (value, prop) => Object.hasOwn(value, prop) ? value[prop] : undefined;
          const value = merge(own(old, field), own(local, field), own(remote, field), [...path, field]);
          return value === undefined ? [] : [[field, value]];
        });
        const result = Object.fromEntries(fields);
        if (exam && path.length === 1 && result.history?.some(entry => entry.id === result.active?.id)) {
          result.active = null;
        }
        if (match && !path.length) {
          const history = result.syncCompletedHistory || {};
          for (const level of range(local.completedRounds, remote.completedRounds)) {
            const a = local.completedRounds?.[level];
            const b = remote.completedRounds?.[level];
            if (!a?.finished || !b?.finished || !a.completedAt || !b.completedAt || a.completedAt === b.completedAt) continue;
            const previous = a.completedAt < b.completedAt ? a : b;
            const id = level + ':' + previous.completedAt;
            history[id] = previous;
          }
          if (Object.keys(history).length) result.syncCompletedHistory = history;
        }
        return result;
      }
      if (local === null && remote !== null && importing) return remote;
      if (importing) return empty(remote) ? local : remote;
      return local;
    }

    const result = merge(previousSave, localSave, remoteSave, []);
    if (result === undefined) return null;
    if (typeof result === 'string' && [localRaw, remoteRaw].includes(result)) return result;
    return protect(JSON.stringify(result));
  }

  root.GoldyLearningMerge = {isKey, mergeSave, same, matchKey, catalogKey, catalogCheckpoint, protectCatalogRaw};
})(globalThis);
