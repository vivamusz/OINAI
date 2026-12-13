/** Playable contracts for OINAI mechanics M01–M15. */
export const MECHANICS = {
  M01: {kind: 'choice', kk: 'Қауіпсіз таңдау', ru: 'Безопасный выбор'},
  M02: {kind: 'choice', kk: 'Кім және қайда', ru: 'Кто и где'},
  M03: {kind: 'order', kk: 'Бөлшектерді жина', ru: 'Собери части'},
  M04: {kind: 'choice', kk: 'Танып ал', ru: 'Узнай'},
  M05: {kind: 'pairs', kk: 'Жұбын тап', ru: 'Найди пару'},
  M06: {kind: 'sort', kk: 'Екі топқа бөл', ru: 'Разложи по двум группам'},
  M07: {kind: 'order', kk: 'Суретті жина', ru: 'Собери картинку'},
  M08: {kind: 'count', kk: 'Сана', ru: 'Посчитай'},
  M09: {kind: 'pattern', kk: 'Қатарды жалғастыр', ru: 'Продолжи ряд'},
  M10: {kind: 'reveal', kk: 'Сиқырлы карта', ru: 'Волшебная карточка'},
  M11: {kind: 'order', kk: 'Ретін қой', ru: 'Поставь по порядку'},
  M12: {kind: 'change', kk: 'Не өзгерді', ru: 'Что изменилось'},
  M13: {kind: 'choice', kk: 'Қайда тұр', ru: 'Где находится'},
  M14: {kind: 'choice', kk: 'Жолды тап', ru: 'Найди дорогу'},
  M15: {kind: 'choice', kk: 'Не болады', ru: 'Что произойдёт'},
};

export function kindOf(mechanic) {
  const meta = MECHANICS[mechanic];
  if (!meta) throw new Error(`Unknown mechanic ${mechanic}`);
  return meta.kind;
}

function blank(pack, index) {
  const kind = kindOf(pack.mechanic);
  return {
    mechanic: pack.mechanic,
    kind,
    index,
    total: pack.rounds.length,
    phase: kind === 'reveal' ? 'cover' : kind === 'change' ? 'look' : 'play',
    ok: null,
    picked: null,
    open: [],
    matched: [],
    placed: {},
    order: [],
  };
}

export function initialPack(pack) {
  return blank(pack, 0);
}

function finishIf(state, done) {
  return done ? {...state, phase: 'feedback', ok: true, picked: null} : state;
}

export function reducePack(state, action, pack) {
  if (action.type === 'reset') return initialPack(pack);
  if (!state || state.phase === 'done') return state;
  if (action.type === 'retry') {
    if (state.phase !== 'feedback' || state.ok) return state;
    const next = blank(pack, state.index);
    if (state.kind === 'sort') next.placed = state.placed;
    if (state.kind === 'order') next.order = state.order;
    if (state.kind === 'pairs') {
      next.matched = state.matched;
      next.phase = 'play';
    }
    return next;
  }
  if (action.type === 'next') {
    if (state.phase !== 'feedback' || !state.ok) return state;
    return state.index + 1 >= pack.rounds.length ? {...state, phase: 'done'} : blank(pack, state.index + 1);
  }
  if (state.phase === 'feedback') return state;
  const round = pack.rounds[state.index];
  if (state.kind === 'reveal' && state.phase === 'cover') {
    return action.type === 'reveal' ? {...state, phase: 'play'} : state;
  }
  if (state.kind === 'change' && state.phase === 'look') {
    return action.type === 'saw' ? {...state, phase: 'play'} : state;
  }
  if (state.kind === 'choice' || state.kind === 'reveal' || state.kind === 'count' || state.kind === 'pattern' || state.kind === 'change') {
    if (action.type !== 'pick') return state;
    const answer = state.kind === 'count' ? round.count : state.kind === 'change' ? round.missing : round.answer;
    const ok = action.id === answer;
    return {...state, phase: 'feedback', ok, picked: action.id};
  }
  if (state.kind === 'pairs') {
    if (action.type === 'clear') return {...state, open: []};
    if (action.type !== 'flip') return state;
    if (state.matched.includes(action.pair) || state.open.includes(action.card)) return state;
    if (state.open.length >= 2) return state;
    const open = [...state.open, action.card];
    if (open.length < 2) return {...state, open};
    const [a, b] = open;
    const pairA = a.split(':')[0];
    const pairB = b.split(':')[0];
    if (pairA !== pairB) return {...state, open, ok: false};
    const matched = [...state.matched, pairA];
    const cleared = {...state, open: [], matched, ok: null};
    return finishIf(cleared, matched.length === round.pairs.length);
  }
  if (state.kind === 'sort') {
    if (action.type !== 'sort') return state;
    if (state.placed[action.item]) return state;
    const item = round.items.find(entry => entry.id === action.item);
    if (!item) return state;
    if (item.bin !== action.bin) return {...state, phase: 'feedback', ok: false, picked: action.item};
    const placed = {...state.placed, [action.item]: action.bin};
    return finishIf({...state, placed, picked: null}, Object.keys(placed).length === round.items.length);
  }
  if (state.kind === 'order') {
    if (action.type !== 'place') return state;
    if (state.order.includes(action.id)) return state;
    const expected = round.steps[state.order.length]?.id;
    if (action.id !== expected) return {...state, phase: 'feedback', ok: false, picked: action.id};
    const order = [...state.order, action.id];
    return finishIf({...state, order, picked: null}, order.length === round.steps.length);
  }
  return state;
}
