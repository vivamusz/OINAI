import React, {useEffect, useReducer} from 'react';
import {MECHANICS, initialPack, reducePack} from '../../core/mechanics.js';
import {ui} from '../../content.js';
import './play.css';

const numberWord = {
  kk: {1: 'бір', 2: 'екі', 3: 'үш', 4: 'төрт', 5: 'бес', 6: 'алты', 7: 'жеті'},
  ru: {1: 'один', 2: 'два', 3: 'три', 4: 'четыре', 5: 'пять', 6: 'шесть', 7: 'семь'},
};

function shuffle(items, seed) {
  const list = items.slice();
  let value = seed + 1;
  for (let index = list.length - 1; index > 0; index -= 1) {
    value = (value * 1103515245 + 12345) % 2147483648;
    const swap = value % (index + 1);
    [list[index], list[swap]] = [list[swap], list[index]];
  }
  return list;
}

function tone(ok, muted) {
  if (muted || typeof AudioContext === 'undefined') return;
  const context = new AudioContext();
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.frequency.value = ok ? 660 : 220;
  gain.gain.value = 0.04;
  oscillator.connect(gain).connect(context.destination);
  oscillator.start();
  oscillator.stop(context.currentTime + 0.12);
  oscillator.onended = () => context.close();
}

export default function MechanicGame({pack, lang, muted, onBack, onPlaying}) {
  const [state, dispatch] = useReducer((current, action) => reducePack(current, action, pack), pack, initialPack);
  const copy = ui[lang];
  const round = pack.rounds[Math.min(state.index, pack.rounds.length - 1)];
  const meta = MECHANICS[pack.mechanic];
  useEffect(() => { onPlaying(true); return () => onPlaying(false); }, [onPlaying]);
  useEffect(() => { if (state.phase === 'feedback') tone(state.ok, muted); }, [state.phase, state.ok, state.index, muted]);
  function act(action) { dispatch(action); }
  const prompt = round.prompt?.[lang];
  return <main className="play-page">
    <p className="play-kicker">{meta[lang]} · {state.index + 1} / {state.total}</p>
    <h1>{pack.title[lang]}</h1>
    {state.phase !== 'done' && prompt && <p className="play-prompt">{prompt}</p>}
    {state.phase === 'done' ? <section className="play-done"><p>{copy.good}</p><button className="primary" onClick={() => act({type: 'reset'})}>{copy.again}</button></section> : <Round key={state.index} round={round} state={state} lang={lang} act={act}/>}
    {state.phase === 'feedback' && <div className="play-feedback"><p>{state.ok ? copy.good : copy.wrong}</p><button className="primary" onClick={() => act({type: state.ok ? 'next' : 'retry'})}>{state.ok ? copy.next : copy.retry}</button></div>}
    <button className="secondary" onClick={onBack}>{copy.back}</button>
  </main>;
}

function Round({round, state, lang, act}) {
  if (state.phase === 'cover') return <button className="play-card play-cover" onClick={() => act({type: 'reveal'})}>{lang === 'kk' ? 'Картаны аш' : 'Открой карточку'}</button>;
  if (state.phase === 'look') return <div className="play-stack"><div className="play-row">{round.items.map(item => <Card key={item.id} face={item} lang={lang}/>)}</div><button className="primary" onClick={() => act({type: 'saw'})}>{lang === 'kk' ? 'Есте сақтадым' : 'Я запомнил'}</button></div>;
  if (state.kind === 'pairs') return <Pairs round={round} state={state} lang={lang} act={act}/>;
  if (state.kind === 'sort') return <Sort round={round} state={state} lang={lang} act={act}/>;
  if (state.kind === 'order') return <Order round={round} state={state} lang={lang} act={act}/>;
  if (state.kind === 'count') return <div className="play-stack"><p className="play-count" aria-hidden="true">{round.emoji.repeat(round.count)}</p><div className="play-row">{round.options.map(option => <button key={option} className="play-card" disabled={state.phase === 'feedback'} onClick={() => act({type: 'pick', id: option})}><b>{option}</b><span>{numberWord[lang][option]}</span></button>)}</div></div>;
  if (state.kind === 'pattern') return <div className="play-stack"><p className="play-sequence">{round.sequence.join(' ')}</p><Options options={round.options} lang={lang} disabled={state.phase === 'feedback'} onPick={id => act({type: 'pick', id})}/></div>;
  const options = round.options;
  const revealed = state.kind === 'reveal' ? options.find(option => option.id === round.answer) : null;
  return <div className="play-stack">{revealed && <Card face={revealed} lang={lang}/>}<Options options={options} lang={lang} disabled={state.phase === 'feedback'} onPick={id => act({type: 'pick', id})}/></div>;
}

function Options({options, lang, disabled, onPick}) {
  return <div className="play-row">{options.map(option => <button key={option.id} className="play-card" disabled={disabled} onClick={() => onPick(option.id)}><span className="play-emoji">{option.emoji}</span><span>{option[lang]}</span></button>)}</div>;
}

function Card({face, lang}) {
  return <div className="play-card play-static"><span className="play-emoji">{face.emoji}</span><span>{face[lang]}</span></div>;
}

function Pairs({round, state, lang, act}) {
  const cards = shuffle(round.pairs.flatMap(pair => {
    const left = pair.left || pair;
    const right = pair.right || pair;
    return [{card: `${pair.id}:a`, pair: pair.id, face: left}, {card: `${pair.id}:b`, pair: pair.id, face: right}];
  }), state.index + round.pairs.length);
  return <div className="play-row">{cards.map(card => {
    const open = state.open.includes(card.card) || state.matched.includes(card.pair);
    return <button key={card.card} className={`play-card ${open ? '' : 'play-hidden'}`} disabled={state.phase === 'feedback'} onClick={() => act(state.open.length === 2 ? {type: 'clear'} : {type: 'flip', card: card.card, pair: card.pair})}><span className="play-emoji">{open ? card.face.emoji : '?'}</span><span>{open ? card.face[lang] : (lang === 'kk' ? 'Жабық' : 'Закрыто')}</span></button>;
  })}</div>;
}

function Sort({round, state, lang, act}) {
  const [selected, setSelected] = React.useState(null);
  const left = round.items.filter(item => !state.placed[item.id]);
  return <div className="play-stack"><div className="play-row">{left.map(item => <button key={item.id} className={`play-card ${selected === item.id ? 'is-selected' : ''}`} disabled={state.phase === 'feedback'} onClick={() => setSelected(item.id)}><span className="play-emoji">{item.emoji}</span><span>{item[lang]}</span></button>)}</div><div className="play-row">{round.bins.map(bin => <button key={bin.id} className="play-card play-bin" disabled={!selected || state.phase === 'feedback'} onClick={() => { act({type: 'sort', item: selected, bin: bin.id}); setSelected(null); }}><span className="play-emoji">{bin.emoji}</span><span>{bin[lang]}</span></button>)}</div></div>;
}

function Order({round, state, lang, act}) {
  const placed = state.order.map(id => round.steps.find(step => step.id === id));
  const left = round.steps.filter(step => !state.order.includes(step.id));
  return <div className="play-stack"><div className="play-row play-placed">{placed.map(step => <Card key={step.id} face={step} lang={lang}/>)}</div><div className="play-row">{shuffle(left, state.index + placed.length).map(step => <button key={step.id} className="play-card" disabled={state.phase === 'feedback'} onClick={() => act({type: 'place', id: step.id})}><span className="play-emoji">{step.emoji}</span><span>{step[lang]}</span></button>)}</div></div>;
}
