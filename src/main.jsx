import ChapterPlayer from './features/journey/ChapterPlayer.jsx';
import JourneyPlayer from './features/journey/JourneyPlayer.jsx';
import React,{useState,useEffect,useCallback} from 'react';
import {createRoot} from 'react-dom/client';
import {ui,tr} from './content.js';
import MechanicGame from './features/play/MechanicGame.jsx';
import {packById} from './games/library/packs.js';
import {games,routeFromHash as resolveRoute} from './core/registry.js';
import TeacherPanel from './features/teacher/TeacherPanel.jsx';
import Artwork from './components/Artwork.jsx';
import Dialog from './components/Dialog.jsx';
import SafetyGame from './games/safety/SafetyGame.jsx';
import ProfessionsGame from './games/professions/ProfessionsGame.jsx';
import {text as professionText} from './games/professions/text.js';
import './style.css';
import './storybook.css';
import SafetyArt from './games/safety/SafetyArt.jsx';
import YurtGame from './games/yurt/YurtGame.jsx';
function initialLanguage(){try{return localStorage.getItem('oinai-lang')==='ru'?'ru':'kk'}catch{return 'kk'}}
function routeFromHash(){return resolveRoute(location.hash)}
function initialMute(){try{return localStorage.getItem('oinai-muted')!=='false'}catch{return true}}
function App(){
 const [lang,setLang]=useState(initialLanguage),[route,setRoute]=useState(routeFromHash),[modal,setModal]=useState(null),[playing,setPlaying]=useState(false),[leaving,setLeaving]=useState(false);
 const [muted,setMuted]=useState(initialMute);
 useEffect(()=>{try{localStorage.setItem('oinai-muted',String(muted))}catch{}},[muted]);
 const teacherLabel=lang==='kk'?'Тәрбиеші режимі':'Режим воспитателя';
 const muteLabel=lang==='kk'?(muted?'Дыбысты қосу':'Дыбысты өшіру'):(muted?'Включить звук':'Выключить звук');
 const u=ui[lang];const onPlaying=useCallback(v=>setPlaying(v),[]);
 useEffect(()=>{document.documentElement.lang=lang;document.title=`OINAI — ${u.tagline}`;try{localStorage.setItem('oinai-lang',lang)}catch{}},[lang,u.tagline]);
 useEffect(()=>{const fn=()=>{setRoute(routeFromHash());setModal(null);setLeaving(false);window.scrollTo(0,0)};window.addEventListener('hashchange',fn);return()=>window.removeEventListener('hashchange',fn)},[]);
 function goHome(){if(route!=='home'&&route!=='notfound'&&playing){setLeaving(true);return;}location.hash='/';}
 const logo=<span className="wordmark" aria-label="OINAI">{'OINAI'.split('').map((c,i)=><span key={i}>{c}</span>)}</span>;
 return <><a className="skip" href="#main-content" onClick={event=>{event.preventDefault();document.getElementById('main-content')?.focus();}}>{u.jump}</a><header className="topbar"><button className="logo-button" onClick={goHome} aria-label={`OINAI · ${u.home}`}>{logo}</button><span className="top-tagline">{u.tagline}</span><button className="global-mute" aria-pressed={muted} onClick={()=>setMuted(v=>!v)}>{muteLabel}</button><button className="teacher-entry" disabled={playing} onClick={()=>setModal({type:'teachers'})}>{teacherLabel}</button><div className="language" role="group" aria-label={u.chooseLanguage}>{['ru','kk'].map(l=><button key={l} lang={l} aria-pressed={lang===l} onClick={()=>setLang(l)}>{l==='kk'?'KZ':'RU'}</button>)}</div></header>
 <div id="main-content" tabIndex={-1}>{route==='home'?<main className="home">
  <section className="hero"><Artwork className="hero-left" rect={[0,0,575,273]}/><div className="hero-center"><h1>{logo}</h1><p>{u.tagline}</p><span>{u.choose}</span></div><Artwork className="hero-yurt" rect={[1340,82,332,191]}/><Artwork className="hero-right" rect={[1090,0,244,273]}/></section>
  <section className="world-home" aria-labelledby="world-title"><h2 id="world-title">{lang==='kk'?'Қауіпсіз әлем':'Безопасный мир'}</h2><div className="world-chapters">{[{path:'/journeys/safe-world',kk:'1-тарау · Алғашқы ережелер',ru:'Глава 1 · Первые правила',art:'teacherWalk'},{path:'/journeys/safe-world/adal-azamat',kk:'2-тарау · Адал азамат – тәртіпті бала',ru:'Глава 2 · Адал азамат — честность и порядок',art:'teacherTalk'}].map(chapter=><button key={chapter.path} className="world-chapter" data-home-chapter={chapter.path} onClick={()=>{location.hash=chapter.path}}><SafetyArt name={chapter.art}/><span><strong>{chapter[lang]}</strong><span>{u.play} →</span></span></button>)}</div></section>
  <section className="catalog" aria-label={u.games}>{[['little', lang==='kk'?'Кішкентайлар · 3 жастан':'Малыши · с 3 лет', age=>Number(String(age).split('–')[0])<=3],['middle', lang==='kk'?'Ортаңғы топ · 4 жастан':'Средняя группа · с 4 лет', age=>Number(String(age).split('–')[0])===4],['older', lang==='kk'?'Ересектер · 5 жастан':'Старшие · с 5 лет', age=>Number(String(age).split('–')[0])>=5]].map(([band,label,match])=><div key={band} className="age-band"><h2>{label}</h2><div className="game-grid">{games.filter(game=>match(game.age||'4–7')).map(game=><button key={game.id} data-game={game.id} className={`game-card ready ${game.id==='professions'?'professions-card':''}`} style={{'--card':game.color}} onClick={()=>{location.hash='/'+game.id}}><div className="card-art">{game.image?<img src={`${import.meta.env.BASE_URL}${game.image}`} alt=""/>:game.emoji?<span className="card-emoji" aria-hidden="true">{game.emoji}</span>:<Artwork rect={game.rect}/>}<span className="ready-badge">{u.available}</span></div><h2>{tr(game.title,lang)}</h2><span className="card-action active">{u.play} →</span></button>)}</div></div>)}</section>
  <nav className="bottom-nav" aria-label={u.home}><button className="selected" onClick={goHome}><Artwork rect={[345,560,235,134]}/><span>{u.home}</span></button><button onClick={()=>document.querySelector('.catalog')?.scrollIntoView({behavior:'smooth'})}><Artwork rect={[345,290,235,150]}/><span>{u.games}</span></button><button onClick={()=>setModal({type:'teachers'})}><SafetyArt name="teacherTalk"/><span>{u.teachers}</span></button><button onClick={()=>setModal({type:'about'})}><Artwork rect={[1090,0,244,273]}/><span>{u.about}</span></button></nav>
 </main>:route==='adal-azamat'?<ChapterPlayer lang={lang} onBack={goHome} onPlaying={onPlaying}/>:route==='safe-world'?<JourneyPlayer onNextChapter={()=>{location.hash='/journeys/safe-world/adal-azamat'}} lang={lang} onBack={goHome} onPlaying={onPlaying}/>:route==='safety'?<SafetyGame lang={lang} onBack={goHome} onPlaying={onPlaying}/>:route==='yurt'?<YurtGame lang={lang} onBack={goHome} onPlaying={onPlaying}/>:route==='professions'?<ProfessionsGame muted={muted} lang={lang} onBack={goHome} onPlaying={onPlaying}/>:packById[route]?<MechanicGame pack={packById[route]} muted={muted} lang={lang} onBack={goHome} onPlaying={onPlaying}/>:<main className="panel not-found"><h1>{u.notFound}</h1><button className="primary" onClick={goHome}>{u.home}</button></main>}</div>
 <footer>OINAI · {u.footer}</footer>
 {modal&&<Dialog art={<SafetyArt name="teacherTalk"/>} title={modal.type==='soon'?tr(modal.game.title,lang):modal.type==='teachers'?teacherLabel:u.about} close={()=>setModal(null)} label={u.close}>{modal.type==='teachers'?<TeacherPanel lang={lang} onStart={id=>{setModal(null);location.hash=id==='adal-azamat'?'/journeys/safe-world/adal-azamat':id==='safe-world'?'/journeys/safe-world':'/'+id}}/>:<><p>{modal.type==='soon'?u.soonText:modal.type==='teachers'?u.teacherText:u.aboutText}</p><button className="primary" onClick={()=>{setModal(null);location.hash='/safety'}}>{u.safety} →</button></>}</Dialog>}
 {leaving&&<Dialog art={<SafetyArt name="teacherTalk"/>} title={u.exitTitle} close={()=>setLeaving(false)} label={u.close}><p>{['safe-world','adal-azamat'].includes(route)?(lang==='kk'?'Саяхат барысы осы құрылғыда сақталады.':'Ход путешествия сохраняется на этом устройстве.'):route==='professions'?professionText[lang].leaveText:u.exitText}</p><div className="dialog-actions"><button className="primary" onClick={()=>setLeaving(false)}>{u.stay}</button><button className="secondary" onClick={()=>{setLeaving(false);location.hash='/'}}>{u.leave}</button></div></Dialog>}
 </>;
}
createRoot(document.getElementById('root')).render(<App/>);

