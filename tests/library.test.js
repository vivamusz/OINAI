import test from 'node:test';
import assert from 'node:assert/strict';
import {library} from '../src/games/library/packs.js';
import {MECHANICS, initialPack, reducePack, kindOf} from '../src/core/mechanics.js';
import {games} from '../src/core/registry.js';

function win(pack) {
  let state = initialPack(pack);
  for (let guard = 0; state.phase !== 'done' && guard < 300; guard += 1) {
    const round = pack.rounds[state.index];
    if (state.phase === 'cover') state = reducePack(state, {type: 'reveal'}, pack);
    else if (state.phase === 'look') state = reducePack(state, {type: 'saw'}, pack);
    else if (state.phase === 'feedback') state = reducePack(state, {type: state.ok ? 'next' : 'retry'}, pack);
    else if (state.kind === 'pairs') {
      if (state.open.length === 2) state = reducePack(state, {type: 'clear'}, pack);
      else {
        const pair = round.pairs.find(item => !state.matched.includes(item.id));
        const card = state.open.length ? `${pair.id}:b` : `${pair.id}:a`;
        state = reducePack(state, {type: 'flip', card, pair: pair.id}, pack);
      }
    } else if (state.kind === 'sort') {
      const item = round.items.find(entry => !state.placed[entry.id]);
      state = reducePack(state, {type: 'sort', item: item.id, bin: item.bin}, pack);
    } else if (state.kind === 'order') state = reducePack(state, {type: 'place', id: round.steps[state.order.length].id}, pack);
    else if (state.kind === 'count') state = reducePack(state, {type: 'pick', id: round.count}, pack);
    else if (state.kind === 'change') state = reducePack(state, {type: 'pick', id: round.missing}, pack);
    else state = reducePack(state, {type: 'pick', id: round.answer}, pack);
  }
  assert.equal(state.phase, 'done', pack.id);
}

test('sixty-nine catalog games run on the fifteen engines', () => {
  assert.equal(library.length, 69);
  assert.equal(new Set(library.map(game => game.number)).size, 69);
  assert.deepEqual(new Set(library.map(game => game.mechanic)), new Set(Object.keys(MECHANICS)));
  for (const game of library) {
    assert.equal(kindOf(game.mechanic), MECHANICS[game.mechanic].kind);
    assert.equal(game.rounds.length, 3);
    for (const lang of ['kk', 'ru']) assert.ok(game.title[lang].trim() && game.goal[lang].trim());
    win(game);
  }
});

test('home catalog contains every numbered game and no coming-soon card', () => {
  assert.equal(games.length, 72);
  assert.equal(games.filter(game => !game.ready).length, 0);
  assert.deepEqual(games.slice(0, 13).map(game => game.id), ['counting', 'shapes', 'colors', 'memory', 'animals', 'patterns', 'safety', 'professions', 'yurt', 'food', 'seasons', 'birds', 'wildlife']);
  for (const mechanic of Object.keys(MECHANICS)) assert.ok(games.some(game => game.mechanic === mechanic), mechanic);
});
