import React, {useEffect, useReducer} from 'react';
import {MECHANICS, initialPack, reducePack} from '../../core/mechanics.js';
import {ui} from '../../content.js';
import './play.css';

const numberWord = {
  kk: {1: 'бір', 2: 'екі', 3: 'үш', 4: 'төрт', 5: 'бес', 6: 'алты', 7: 'жеті', 8: 'сегіз'},
  ru: {1: 'один', 2: 'два', 3: 'три', 4: 'четыре', 5: 'пять', 6: 'шесть', 7: 'семь', 8: 'восемь'},
};
const plates = ['#ffe08a', '#ffd0e4', '#c9ecff', '#d9f5b8', '#e4d6ff', '#ffd8c2'];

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

function plate(emoji = '') {
  return plates[[...emoji].reduce((sum, char) => sum + char.charCodeAt(0), 0) % plates.length];
}

function say(text, lang, muted) {
  if (muted || !text || typeof speechSynthesis === 'undefined') return;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang === 'kk' ? 'kk-KZ' : 'ru-RU';
  utterance.rate = 0.9;
  speechSynthesis.cancel();
  speechSynthesis.speak(utterance);
}

function tone(ok, muted) {
  if (muted || typeof AudioContext === 'undefined') return;
  const context = new AudioContext();
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = 'sine';
  oscillator.frequency.value = ok ? 680 : 240;
  gain.gain.value = 0.05;
  oscillator.connect(gain).connect(context.destination);
  oscillator.start();
  oscillator.stop(context.currentTime + (ok ? 0.18 : 0.1));
  oscillator.onended = () => context.close();
}

function Scene({emoji}) {
  return <span className="scene-plate" style={{'--plate': plate(emoji)}} aria-hidden="true">{emoji}</span>;
}

export default function MechanicGame({pack, lang, muted, onBack, onPlaying}) {
  const [state, dispatch] = useReducer((current, action) => reducePack(current, action, pack), pack, initialPack);
  const copy = ui[lang];
  const round = pack.rounds[Math.min(state.index, pack.rounds.length - 1)];
  const meta = MECHANICS[pack.mechanic];
  const prompt = state.phase === 'done'
    ? (lang === 'kk' ? 'Жарайсың! Бәрін жинадың.' : 'Молодец! Ты всё собрал.')
    : (round.prompt?.[lang] || pack.title[lang]);
  useEffect(() => { onPlaying(true); return () => onPlaying(false); }, [onPlaying]);
  useEffect(() => { say(prompt, lang, muted); }, [state.index, state.phase === 'done', prompt, lang, muted]);
  useEffect(() => { if (state.phase === 'feedback') tone(state.ok, muted); }, [state.phase, state.ok, state.index, muted]);
  const lit = state.phase === 'done' ? state.total : state.index;
  return <main className="play-page">
    <div className="play-stars" aria-label={prompt}>{pack.rounds.map((_, index) => <span key={index} className={index < lit ? 'is-on' : ''}>★</span>)}</div>
    <p className="play-kicker">{meta[lang]} · {Math.min(state.index + 1, state.total)} / {state.total}</p>
    <h1>{pack.title[lang]}</h1>
    <p className="play-prompt">{prompt}</p>
    <button className="play-listen" type="button" onClick={() => say(prompt, lang, muted)} disabled={muted}>{lang === 'kk' ? 'Тыңда' : 'Слушать'}</button>
    {state.phase === 'done'
      ? <section className="play-done"><p className="play-burst">★</p><button className="primary" onClick={() => dispatch({type: 'reset'})}>{copy.again}</button></section>
      : <Round key={`${state.index}-${state.phase}`} round={round} state={state} lang={lang} act={dispatch}/>}
    {state.phase === 'feedback' && <div className={`play-feedback ${state.ok ? 'is-yes' : 'is-no'}`}><p>{state.ok ? copy.good : (lang === 'kk' ? 'Басқасын байқап көр.' : 'Попробуй другую.')}</p><button className="primary" onClick={() => dispatch({type: state.ok ? 'next' : 'retry'})}>{state.ok ? copy.next : copy.retry}</button></div>}
    <button className="secondary" onClick={onBack}>{copy.back}</button>
  </main>;
}

function Round({round, state, lang, act}) {
  if (state.phase === 'cover') return <button className="play-card play-cover" onClick={() => act({type: 'reveal'})}><Scene emoji="✨"/><span>{lang === 'kk' ? 'Картаны аш' : 'Открой карточку'}</span></button>;
  if (state.phase === 'look') return <div className="play-stack"><div className="play-row">{round.items.map(item => <Card key={item.id} face={item} lang={lang}/>)}</div><button className="primary" onClick={() => act({type: 'saw'})}>{lang === 'kk' ? 'Есте сақтадым' : 'Я запомнил'}</button></div>;
  if (state.kind === 'pairs') return <Pairs round={round} state={state} lang={lang} act={act}/>;
  if (state.kind === 'sort') return <Sort round={round} state={state} lang={lang} act={act}/>;
  if (state.kind === 'order') return <Order round={round} state={state} lang={lang} act={act}/>;
  if (state.kind === 'count') return <div className="play-stack"><p className="play-count" aria-hidden="true">{Array.from({length: round.count}, (_, index) => <Scene key={index} emoji={round.emoji}/>)}</p><div className="play-row">{round.options.map(option => <button key={option} className="play-card" disabled={state.phase === 'feedback'} onClick={() => act({type: 'pick', id: option})}><b>{option}</b><span>{numberWord[lang][option] || option}</span></button>)}</div></div>;
  if (state.kind === 'pattern') return <div className="play-stack"><p className="play-sequence">{round.sequence.map((emoji, index) => <Scene key={index} emoji={emoji}/>)}</p><Options options={round.options} lang={lang} disabled={state.phase === 'feedback'} onPick={id => act({type: 'pick', id})}/></div>;
  const revealed = state.kind === 'reveal' ? round.options.find(option => option.id === round.answer) : null;
  return <div className="play-stack">{revealed && <Card face={revealed} lang={lang}/>}<Options options={round.options} lang={lang} disabled={state.phase === 'feedback'} onPick={id => act({type: 'pick', id})}/></div>;
}

function Options({options, lang, disabled, onPick}) {
  return <div className="play-row">{options.map(option => <button key={option.id} className="play-card" disabled={disabled} onClick={() => onPick(option.id)}><Scene emoji={option.emoji}/><span>{option[lang]}</span></button>)}</div>;
}

function Card({face, lang}) {
  return <div className="play-card play-static"><Scene emoji={face.emoji}/><span>{face[lang]}</span></div>;
}

function Pairs({round, state, lang, act}) {
  const cards = shuffle(round.pairs.flatMap(pair => {
    const left = pair.left || pair;
    const right = pair.right || pair;
    return [{card: `${pair.id}:a`, pair: pair.id, face: left}, {card: `${pair.id}:b`, pair: pair.id, face: right}];
  }), state.index + round.pairs.length);
  return <div className="play-row">{cards.map(card => {
    const open = state.open.includes(card.card) || state.matched.includes(card.pair);
    return <button key={card.card} className={`play-card ${open ? '' : 'play-hidden'}`} disabled={state.phase === 'feedback'} onClick={() => act(state.open.length === 2 ? {type: 'clear'} : {type: 'flip', card: card.card, pair: card.pair})}>{open ? <Scene emoji={card.face.emoji}/> : <span className="scene-plate scene-back">?</span>}<span>{open ? card.face[lang] : ''}</span></button>;
  })}</div>;
}

function Sort({round, state, lang, act}) {
  const [selected, setSelected] = React.useState(null);
  const left = round.items.filter(item => !state.placed[item.id]);
  return <div className="play-stack"><div className="play-row">{left.map(item => <button key={item.id} className={`play-card ${selected === item.id ? 'is-selected' : ''}`} disabled={state.phase === 'feedback'} onClick={() => setSelected(item.id)}><Scene emoji={item.emoji}/><span>{item[lang]}</span></button>)}</div><div className="play-row">{round.bins.map(bin => <button key={bin.id} className="play-card play-bin" disabled={!selected || state.phase === 'feedback'} onClick={() => { act({type: 'sort', item: selected, bin: bin.id}); setSelected(null); }}><Scene emoji={bin.emoji}/><span>{bin[lang]}</span></button>)}</div></div>;
}

function Order({round, state, lang, act}) {
  const placed = state.order.map(id => round.steps.find(step => step.id === id));
  const left = round.steps.filter(step => !state.order.includes(step.id));
  return <div className="play-stack"><div className="play-row play-placed">{placed.map(step => <Card key={step.id} face={step} lang={lang}/>)}</div><div className="play-row">{shuffle(left, state.index + placed.length).map(step => <button key={step.id} className="play-card" disabled={state.phase === 'feedback'} onClick={() => act({type: 'place', id: step.id})}><Scene emoji={step.emoji}/><span>{step[lang]}</span></button>)}</div></div>;
}
