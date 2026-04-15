import { useState, useEffect, useCallback, useRef } from 'react'
import heroImg from './assets/hero.png'
import './App.css'

const KIRTANS = [
  { en: "Sona Na Mehal Ame Mangya", hi: "सोना ना महल अमे मांग्या" },
  { en: "Tamari Murti Vina", hi: "तारी मूर्ति विना" },
  { en: "Chhoji Amaru Jivan Pramukh Swami", hi: "छोजी अमारु जीवन प्रमुख स्वामी" },
  { en: "Apni Murti Ma", hi: "आपनी मूर्ति मां" },
  { en: "Swaminarayan Dhun", hi: "स्वामिनारायण धुन" },
  { en: "Lakh Lakh Vandan", hi: "लाख लाख वंदन" },
  { en: "Jogi Tara Nam No Pratap", hi: "जोगी तारा नाम नो प्रताप" },
  { en: "Bolya Shri Hari Re", hi: "बोल्या श्री हरी रे" },
  { en: "Mare Swami Ne Raji Karva Chhe", hi: "मारे स्वामी ने राजी करवा छे" },
  { en: "Aaj Shubh Din Aayo", hi: "आज शुभ दिन आयो" },
  { en: "Ghanshyam Ghanshyam", hi: "घनश्याम घनश्याम" },
  { en: "Swaminarayan Namni Ho", hi: "स्वामिनारायण नामनी हो" },
  { en: "Valam Vadhamna Ho", hi: "वालम वधामना हो" },
  { en: "Satsang Jivo", hi: "सत्संग जीवो" },
  { en: "Mukhdu Joiyu Re", hi: "मुखडु जोइयु रे" }
];

function App() {
  const [view, setView] = useState('splash');
  const [teamA, setTeamA] = useState('Team A');
  const [teamB, setTeamB] = useState('Team B');
  const [rounds, setRounds] = useState(3);
  const [timeLimit, setTimeLimit] = useState(120);

  const [currentRound, setCurrentRound] = useState(1);
  const [currentTeam, setCurrentTeam] = useState('A');
  const [scores, setScores] = useState({ A: 0, B: 0 });
  const [countdown, setCountdown] = useState(3);
  const [timeLeft, setTimeLeft] = useState(120);
  const [currentKirtan, setCurrentKirtan] = useState(null);
  const [gameActive, setGameActive] = useState(false);

  const [shuffledKirtans, setShuffledKirtans] = useState([]);
  const [kirtanIndex, setKirtanIndex] = useState(0);

  const lastTiltRef = useRef(0); // 0: flat, 1: correct, -1: skip

  // Shuffle Kirtans
  const shuffle = useCallback(() => {
    const arr = [...KIRTANS].sort(() => Math.random() - 0.5);
    setShuffledKirtans(arr);
    setKirtanIndex(0);
    setCurrentKirtan(arr[0]);
  }, []);

  // Splash logic
  useEffect(() => {
    if (view === 'splash') {
      const timer = setTimeout(() => setView('setup'), 2500);
      return () => clearTimeout(timer);
    }
  }, [view]);

  // Countdown logic
  useEffect(() => {
    if (view === 'countdown') {
      if (countdown > 0) {
        const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
        return () => clearTimeout(timer);
      } else {
        setView('gameplay');
        setGameActive(true);
        setTimeLeft(timeLimit);
      }
    }
  }, [view, countdown, timeLimit]);

  // Game timer
  useEffect(() => {
    if (view === 'gameplay' && timeLeft > 0 && gameActive) {
      const timer = setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
      return () => clearInterval(timer);
    } else if (timeLeft === 0 && view === 'gameplay') {
      endTurn();
    }
  }, [view, timeLeft, gameActive]);

  const endTurn = () => {
    setGameActive(false);
    if (currentTeam === 'A') {
      setCurrentTeam('B');
      setCountdown(3);
      setView('instructions');
    } else {
      if (currentRound < rounds) {
        setCurrentRound(prev => prev + 1);
        setCurrentTeam('A');
        setCountdown(3);
        setView('instructions');
      } else {
        setView('results');
      }
    }
  };

  const nextKirtan = (isCorrect) => {
    if (isCorrect) {
      setScores(prev => ({ ...prev, [currentTeam]: prev[currentTeam] + 1 }));
    }
    const nextIdx = (kirtanIndex + 1) % shuffledKirtans.length;
    setKirtanIndex(nextIdx);
    setCurrentKirtan(shuffledKirtans[nextIdx]);
  };

  // Tilt Detection
  const handleOrientation = useCallback((event) => {
    if (view !== 'gameplay' || !gameActive) return;

    // Gamma: left-to-right tilt (around y-axis)
    const { gamma } = event;

    // Adjusted thresholds for easier trigger (25 degrees)
    // Left (Skip): gamma < -25
    // Right (Correct): gamma > 25

    if (gamma > 25 && lastTiltRef.current !== 1) {
      nextKirtan(true); // Correct
      lastTiltRef.current = 1;
      setTimeout(() => { lastTiltRef.current = 0 }, 800); // Faster debounce
    } else if (gamma < -25 && lastTiltRef.current !== -1) {
      nextKirtan(false); // Skip
      lastTiltRef.current = -1;
      setTimeout(() => { lastTiltRef.current = 0 }, 800); // Faster debounce
    } else if (Math.abs(gamma) < 10) {
      lastTiltRef.current = 0;
    }
  }, [view, gameActive, kirtanIndex, shuffledKirtans, currentTeam]);

  useEffect(() => {
    window.addEventListener('deviceorientation', handleOrientation);
    return () => window.removeEventListener('deviceorientation', handleOrientation);
  }, [handleOrientation]);

  const requestPermission = () => {
    if (typeof DeviceOrientationEvent !== 'undefined' &&
      typeof DeviceOrientationEvent.requestPermission === 'function') {
      DeviceOrientationEvent.requestPermission()
        .then(response => {
          if (response === 'granted') {
            setView('countdown');
          }
        })
        .catch(console.error);
    } else {
      setView('countdown');
    }
  };

  const startNewGame = () => {
    shuffle();
    setScores({ A: 0, B: 0 });
    setCurrentRound(1);
    setCurrentTeam('A');
    setView('instructions');
  };

  const getWinner = () => {
    if (scores.A > scores.B) return { name: teamA, result: "WINNER" };
    if (scores.B > scores.A) return { name: teamB, result: "WINNER" };
    return { name: "Both Teams", result: "TIED" };
  };

  const winner = getWinner();

  return (
    <div className="app-container">
      {view === 'splash' && (
        <div className="screen fade-in">
          <div style={{ background: 'white', padding: '20px', borderRadius: '15px', marginBottom: '20px' }}>
            <img src={heroImg} alt="Kirtan Clash" width="100" />
          </div>
          <h1 style={{ fontSize: '2.5rem', marginBottom: '10px' }}>Kirtan Clash</h1>
          <p style={{ fontStyle: 'italic', opacity: 0.8 }}>Loading...</p>
        </div>
      )}

      {view === 'setup' && (
        <div className="screen fade-in">
          <h1 style={{ marginBottom: '20px' }}>Kirtan Clash</h1>

          <div className="input-group" style={{ marginBottom: '12px' }}>
            <label>Team A</label>
            <input type="text" value={teamA} onChange={(e) => setTeamA(e.target.value)} placeholder="Team A" />
          </div>

          <div className="input-group" style={{ marginBottom: '12px' }}>
            <label>Team B</label>
            <input type="text" value={teamB} onChange={(e) => setTeamB(e.target.value)} placeholder="Team B" />
          </div>

          <div className="slider-group" style={{ width: '100%', marginBottom: '15px' }}>
            <label style={{ fontSize: '0.8rem' }}>Rounds: {rounds}</label>
            <input type="range" min="1" max="10" value={rounds} onChange={(e) => setRounds(parseInt(e.target.value))} />
          </div>

          <div className="slider-group" style={{ width: '100%', marginBottom: '20px' }}>
            <label style={{ fontSize: '0.8rem' }}>Time: {timeLimit}s</label>
            <input type="range" min="30" max="180" step="10" value={timeLimit} onChange={(e) => setTimeLimit(parseInt(e.target.value))} />
          </div>

          <button className="btn btn-primary" style={{ width: '100%' }} onClick={startNewGame}>
            Game Start
          </button>
        </div>
      )}

      {view === 'instructions' && (
        <div className="screen fade-in">
          <h1 style={{ marginBottom: '10px' }}>{currentTeam === 'A' ? teamA : teamB}</h1>
          <p style={{ marginBottom: '40px', opacity: 0.9 }}>Round {currentRound}</p>

          <div className="card" style={{ marginBottom: '30px', width: '100%' }}>
            <h2 style={{ marginBottom: '20px' }}>Hold the phone to your forehead</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <p>Tilt Right if Correct</p>
              <p>Tilt Left to Skip</p>
            </div>
          </div>

          <button className="btn btn-outline pulse" onClick={requestPermission}>
            READY
          </button>
        </div>
      )}

      {view === 'countdown' && (
        <div className="screen">
          <h1 style={{ fontSize: '8rem' }} className="fade-in">{countdown}</h1>
        </div>
      )}

      {view === 'gameplay' && (
        <div
          className="screen"
          style={{
            justifyContent: 'space-between',
            padding: '20px',
            backgroundColor: lastTiltRef.current === 1 ? '#4caf50' : lastTiltRef.current === -1 ? '#f44336' : 'var(--bg-primary)',
            transition: 'background-color 0.3s ease'
          }}
        >
          {/* Header */}
          <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div style={{ fontSize: '0.9rem', fontWeight: 'bold' }}>
              Round {currentRound}/{rounds}
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '0.7rem', opacity: 0.8 }}>Timer</div>
              <div style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>{timeLeft}s</div>
            </div>
          </div>

          {/* Center Card with Tap Fallback */}
          <div
            className="card kirtan-card"
            style={{
              flex: 1,
              margin: '20px 0',
              position: 'relative',
              display: 'flex',
              flexDirection: 'row',
              padding: 0,
              overflow: 'hidden'
            }}
          >
            {/* Left side tap to skip */}
            <div onClick={() => nextKirtan(false)} style={{ flex: 1, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '10px' }}>
              {/* Content is shared */}
            </div>

            <div style={{ position: 'absolute', width: '100%', height: '100%', pointerEvents: 'none', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', padding: '20px' }}>
              <h2 className="kirtan-name-en">{currentKirtan?.en}</h2>
              <h2 className="kirtan-name-hi">{currentKirtan?.hi}</h2>
            </div>

            {/* Right side tap to correct */}
            <div onClick={() => nextKirtan(true)} style={{ flex: 1, height: '100%' }}>
            </div>
          </div>

          {/* Footer Info & Buttons */}
          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '20px' }}>
            <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', fontSize: '1.1rem' }}>
              <div>{teamA}: <b>{scores.A}</b></div>
              <div>{teamB}: <b>{scores.B}</b></div>
            </div>

            <div style={{ display: 'flex', gap: '15px', width: '100%' }}>
              <button className="btn btn-primary" onClick={() => nextKirtan(false)} style={{ flex: 1, padding: '5px' }}>Skip</button>
              <button className="btn btn-primary" onClick={() => nextKirtan(true)} style={{ flex: 1, padding: '5px' }}>Correct</button>
            </div>
          </div>

          <p style={{ fontSize: '0.7rem', opacity: 0.5, marginTop: '5px' }}>
            Tip: Tilt Left/Right or Tap sides of the card
          </p>
        </div>
      )}

      {view === 'results' && (
        <div className="screen fade-in">
          <h2 className="winner-text">
            {winner.name === "Both Teams" ? "IT'S A TIE! 🤝" : `WINNER: ${winner.name} 🎉`}
          </h2>

          <div className="card" style={{ width: '100%', marginBottom: '40px', background: 'transparent', boxShadow: 'none', padding: 0 }}>
            <div className={`results-item ${scores.A >= scores.B ? 'winner' : 'loser'}`}>
              <div className="team-info">
                <span className="team-name">{teamA}</span>
                {scores.A >= scores.B && <span className="winner-label">{scores.A === scores.B ? "TIED" : "WINNER"}</span>}
              </div>
              <span className="team-score">{scores.A}</span>
            </div>

            <div className={`results-item ${scores.B >= scores.A ? 'winner' : 'loser'}`}>
              <div className="team-info">
                <span className="team-name">{teamB}</span>
                {scores.B >= scores.A && <span className="winner-label">{scores.B === scores.A ? "TIED" : "WINNER"}</span>}
              </div>
              <span className="team-score">{scores.B}</span>
            </div>
          </div>

          <button className="btn btn-primary" style={{ width: '100%' }} onClick={() => setView('setup')}>
            Play Again
          </button>
        </div>
      )}
    </div>
  )
}

export default App
