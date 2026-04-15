import React, { useState, useEffect, useRef } from 'react';

const GRID_SIZE = 20;
const CELL_SIZE = 20;
const GAME_SPEED = 60;

const INITIAL_SNAKE = [
  { x: 10, y: 10 },
  { x: 10, y: 11 },
  { x: 10, y: 12 },
];
const INITIAL_DIRECTION = { x: 0, y: -1 };

const TRACKS = [
  {
    id: 1,
    title: "SECTOR_1_AUDIO.WAV",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3"
  },
  {
    id: 2,
    title: "CORRUPT_DATA_STREAM",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3"
  },
  {
    id: 3,
    title: "VOID_RESONANCE.DAT",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3"
  }
];

export default function App() {
  // Game State
  const [snake, setSnake] = useState(INITIAL_SNAKE);
  const [direction, setDirection] = useState(INITIAL_DIRECTION);
  const [food, setFood] = useState({ x: 15, y: 5 });
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [isGameStarted, setIsGameStarted] = useState(false);
  
  const directionRef = useRef(INITIAL_DIRECTION);
  const lastProcessedDirectionRef = useRef(INITIAL_DIRECTION);

  // Music Player State
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.5);
  const [progress, setProgress] = useState(0);
  const audioRef = useRef<HTMLAudioElement>(null);

  // Game Loop
  useEffect(() => {
    if (gameOver || !isGameStarted) return;

    const moveSnake = () => {
      const head = snake[0];
      const currentDir = directionRef.current;
      lastProcessedDirectionRef.current = currentDir;
      
      const newHead = { x: head.x + currentDir.x, y: head.y + currentDir.y };

      // Wall collision
      if (
        newHead.x < 0 ||
        newHead.x >= GRID_SIZE ||
        newHead.y < 0 ||
        newHead.y >= GRID_SIZE ||
        snake.some((segment) => segment.x === newHead.x && segment.y === newHead.y)
      ) {
        setGameOver(true);
        return;
      }

      const newSnake = [newHead, ...snake];
      
      // Food collision
      if (newHead.x === food.x && newHead.y === food.y) {
        setScore((s) => s + 10);
        let newFood;
        while (true) {
          newFood = {
            x: Math.floor(Math.random() * GRID_SIZE),
            y: Math.floor(Math.random() * GRID_SIZE),
          };
          if (!newSnake.some((segment) => segment.x === newFood.x && segment.y === newFood.y)) {
            break;
          }
        }
        setFood(newFood);
      } else {
        newSnake.pop();
      }
      setSnake(newSnake);
    };

    const timerId = setTimeout(moveSnake, GAME_SPEED);
    return () => clearTimeout(timerId);
  }, [snake, gameOver, isGameStarted, food]);

  // Keyboard Controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }

      if (gameOver) {
        if (e.key === 'Enter' || e.key === ' ') {
          resetGame();
        }
        return;
      }

      const currentDir = lastProcessedDirectionRef.current;
      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          if (currentDir.y !== 1) directionRef.current = { x: 0, y: -1 };
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          if (currentDir.y !== -1) directionRef.current = { x: 0, y: 1 };
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          if (currentDir.x !== 1) directionRef.current = { x: -1, y: 0 };
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          if (currentDir.x !== -1) directionRef.current = { x: 1, y: 0 };
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameOver]);

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    directionRef.current = INITIAL_DIRECTION;
    lastProcessedDirectionRef.current = INITIAL_DIRECTION;
    setScore(0);
    setGameOver(false);
    setIsGameStarted(true);
    setFood({
      x: Math.floor(Math.random() * GRID_SIZE),
      y: Math.floor(Math.random() * GRID_SIZE),
    });
  };

  const startGame = () => {
    setIsGameStarted(true);
    if (!isPlaying) {
      setIsPlaying(true);
    }
  };

  // Audio Effect
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
      if (isPlaying) {
        audioRef.current.play().catch(e => {
          console.log("Audio play prevented", e);
          setIsPlaying(false);
        });
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlaying, currentTrackIndex, volume]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const updateProgress = () => {
      setProgress((audio.currentTime / audio.duration) * 100 || 0);
    };

    const handleEnded = () => nextTrack();

    audio.addEventListener('timeupdate', updateProgress);
    audio.addEventListener('ended', handleEnded);
    return () => {
      audio.removeEventListener('timeupdate', updateProgress);
      audio.removeEventListener('ended', handleEnded);
    };
  }, []);

  const togglePlay = () => setIsPlaying(!isPlaying);
  const nextTrack = () => setCurrentTrackIndex((i) => (i + 1) % TRACKS.length);
  const prevTrack = () => setCurrentTrackIndex((i) => (i - 1 + TRACKS.length) % TRACKS.length);

  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percentage = x / rect.width;
    if (audioRef.current) {
      audioRef.current.currentTime = percentage * audioRef.current.duration;
    }
  };

  return (
    <div className="h-screen w-screen grid grid-rows-[80px_1fr_120px] bg-black text-white font-['VT323'] overflow-hidden border-8 border-[var(--neon-magenta)] relative">
      <div className="static-noise" />
      <div className="scanlines" />
      <div className="screen-tear" />

      {/* Header */}
      <header className="flex items-center justify-between px-8 border-b-4 border-[var(--neon-cyan)] bg-black z-10 relative">
        <div className="font-['Press_Start_2P'] text-xl md:text-2xl text-[var(--neon-cyan)] glitch-text" data-text="SYS.OP.TERMINAL">
          SYS.OP.TERMINAL
        </div>
        <div className="text-xl px-4 py-2 border-2 border-[var(--neon-magenta)] text-[var(--neon-magenta)] animate-pulse bg-black">
          STATUS: COMPROMISED
        </div>
      </header>

      {/* Main */}
      <main className="grid grid-cols-1 lg:grid-cols-[300px_1fr_300px] gap-2 bg-[var(--neon-cyan)] overflow-hidden z-10 relative p-2">
        {/* Left Panel - Queue */}
        <aside className="bg-black p-6 border-4 border-[var(--neon-magenta)] flex flex-col hidden lg:flex">
          <div className="font-['Press_Start_2P'] text-xs text-[var(--neon-cyan)] mb-6 border-b-2 border-[var(--neon-cyan)] pb-2">DATA_STREAM_QUEUE</div>
          {TRACKS.map((track, i) => (
            <div
              key={track.id}
              onClick={() => { setCurrentTrackIndex(i); setIsPlaying(true); }}
              className={`p-4 mb-4 cursor-pointer border-2 transition-all ${i === currentTrackIndex ? 'border-[var(--neon-cyan)] bg-[var(--neon-cyan)] text-black' : 'border-[#333] text-[#888] hover:border-[var(--neon-magenta)] hover:text-white'}`}
            >
              <div className="font-['Press_Start_2P'] text-[10px] mb-2">[{i === currentTrackIndex ? 'ACTIVE' : 'IDLE'}]</div>
              <div className="text-xl truncate">{track.title}</div>
            </div>
          ))}
        </aside>

        {/* Center - Game */}
        <section className="bg-black border-4 border-[var(--neon-cyan)] flex flex-col items-center justify-center relative overflow-hidden">
          <div className="absolute top-4 font-['Press_Start_2P'] text-[var(--neon-magenta)] text-[10px] md:text-xs text-center w-full z-20 glitch-text" data-text="[W A S D] OVERRIDE // [SPACE] EXECUTE">
            [W A S D] OVERRIDE // [SPACE] EXECUTE
          </div>
          <div
            className="relative bg-black border-4 border-[var(--neon-magenta)]"
            style={{ width: GRID_SIZE * CELL_SIZE, height: GRID_SIZE * CELL_SIZE }}
          >
            {/* Snake */}
            {snake.map((segment, i) => {
              const isHead = i === 0;
              const opacity = Math.max(0.2, 1 - (i / snake.length));
              return (
                <div
                  key={i}
                  className={`absolute border-2 border-black ${isHead ? 'bg-white z-10' : 'bg-[var(--neon-cyan)]'}`}
                  style={{
                    left: segment.x * CELL_SIZE,
                    top: segment.y * CELL_SIZE,
                    width: CELL_SIZE,
                    height: CELL_SIZE,
                    opacity: isHead ? 1 : opacity,
                    boxShadow: isHead ? '0 0 10px #fff' : 'none',
                  }}
                />
              );
            })}
            {/* Food */}
            <div
              className="absolute bg-[var(--neon-magenta)] border-2 border-white"
              style={{
                left: food.x * CELL_SIZE,
                top: food.y * CELL_SIZE,
                width: CELL_SIZE,
                height: CELL_SIZE,
                boxShadow: '0 0 15px var(--neon-magenta)'
              }}
            />
            
            {/* Overlays */}
            {!isGameStarted && !gameOver && (
              <div className="absolute inset-0 bg-black/90 flex items-center justify-center z-20">
                <button 
                  onClick={startGame}
                  className="px-8 py-4 border-4 border-[var(--neon-cyan)] text-[var(--neon-cyan)] font-['Press_Start_2P'] text-sm hover:bg-[var(--neon-cyan)] hover:text-black transition-colors"
                >
                  [ INITIATE_SEQUENCE ]
                </button>
              </div>
            )}

            {gameOver && (
              <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center z-20 gap-8">
                <h2 className="text-xl md:text-2xl font-['Press_Start_2P'] text-[var(--neon-magenta)] glitch-text text-center leading-loose" data-text="CRITICAL_FAILURE">
                  CRITICAL_FAILURE
                </h2>
                <p className="text-white font-['Press_Start_2P'] text-sm">DATA_LOST: {score.toString().padStart(5, '0')}</p>
                <button 
                  onClick={resetGame}
                  className="px-8 py-4 border-4 border-[var(--neon-magenta)] text-[var(--neon-magenta)] font-['Press_Start_2P'] text-sm hover:bg-[var(--neon-magenta)] hover:text-black transition-colors"
                >
                  [ FORCE_REBOOT ]
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Right Panel - Metrics */}
        <aside className="bg-black p-6 border-4 border-[var(--neon-magenta)] flex flex-col hidden lg:flex">
          <div className="font-['Press_Start_2P'] text-xs text-[var(--neon-cyan)] mb-6 border-b-2 border-[var(--neon-cyan)] pb-2">SYSTEM_DIAGNOSTICS</div>
          <div className="flex justify-between py-4 border-b-2 border-dashed border-[#333]">
            <span className="text-xl text-[#888]">DATA_RECOVERED</span>
            <span className="text-2xl text-[var(--neon-lime)]">{score.toString().padStart(5, '0')}</span>
          </div>
          <div className="flex justify-between py-4 border-b-2 border-dashed border-[#333]">
            <span className="text-xl text-[#888]">SECTOR_LENGTH</span>
            <span className="text-2xl text-[var(--neon-cyan)]">{(snake.length).toString().padStart(2, '0')}</span>
          </div>
          <div className="flex justify-between py-4 border-b-2 border-dashed border-[#333]">
            <span className="text-xl text-[#888]">CLOCK_SPEED</span>
            <span className="text-2xl text-white">ERR_MAX</span>
          </div>
          <div className="mt-auto border-4 border-[var(--neon-magenta)] p-4 bg-[#110011]">
            <div className="text-lg text-[#888] mb-2">CORE_STATE</div>
            <div className="text-3xl font-['Press_Start_2P'] text-[var(--neon-magenta)] animate-pulse">
              {gameOver ? 'OFFLINE' : isGameStarted ? 'ACTIVE' : 'STANDBY'}
            </div>
          </div>
        </aside>
      </main>

      {/* Footer */}
      <footer className="grid grid-cols-1 lg:grid-cols-[300px_1fr_300px] items-center px-8 bg-black border-t-4 border-[var(--neon-cyan)] z-10 relative">
        {/* Now Playing */}
        <div className="flex flex-col justify-center hidden lg:flex">
          <div className="font-['Press_Start_2P'] text-[10px] text-[var(--neon-magenta)] mb-2">AUDIO_OUTPUT_STREAM</div>
          <div className="text-2xl font-bold truncate text-[var(--neon-cyan)]">{TRACKS[currentTrackIndex].title}</div>
        </div>

        {/* Playback Controls */}
        <div className="flex flex-col items-center gap-4">
          <div className="flex items-center gap-8 font-['Press_Start_2P'] text-xs md:text-sm">
            <button onClick={prevTrack} className="text-[#888] hover:text-[var(--neon-cyan)]">[&lt;&lt;]</button>
            <button onClick={togglePlay} className="text-white hover:text-[var(--neon-magenta)] text-base md:text-lg">
              {isPlaying ? '[ PAUSE ]' : '[ PLAY ]'}
            </button>
            <button onClick={nextTrack} className="text-[#888] hover:text-[var(--neon-cyan)]">[&gt;&gt;]</button>
          </div>
          <div className="w-full max-w-lg h-4 border-2 border-[#333] relative cursor-pointer bg-black" onClick={handleProgressClick}>
            <div className="h-full bg-[var(--neon-magenta)]" style={{ width: `${progress}%` }} />
          </div>
        </div>

        {/* Volume */}
        <div className="flex justify-end items-center gap-4 font-['Press_Start_2P'] text-[10px] hidden lg:flex">
          <button onClick={() => setVolume(volume === 0 ? 0.5 : 0)} className="text-[#888] hover:text-white">
            {volume === 0 ? 'VOL:MUTE' : 'VOL:LVL'}
          </button>
          <div className="w-32 h-4 border-2 border-[#333] relative bg-black">
            <input 
              type="range" 
              min="0" 
              max="1" 
              step="0.01" 
              value={volume}
              onChange={(e) => setVolume(parseFloat(e.target.value))}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
            <div className="h-full bg-[var(--neon-cyan)] pointer-events-none" style={{ width: `${volume * 100}%` }} />
          </div>
        </div>
      </footer>
      
      <audio ref={audioRef} src={TRACKS[currentTrackIndex].url} preload="auto" />
    </div>
  );
}
