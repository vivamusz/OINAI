import test from 'node:test';
import assert from 'node:assert/strict';
import {MECHANICS, initialPack, reducePack} from '../src/core/mechanics.js';

const L = (kk, ru) => ({kk, ru});
const choiceRound = (answer = 'o0') => ({
  prompt: L('Сұрақ', 'Вопрос'),
  options: [{id: 'o0', kk: 'Иә', ru: 'Да', emoji: '✅'}, {id: 'o1', kk: 'Жоқ', ru: 'Нет', emoji: '❌'}],
  answer,
});

function play(mechanic, round, actions) {
  const pack = {mechanic, rounds: [round, choiceRound()]};
  let state = initialPack(pack);
  for (const action of actions) state = reducePack(state, action, pack);
  return state;
}

test('all fifteen mechanics have a kind', () => {
  assert.deepEqual(Object.keys(MECHANICS), Array.from({length: 15}, (_, i) => `M${String(i + 1).padStart(2, '0')}`));
  for (const meta of Object.values(MECHANICS)) assert.ok(meta.kind && meta.kk && meta.ru);
});

test('choice mechanics accept only the right answer and then advance', () => {
  for (const mechanic of ['M01', 'M02', 'M04', 'M13', 'M14', 'M15']) {
    let state = play(mechanic, choiceRound('o1'), [{type: 'pick', id: 'o0'}]);
    assert.equal(state.ok, false);
    state = reducePack(state, {type: 'retry'}, {mechanic, rounds: [choiceRound('o1'), choiceRound()]});
    assert.equal(state.phase, 'play');
    state = reducePack(state, {type: 'pick', id: 'o1'}, {mechanic, rounds: [choiceRound('o1'), choiceRound()]});
    assert.equal(state.ok, true);
    state = reducePack(state, {type: 'next'}, {mechanic, rounds: [choiceRound('o1'), choiceRound()]});
    assert.equal(state.index, 1);
  }
});

test('reveal card stays hidden until opened', () => {
  const pack = {mechanic: 'M10', rounds: [choiceRound('o0')]};
  let state = initialPack(pack);
  assert.equal(state.phase, 'cover');
  assert.equal(reducePack(state, {type: 'pick', id: 'o0'}, pack).phase, 'cover');
  state = reducePack(state, {type: 'reveal'}, pack);
  state = reducePack(state, {type: 'pick', id: 'o0'}, pack);
  assert.equal(state.ok, true);
  assert.equal(reducePack(state, {type: 'next'}, pack).phase, 'done');
});

test('pairs close a mismatch and finish on the last match', () => {
  const round = {pairs: [{id: 'a', kk: 'А', ru: 'А', emoji: '🍎'}, {id: 'b', kk: 'Б', ru: 'Б', emoji: '🐻'}]};
  const pack = {mechanic: 'M05', rounds: [round]};
  let state = initialPack(pack);
  state = reducePack(state, {type: 'flip', card: 'a:a', pair: 'a'}, pack);
  state = reducePack(state, {type: 'flip', card: 'b:a', pair: 'b'}, pack);
  assert.equal(state.ok, false);
  state = reducePack(state, {type: 'clear'}, pack);
  state = reducePack(state, {type: 'flip', card: 'a:a'}, pack);
  state = reducePack(state, {type: 'flip', card: 'a:b'}, pack);
  assert.deepEqual(state.matched, ['a']);
  state = reducePack(state, {type: 'flip', card: 'b:a'}, pack);
  state = reducePack(state, {type: 'flip', card: 'b:b'}, pack);
  assert.equal(state.phase, 'feedback');
  assert.equal(state.ok, true);
});

test('sort and order keep correct steps after a mistake', () => {
  const sortPack = {mechanic: 'M06', rounds: [{items: [{id: 'cat', bin: 'home'}, {id: 'fox', bin: 'wild'}], bins: []}]};
  let state = reducePack(initialPack(sortPack), {type: 'sort', item: 'cat', bin: 'wild'}, sortPack);
  assert.equal(state.ok, false);
  state = reducePack(state, {type: 'retry'}, sortPack);
  state = reducePack(state, {type: 'sort', item: 'cat', bin: 'home'}, sortPack);
  state = reducePack(state, {type: 'sort', item: 'fox', bin: 'wild'}, sortPack);
  assert.equal(state.ok, true);
  const orderPack = {mechanic: 'M03', rounds: [{steps: [{id: '1'}, {id: '2'}]}]};
  state = reducePack(initialPack(orderPack), {type: 'place', id: '2'}, orderPack);
  assert.equal(state.ok, false);
  state = reducePack(state, {type: 'retry'}, orderPack);
  state = reducePack(state, {type: 'place', id: '1'}, orderPack);
  state = reducePack(state, {type: 'place', id: '2'}, orderPack);
  assert.equal(state.ok, true);
});

test('count, pattern and change rounds', () => {
  const count = {mechanic: 'M08', rounds: [{count: 3, emoji: '⭐'}]};
  let state = reducePack(initialPack(count), {type: 'pick', id: 3}, count);
  assert.equal(state.ok, true);
  const pattern = {mechanic: 'M09', rounds: [{answer: 'red'}]};
  state = reducePack(initialPack(pattern), {type: 'pick', id: 'blue'}, pattern);
  assert.equal(state.ok, false);
  const change = {mechanic: 'M12', rounds: [{missing: 'ball'}]};
  state = initialPack(change);
  assert.equal(state.phase, 'look');
  assert.equal(reducePack(state, {type: 'pick', id: 'ball'}, change).phase, 'look');
  state = reducePack(state, {type: 'saw'}, change);
  state = reducePack(state, {type: 'pick', id: 'ball'}, change);
  assert.equal(state.ok, true);
});
