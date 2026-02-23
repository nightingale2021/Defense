/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Shield, Target, Trophy, RotateCcw, Play, Pause, Languages } from 'lucide-react';
import { 
  GameState, 
  EnemyRocket, 
  InterceptorMissile, 
  Explosion, 
  Battery, 
  City, 
  GAME_WIDTH, 
  GAME_HEIGHT, 
  SCORE_PER_LEVEL, 
  POINTS_PER_KILL 
} from './types';

const INITIAL_BATTERIES: Battery[] = [
  { id: 0, x: 50, y: GAME_HEIGHT - 40, missiles: 20, maxMissiles: 20, active: true },
  { id: 1, x: GAME_WIDTH / 2, y: GAME_HEIGHT - 40, missiles: 40, maxMissiles: 40, active: true },
  { id: 2, x: GAME_WIDTH - 50, y: GAME_HEIGHT - 40, missiles: 20, maxMissiles: 20, active: true },
];

const INITIAL_CITIES: City[] = [
  { id: 0, x: 150, y: GAME_HEIGHT - 20, active: true },
  { id: 1, x: 250, y: GAME_HEIGHT - 20, active: true },
  { id: 2, x: 350, y: GAME_HEIGHT - 20, active: true },
  { id: 3, x: 450, y: GAME_HEIGHT - 20, active: true },
  { id: 4, x: 550, y: GAME_HEIGHT - 20, active: true },
  { id: 5, x: 650, y: GAME_HEIGHT - 20, active: true },
];

const TRANSLATIONS = {
  en: {
    title: "COCO NOVA DEFENSE",
    start: "START MISSION",
    restart: "PLAY AGAIN",
    nextLevel: "NEXT LEVEL",
    gameOver: "MISSION FAILED",
    victory: "CAMPAIGN COMPLETE",
    score: "SCORE",
    level: "LEVEL",
    missiles: "MISSILES",
    target: "NEXT LEVEL AT",
    winMsg: "All Threats Neutralized. Peace Restored.",
    loseMsg: "All Batteries Destroyed. Defense Compromised.",
    lang: "中文",
  },
  zh: {
    title: "COCO 新星防御",
    start: "开始任务",
    restart: "再玩一次",
    nextLevel: "下一关",
    gameOver: "任务失败",
    victory: "战役胜利",
    score: "得分",
    level: "关卡",
    missiles: "导弹",
    target: "下一关积分",
    winMsg: "所有威胁已解除。和平降临。",
    loseMsg: "所有炮台已被摧毁。防御系统崩溃。",
    lang: "EN",
  }
};

export default function App() {
  const [gameState, setGameState] = useState<GameState>(GameState.START);
  const [lang, setLang] = useState<'en' | 'zh'>('zh');
  const [score, setScore] = useState(0);
  const [level, setLevel] = useState(1);
  const [batteries, setBatteries] = useState<Battery[]>(INITIAL_BATTERIES);
  const [cities, setCities] = useState<City[]>(INITIAL_CITIES);
  
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>(null);
  
  const enemiesRef = useRef<EnemyRocket[]>([]);
  const missilesRef = useRef<InterceptorMissile[]>([]);
  const explosionsRef = useRef<Explosion[]>([]);
  const lastEnemySpawnRef = useRef<number>(0);
  const spawnRateRef = useRef<number>(2000); // ms

  const t = TRANSLATIONS[lang];

  const resetGame = useCallback(() => {
    setScore(0);
    setLevel(1);
    setBatteries(INITIAL_BATTERIES.map(b => ({ ...b })));
    setCities(INITIAL_CITIES.map(c => ({ ...c })));
    enemiesRef.current = [];
    missilesRef.current = [];
    explosionsRef.current = [];
    lastEnemySpawnRef.current = 0;
    spawnRateRef.current = 2000;
    setGameState(GameState.PLAYING);
  }, []);

  const nextLevel = useCallback(() => {
    setLevel(prev => prev + 1);
    // Replenish missiles
    setBatteries(prev => prev.map(b => ({ ...b, missiles: b.maxMissiles, active: true })));
    enemiesRef.current = [];
    missilesRef.current = [];
    explosionsRef.current = [];
    setGameState(GameState.PLAYING);
  }, []);

  const spawnEnemy = useCallback(() => {
    const targets = [
      ...cities.filter(c => c.active).map(c => ({ x: c.x, y: c.y, type: 'city', id: c.id })),
      ...batteries.filter(b => b.active).map(b => ({ x: b.x, y: b.y, type: 'battery', id: b.id }))
    ];

    if (targets.length === 0) return;

    const target = targets[Math.floor(Math.random() * targets.length)];
    const startX = Math.random() * GAME_WIDTH;
    // Slower initial speed: 0.8 instead of 1.5
    const speed = 0.8 + Math.random() * 0.5 + (level * 0.2);
    
    // Calculate initial direction
    const dx = target.x - startX;
    const dy = target.y - 0;
    const dist = Math.sqrt(dx * dx + dy * dy);
    
    const newEnemy: EnemyRocket = {
      id: Math.random().toString(36).substr(2, 9),
      x: startX,
      y: 0,
      targetX: target.x,
      targetY: target.y,
      vx: (dx / dist) * speed,
      vy: (dy / dist) * speed,
      speed: speed,
      rotation: Math.atan2(dy, dx)
    };
    
    enemiesRef.current.push(newEnemy);
  }, [cities, batteries, score]);

  const fireMissile = (targetX: number, targetY: number) => {
    if (gameState !== GameState.PLAYING) return;

    // Find closest active battery with missiles
    let bestBattery: Battery | null = null;
    let minDist = Infinity;

    batteries.forEach(b => {
      if (b.active && b.missiles > 0) {
        const dist = Math.abs(b.x - targetX);
        if (dist < minDist) {
          minDist = dist;
          bestBattery = b;
        }
      }
    });

    if (bestBattery) {
      const batteryIndex = batteries.findIndex(b => b.id === (bestBattery as Battery).id);
      const newBatteries = [...batteries];
      newBatteries[batteryIndex].missiles -= 1;
      setBatteries(newBatteries);

      const newMissile: InterceptorMissile = {
        id: Math.random().toString(36).substr(2, 9),
        startX: bestBattery.x,
        startY: bestBattery.y,
        x: bestBattery.x,
        y: bestBattery.y,
        targetX,
        targetY,
        speed: 0.02,
        progress: 0
      };
      missilesRef.current.push(newMissile);
    }
  };

  const update = useCallback((time: number) => {
    if (gameState !== GameState.PLAYING) return;

    // Spawn enemies
    if (time - lastEnemySpawnRef.current > spawnRateRef.current) {
      spawnEnemy();
      lastEnemySpawnRef.current = time;
      spawnRateRef.current = Math.max(500, 2000 - (score * 1.5));
    }

    // Update enemies
    enemiesRef.current.forEach((enemy, index) => {
      // Heat tracking: if target is destroyed or just to be "smart", find nearest active target
      const targets = [
        ...cities.filter(c => c.active).map(c => ({ x: c.x, y: c.y })),
        ...batteries.filter(b => b.active).map(b => ({ x: b.x, y: b.y }))
      ];

      if (targets.length > 0) {
        // Find nearest target
        let nearestTarget = targets[0];
        let minDist = Infinity;
        targets.forEach(t => {
          const d = Math.sqrt(Math.pow(t.x - enemy.x, 2) + Math.pow(t.y - enemy.y, 2));
          if (d < minDist) {
            minDist = d;
            nearestTarget = t;
          }
        });
        enemy.targetX = nearestTarget.x;
        enemy.targetY = nearestTarget.y;
      }

      // Steering logic
      const dx = enemy.targetX - enemy.x;
      const dy = enemy.targetY - enemy.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      
      if (dist > 0) {
        const desiredVx = (dx / dist) * enemy.speed;
        const desiredVy = (dy / dist) * enemy.speed;
        
        // Smoothly adjust velocity (steering force)
        enemy.vx += (desiredVx - enemy.vx) * 0.02;
        enemy.vy += (desiredVy - enemy.vy) * 0.02;
      }

      enemy.x += enemy.vx;
      enemy.y += enemy.vy;
      enemy.rotation = Math.atan2(enemy.vy, enemy.vx);

      // Check if enemy reached target area (bottom)
      if (enemy.y >= GAME_HEIGHT - 40) {
        // Impact!
        explosionsRef.current.push({
          id: `impact-${enemy.id}`,
          x: enemy.x,
          y: enemy.y,
          radius: 0,
          maxRadius: 35,
          growing: true,
          done: false
        });

        // Damage nearest city or battery
        const hitCity = cities.find(c => c.active && Math.abs(c.x - enemy.x) < 30);
        const hitBattery = batteries.find(b => b.active && Math.abs(b.x - enemy.x) < 30);

        if (hitCity) setCities(prev => prev.map(c => c.id === hitCity.id ? { ...c, active: false } : c));
        if (hitBattery) setBatteries(prev => prev.map(b => b.id === hitBattery.id ? { ...b, active: false } : b));
        
        enemiesRef.current.splice(index, 1);
      }
    });

    // Update missiles
    missilesRef.current.forEach((missile, index) => {
      missile.progress += missile.speed;
      missile.x = missile.startX + (missile.targetX - missile.startX) * missile.progress;
      missile.y = missile.startY + (missile.targetY - missile.startY) * missile.progress;

      if (missile.progress >= 1) {
        explosionsRef.current.push({
          id: `exp-${missile.id}`,
          x: missile.targetX,
          y: missile.targetY,
          radius: 0,
          maxRadius: 40,
          growing: true,
          done: false
        });
        missilesRef.current.splice(index, 1);
      }
    });

    // Update explosions
    explosionsRef.current.forEach((exp, index) => {
      if (exp.growing) {
        exp.radius += 1.5;
        if (exp.radius >= exp.maxRadius) exp.growing = false;
      } else {
        exp.radius -= 0.8;
        if (exp.radius <= 0) exp.done = true;
      }

      // Collision detection with enemies
      enemiesRef.current.forEach((enemy, eIndex) => {
        const dist = Math.sqrt(Math.pow(enemy.x - exp.x, 2) + Math.pow(enemy.y - exp.y, 2));
        if (dist < exp.radius) {
          setScore(s => s + POINTS_PER_KILL);
          enemiesRef.current.splice(eIndex, 1);
          explosionsRef.current.push({
            id: `kill-${enemy.id}`,
            x: enemy.x,
            y: enemy.y,
            radius: 0,
            maxRadius: 20,
            growing: true,
            done: false
          });
        }
      });

      if (exp.done) explosionsRef.current.splice(index, 1);
    });

    // Check Win/Loss
    if (score >= 1000) {
      setGameState(GameState.WON);
    } else if (score >= level * SCORE_PER_LEVEL) {
      setGameState(GameState.PAUSED); // Use paused as a transition state for level up
    }
    if (batteries.every(b => !b.active)) setGameState(GameState.LOST);

  }, [gameState, score, spawnEnemy, batteries]);

  const draw = useCallback((ctx: CanvasRenderingContext2D) => {
    ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Background Sky
    const skyGradient = ctx.createLinearGradient(0, 0, 0, GAME_HEIGHT);
    skyGradient.addColorStop(0, '#5ce1e6'); // Eggy Blue
    skyGradient.addColorStop(1, '#ff7eb9'); // Eggy Pink
    ctx.fillStyle = skyGradient;
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Draw Clouds
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    const drawCloud = (x: number, y: number, size: number) => {
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.arc(x + size * 0.6, y - size * 0.4, size * 0.8, 0, Math.PI * 2);
      ctx.arc(x + size * 1.2, y, size * 0.7, 0, Math.PI * 2);
      ctx.fill();
    };
    drawCloud(100, 100, 30);
    drawCloud(300, 150, 40);
    drawCloud(600, 80, 35);
    drawCloud(750, 200, 45);

    // Ground
    ctx.fillStyle = '#7f66ff'; // Eggy Purple
    ctx.fillRect(0, GAME_HEIGHT - 30, GAME_WIDTH, 30);
    
    // Ground detail (dots/patterns)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
    for(let i=0; i<GAME_WIDTH; i+=40) {
      ctx.beginPath();
      ctx.arc(i + (i%80 === 0 ? 10 : 30), GAME_HEIGHT - 15, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw Cities (Gift Boxes/Houses)
    cities.forEach(city => {
      if (city.active) {
        ctx.save();
        ctx.translate(city.x, city.y);
        
        // Box
        ctx.fillStyle = '#ffde59';
        ctx.fillRect(-15, -20, 30, 20);
        
        // Ribbon
        ctx.fillStyle = '#ff7eb9';
        ctx.fillRect(-3, -20, 6, 20);
        ctx.fillRect(-15, -12, 30, 4);
        
        // Bow
        ctx.beginPath();
        ctx.ellipse(-5, -22, 6, 4, -Math.PI/4, 0, Math.PI * 2);
        ctx.ellipse(5, -22, 6, 4, Math.PI/4, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.restore();
      } else {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
        ctx.fillRect(city.x - 15, city.y - 5, 30, 5);
      }
    });

    // Draw Batteries (Rounded Launchers)
    batteries.forEach(battery => {
      if (battery.active) {
        ctx.save();
        ctx.translate(battery.x, battery.y);
        
        // Base
        ctx.fillStyle = '#ffde59';
        ctx.beginPath();
        ctx.roundRect(-25, 0, 50, 15, 8);
        ctx.fill();

        // Turret
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, -5, 18, Math.PI, 0);
        ctx.fill();
        
        // Inner detail
        ctx.fillStyle = '#5ce1e6';
        ctx.beginPath();
        ctx.arc(0, -5, 12, Math.PI, 0);
        ctx.fill();

        // Barrel
        ctx.strokeStyle = '#ff7eb9';
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, -10);
        ctx.lineTo(0, -35);
        ctx.stroke();

        ctx.restore();
        
        // Missile Count Text
        ctx.fillStyle = '#7f66ff';
        ctx.font = 'bold 14px JetBrains Mono';
        ctx.textAlign = 'center';
        ctx.fillText(battery.missiles.toString(), battery.x, battery.y + 25);
      } else {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        ctx.beginPath();
        ctx.arc(battery.x, battery.y + 5, 15, 0, Math.PI, true);
        ctx.fill();
      }
    });

    // Draw Enemies (Eggy Rockets)
    enemiesRef.current.forEach(enemy => {
      ctx.save();
      ctx.translate(enemy.x, enemy.y);
      ctx.rotate(enemy.rotation);

      // Colorful Trail
      const trailSize = 12 + Math.random() * 8;
      const trailGradient = ctx.createRadialGradient(-10, 0, 0, -10, 0, trailSize);
      trailGradient.addColorStop(0, '#fff');
      trailGradient.addColorStop(0.5, '#5ce1e6');
      trailGradient.addColorStop(1, 'transparent');
      ctx.fillStyle = trailGradient;
      ctx.beginPath();
      ctx.ellipse(-10, 0, trailSize, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Rocket Body (Rounded)
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(-10, -6, 20, 12, 6);
      ctx.fill();

      // Stripes
      ctx.fillStyle = '#ff7eb9';
      ctx.fillRect(-2, -6, 4, 12);

      // Nose
      ctx.fillStyle = '#ffde59';
      ctx.beginPath();
      ctx.moveTo(10, -6);
      ctx.quadraticCurveTo(18, 0, 10, 6);
      ctx.fill();

      // Fins
      ctx.fillStyle = '#7f66ff';
      ctx.beginPath();
      ctx.moveTo(-6, -6);
      ctx.lineTo(-12, -10);
      ctx.lineTo(-8, -4);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-6, 6);
      ctx.lineTo(-12, 10);
      ctx.lineTo(-8, 4);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    });

    // Draw Missiles (Player)
    missilesRef.current.forEach(missile => {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(missile.startX, missile.startY);
      ctx.lineTo(missile.x, missile.y);
      ctx.stroke();
      
      // Star at the tip
      ctx.fillStyle = '#ffde59';
      ctx.beginPath();
      for(let i=0; i<5; i++) {
        const angle = (i * 0.8 * Math.PI) - Math.PI/2;
        const x = missile.x + Math.cos(angle) * 6;
        const y = missile.y + Math.sin(angle) * 6;
        if(i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
    });

    // Draw Explosions (Colorful Pop)
    explosionsRef.current.forEach(exp => {
      const gradient = ctx.createRadialGradient(exp.x, exp.y, 0, exp.x, exp.y, exp.radius);
      gradient.addColorStop(0, '#ffffff');
      gradient.addColorStop(0.4, '#ffde59');
      gradient.addColorStop(0.8, '#ff7eb9');
      gradient.addColorStop(1, 'transparent');
      
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(exp.x, exp.y, exp.radius, 0, Math.PI * 2);
      ctx.fill();
      
      // Particles
      if (exp.growing) {
        ctx.fillStyle = '#ffffff';
        for(let i=0; i<8; i++) {
          const angle = (i / 8) * Math.PI * 2;
          const px = exp.x + Math.cos(angle) * exp.radius * 0.8;
          const py = exp.y + Math.sin(angle) * exp.radius * 0.8;
          ctx.beginPath();
          ctx.arc(px, py, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    });

  }, [cities, batteries]);

  const loop = useCallback((time: number) => {
    update(time);
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) draw(ctx);
    requestRef.current = requestAnimationFrame(loop);
  }, [update, draw]);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(loop);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [loop]);

  const handleCanvasClick = (e: React.MouseEvent | React.TouchEvent) => {
    if (gameState !== GameState.PLAYING) return;
    
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = GAME_WIDTH / rect.width;
    const scaleY = GAME_HEIGHT / rect.height;

    let clientX, clientY;
    if ('touches' in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    const x = (clientX - rect.left) * scaleX;
    const y = (clientY - rect.top) * scaleY;

    fireMissile(x, y);
  };

  return (
    <div className="game-container min-h-screen flex flex-col items-center justify-center p-4">
      {/* Header HUD */}
      <div className="w-full max-w-[800px] flex justify-between items-center mb-4 px-4 py-2 bg-white/20 backdrop-blur-md rounded-3xl border-4 border-white/30">
        <div className="flex flex-col">
          <h1 className="title-text text-2xl md:text-3xl font-black text-white tracking-wider">{t.title}</h1>
          <div className="flex items-center gap-4 mt-1">
            <div className="flex items-center gap-2">
              <Target className="w-4 h-4 text-white/70" />
              <span className="hud-text text-sm text-white/80">{t.target}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div className="flex flex-col items-end">
            <span className="hud-text text-xs text-white/60 uppercase tracking-tighter">{t.level}</span>
            <span className="hud-text text-3xl font-black text-[#ffde59] tabular-nums drop-shadow-md">{level}</span>
          </div>
          <div className="flex flex-col items-end">
            <span className="hud-text text-xs text-white/60 uppercase tracking-tighter">{t.score}</span>
            <span className="hud-text text-3xl font-black text-white tabular-nums drop-shadow-md">{score.toString().padStart(5, '0')}</span>
          </div>
          <button 
            onClick={() => setLang(l => l === 'en' ? 'zh' : 'en')}
            className="p-3 rounded-2xl bg-white/30 border-4 border-white/50 hover:bg-white/40 transition-colors text-white shadow-lg"
          >
            <Languages className="w-6 h-6" />
          </button>
        </div>
      </div>

      {/* Game Stage */}
      <div className="relative aspect-[4/3] w-full max-w-[800px] rounded-[3rem] overflow-hidden shadow-2xl">
        <canvas
          ref={canvasRef}
          width={GAME_WIDTH}
          height={GAME_HEIGHT}
          onMouseDown={handleCanvasClick}
          onTouchStart={handleCanvasClick}
          className="w-full h-full"
        />

        {/* Overlays */}
        <AnimatePresence>
          {gameState === GameState.PAUSED && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-[#7f66ff]/60 backdrop-blur-md flex flex-col items-center justify-center p-8 text-center"
            >
              <motion.div
                initial={{ scale: 0.5, rotate: -10 }}
                animate={{ scale: 1, rotate: 0 }}
                className="eggy-card p-12 max-w-md"
              >
                <Trophy className="w-24 h-24 text-[#ffde59] mx-auto mb-6 drop-shadow-lg" />
                <h2 className="title-text text-5xl font-black mb-6 text-[#7f66ff]">{t.nextLevel}</h2>
                <p className="text-[#7f66ff]/80 text-xl font-bold mb-10 leading-relaxed">
                  {lang === 'en' 
                    ? `Level ${level} complete! You're an Eggy superstar!`
                    : `第 ${level} 关完成！你真是个蛋仔超级明星！`}
                </p>
                <button 
                  onClick={nextLevel}
                  className="eggy-button px-12 py-6 text-2xl flex items-center gap-4 mx-auto"
                >
                  <Play className="w-8 h-8 fill-current" />
                  <span>{t.nextLevel}</span>
                </button>
              </motion.div>
            </motion.div>
          )}

          {gameState === GameState.START && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-[#ff7eb9]/60 backdrop-blur-md flex flex-col items-center justify-center p-8 text-center"
            >
              <motion.div
                initial={{ scale: 0.5, y: 50 }}
                animate={{ scale: 1, y: 0 }}
                className="eggy-card p-12 max-w-md"
              >
                <div className="w-24 h-24 bg-[#5ce1e6] rounded-full flex items-center justify-center mx-auto mb-8 border-8 border-white shadow-xl">
                  <Shield className="w-12 h-12 text-white" />
                </div>
                <h2 className="title-text text-5xl font-black mb-6 text-[#7f66ff]">{t.title}</h2>
                <p className="text-[#7f66ff]/80 text-xl font-bold mb-10 leading-relaxed">
                  {lang === 'en' 
                    ? "Protect the Eggy gifts from the falling rockets! Ready for the party?"
                    : "保护蛋仔礼物免受火箭袭击！准备好参加派对了吗？"}
                </p>
                <button 
                  onClick={resetGame}
                  className="eggy-button px-12 py-6 text-2xl flex items-center gap-4 mx-auto"
                >
                  <Play className="w-8 h-8 fill-current" />
                  <span>{t.start}</span>
                </button>
              </motion.div>
            </motion.div>
          )}

          {(gameState === GameState.WON || gameState === GameState.LOST) && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-xl flex flex-col items-center justify-center p-8 text-center"
            >
              <motion.div
                initial={{ scale: 0.5, y: 100 }}
                animate={{ scale: 1, y: 0 }}
                className="eggy-card p-12 max-w-md"
              >
                {gameState === GameState.WON ? (
                  <Trophy className="w-24 h-24 text-[#ffde59] mx-auto mb-8 drop-shadow-xl" />
                ) : (
                  <div className="w-24 h-24 bg-zinc-200 rounded-full flex items-center justify-center mx-auto mb-8 border-8 border-white shadow-xl">
                    <Shield className="w-12 h-12 text-zinc-400" />
                  </div>
                )}
                
                <h2 className={`title-text text-6xl font-black mb-6 ${gameState === GameState.WON ? 'text-[#ff7eb9]' : 'text-zinc-500'}`}>
                  {gameState === GameState.WON ? t.victory : t.gameOver}
                </h2>
                
                <div className="bg-[#7f66ff]/10 rounded-3xl p-6 mb-10 border-4 border-[#7f66ff]/20">
                  <p className="text-[#7f66ff] text-2xl font-black mb-2">
                    {t.score}: <span className="text-[#ff7eb9]">{score}</span>
                  </p>
                  <p className="text-[#7f66ff]/60 font-bold italic">
                    {gameState === GameState.WON ? t.winMsg : t.loseMsg}
                  </p>
                </div>

                <button 
                  onClick={resetGame}
                  className="eggy-button px-12 py-6 text-2xl flex items-center gap-4 mx-auto"
                >
                  <RotateCcw className="w-8 h-8" />
                  <span>{t.restart}</span>
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Footer Instructions */}
      <div className="mt-8 text-center w-full max-w-[800px]">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 rounded-[2rem] bg-white/20 backdrop-blur-md border-4 border-white/30 shadow-xl">
            <p className="text-xs text-white/60 uppercase mb-2 font-black tracking-widest">
              {lang === 'en' ? 'CONTROL' : '操作'}
            </p>
            <p className="text-lg text-white font-bold">
              {lang === 'en' ? 'Tap to Intercept!' : '点击屏幕进行拦截！'}
            </p>
          </div>
          <div className="p-6 rounded-[2rem] bg-white/20 backdrop-blur-md border-4 border-white/30 shadow-xl">
            <p className="text-xs text-white/60 uppercase mb-2 font-black tracking-widest">
              {lang === 'en' ? 'STRATEGY' : '策略'}
            </p>
            <p className="text-lg text-white font-bold">
              {lang === 'en' ? 'Aim for the party!' : '瞄准派对中心！'}
            </p>
          </div>
          <div className="p-6 rounded-[2rem] bg-white/20 backdrop-blur-md border-4 border-white/30 shadow-xl">
            <p className="text-xs text-white/60 uppercase mb-2 font-black tracking-widest">
              {lang === 'en' ? 'RESOURCES' : '资源'}
            </p>
            <p className="text-lg text-white font-bold">
              {lang === 'en' ? 'Keep the gifts safe!' : '保护好这些礼物！'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
