import {library} from '../games/library/packs.js';

const legacy = [
  ['counting', '#ecd5ff', [50, 290, 278, 150]],
  ['shapes', '#fff1ac', [345, 290, 235, 150]],
  ['colors', '#ffd7ed', [598, 290, 236, 150]],
  ['memory', '#c8f0ff', [850, 290, 232, 150]],
  ['animals', '#d8f5b4', [1100, 290, 232, 150]],
  ['patterns', '#ffe2b9', [1355, 290, 267, 150]],
  ['safety', '#cbeeff', [50, 560, 278, 134]],
  ['yurt', '#ebd8ff', [345, 560, 235, 134]],
  ['food', '#ffd8de', [598, 560, 236, 134]],
  ['seasons', '#e3f7b2', [850, 560, 232, 134]],
  ['birds', '#d1eeff', [1100, 560, 232, 134]],
  ['wildlife', '#f3d8fa', [1355, 560, 267, 134]],
];
const titles = {
  counting: ['Санап үйрен', 'Учимся считать'],
  shapes: ['Пішіндер', 'Фигуры'],
  colors: ['Түстер', 'Цвета'],
  memory: ['Жұбын тап', 'Найди пару'],
  animals: ['Жануарлар', 'Животные'],
  patterns: ['Заңдылықты тап', 'Продолжи ряд'],
  safety: ['ТЖ кезіндегі әрекеттер', 'Действия при ЧС'],
  yurt: ['Киіз үйдің құрылысы', 'Устройство юрты'],
  food: ['Ұлттық тағамдар', 'Национальные блюда'],
  seasons: ['Жыл мезгілдері', 'Времена года'],
  birds: ['Үй құстары мен жабайы құстар', 'Домашние и дикие птицы'],
  wildlife: ['Үй жануарлары мен жабайы жануарлар', 'Домашние и дикие животные'],
};
const byId = Object.fromEntries(library.map(game => [game.id, game]));
const legacyIds = new Set(legacy.map(([id]) => id));

export const games = legacy.map(([id, color, rect]) => ({
  id,
  title: {kk: titles[id][0], ru: titles[id][1]},
  color,
  ready: true,
  rect,
  age: byId[id]?.age || (id === 'safety' ? '4–7' : '3–6'),
  mechanic: byId[id]?.mechanic || {safety: 'M01', yurt: 'M03'}[id] || null,
  emoji: byId[id]?.emoji,
})).concat([{
  id: 'professions',
  title: {kk: 'Мамандықтар', ru: 'Профессии'},
  color: '#ffe4a8',
  ready: true,
  mechanic: 'M02',
  age: '4–7',
  image: 'assets/professions/hero-city-map.jpg',
}]);

const rest = library.filter(game => !legacyIds.has(game.id)).sort((a, b) => a.number - b.number).map(game => ({
  id: game.id,
  title: game.title,
  color: game.color,
  ready: true,
  mechanic: game.mechanic,
  emoji: game.emoji,
  age: game.age,
  number: game.number,
}));
const professions = games.pop();
games.splice(7, 0, professions);
games.push(...rest);

export const playableGames = games.filter(game => game.ready);
export function routeFromHash(hash) {
  if (hash === '' || hash === '#/') return 'home';
  if (hash === '#/journeys/safe-world/adal-azamat') return 'adal-azamat';
  if (hash === '#/journeys/safe-world') return 'safe-world';
  const id = hash.startsWith('#/') ? hash.slice(2) : null;
  return playableGames.some(game => game.id === id) ? id : 'notfound';
}
