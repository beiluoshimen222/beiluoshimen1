"use client";

import { useState, useEffect, useCallback, useRef } from "react";

type Position = {
  x: number;
  y: number;
};

type Direction = "UP" | "DOWN" | "LEFT" | "RIGHT";

const GRID_SIZE = 20;
const CELL_SIZE = 20;
const INITIAL_SPEED = 150;
const MIN_SPEED = 50;
const SPEED_INCREMENT = 5;

export default function SnakeGame() {
  const [snake, setSnake] = useState<Position[]>([{ x: 10, y: 10 }]);
  const [food, setFood] = useState<Position>({ x: 5, y: 5 });
  const [direction, setDirection] = useState<Direction>("RIGHT");
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);
  const [speed, setSpeed] = useState(INITIAL_SPEED);
  
  const directionRef = useRef(direction);
  const gameOverRef = useRef(gameOver);
  const isPausedRef = useRef(isPaused);
  const gameStartedRef = useRef(gameStarted);

  // Update refs when state changes
  useEffect(() => {
    directionRef.current = direction;
    gameOverRef.current = gameOver;
    isPausedRef.current = isPaused;
    gameStartedRef.current = gameStarted;
  }, [direction, gameOver, isPaused, gameStarted]);

  // Generate random food position
  const generateFood = useCallback((): Position => {
    const newFood = {
      x: Math.floor(Math.random() * GRID_SIZE),
      y: Math.floor(Math.random() * GRID_SIZE),
    };

    // Make sure food doesn't appear on snake
    const isOnSnake = snake.some(segment => segment.x === newFood.x && segment.y === newFood.y);
    if (isOnSnake) {
      return generateFood();
    }

    return newFood;
  }, [snake]);

  // Initialize game
  const initGame = useCallback(() => {
    setSnake([{ x: 10, y: 10 }]);
    setDirection("RIGHT");
    directionRef.current = "RIGHT";
    setGameOver(false);
    gameOverRef.current = false;
    setScore(0);
    setIsPaused(false);
    isPausedRef.current = false;
    setGameStarted(true);
    gameStartedRef.current = true;
    setSpeed(INITIAL_SPEED);
    setFood(generateFood());
  }, [generateFood]);

  // Handle keyboard input
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!gameStartedRef.current) {
        if (e.key === " " || e.key === "Enter") {
          initGame();
        }
        return;
      }

      // Pause/resume with space or enter
      if (e.key === " " || e.key === "Enter") {
        if (!gameOverRef.current) {
          setIsPaused(prev => !prev);
        }
        return;
      }

      // Prevent opposite direction movement
      if (gameOverRef.current || isPausedRef.current) return;

      switch (e.key.toLowerCase()) {
        case "arrowup":
        case "w":
          if (directionRef.current !== "DOWN") {
            setDirection("UP");
          }
          break;
        case "arrowdown":
        case "s":
          if (directionRef.current !== "UP") {
            setDirection("DOWN");
          }
          break;
        case "arrowleft":
        case "a":
          if (directionRef.current !== "RIGHT") {
            setDirection("LEFT");
          }
          break;
        case "arrowright":
        case "d":
          if (directionRef.current !== "LEFT") {
            setDirection("RIGHT");
          }
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [initGame]);

  // Game loop
  useEffect(() => {
    if (!gameStarted || isPaused || gameOver) return;

    const moveSnake = () => {
      setSnake(prevSnake => {
        const head = { ...prevSnake[0] };
        
        // Move head based on direction
        switch (directionRef.current) {
          case "UP":
            head.y -= 1;
            break;
          case "DOWN":
            head.y += 1;
            break;
          case "LEFT":
            head.x -= 1;
            break;
          case "RIGHT":
            head.x += 1;
            break;
        }

        // Check for collisions with walls
        if (
          head.x < 0 || 
          head.x >= GRID_SIZE || 
          head.y < 0 || 
          head.y >= GRID_SIZE
        ) {
          setGameOver(true);
          gameOverRef.current = true;
          return prevSnake;
        }

        // Check for collisions with self
        if (prevSnake.some(segment => segment.x === head.x && segment.y === head.y)) {
          setGameOver(true);
          gameOverRef.current = true;
          return prevSnake;
        }

        const newSnake = [head, ...prevSnake];
        
        // Check if snake ate food
        if (head.x === food.x && head.y === food.y) {
          setFood(generateFood());
          setScore(prev => prev + 10);
          
          // Increase speed as score increases (up to a limit)
          if (speed > MIN_SPEED) {
            setSpeed(prev => prev - SPEED_INCREMENT);
          }
        } else {
          // Remove tail if no food was eaten
          newSnake.pop();
        }

        return newSnake;
      });
    };

    const gameInterval = setInterval(moveSnake, speed);
    return () => clearInterval(gameInterval);
  }, [gameStarted, isPaused, gameOver, food, generateFood, speed]);

  // Initialize food position on first render
  useEffect(() => {
    setFood(generateFood());
  }, [generateFood]);

  // Render game cell
  const renderCell = (x: number, y: number) => {
    const isSnakeHead = snake[0].x === x && snake[0].y === y;
    const isSnakeBody = snake.slice(1).some(segment => segment.x === x && segment.y === y);
    const isFood = food.x === x && food.y === y;

    let cellClass = "border border-gray-800";

    if (isSnakeHead) {
      cellClass += " bg-green-500"; // Snake head
    } else if (isSnakeBody) {
      cellClass += " bg-green-400"; // Snake body
    } else if (isFood) {
      cellClass += " bg-red-500 rounded-full"; // Food
    } else {
      cellClass += " bg-gray-900"; // Empty cell
    }

    return (
      <div
        key={`${x}-${y}`}
        className={cellClass}
        style={{ width: CELL_SIZE, height: CELL_SIZE }}
      />
    );
  };

  // Create game grid
  const grid = [];
  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      grid.push(renderCell(x, y));
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-black text-white flex flex-col items-center justify-center p-4">
      <div className="max-w-3xl w-full">
        <h1 className="text-4xl md:text-5xl font-bold text-center mb-2 text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-blue-500">
          Snake Game
        </h1>
        <p className="text-center text-gray-400 mb-6">
          Use arrow keys or WASD to control the snake
        </p>
        
        <div className="flex flex-col md:flex-row items-center justify-between mb-4 gap-4">
          <div className="text-xl font-semibold">
            Score: <span className="text-green-400">{score}</span>
          </div>
          <div className="flex gap-3">
            {!gameStarted ? (
              <button
                onClick={initGame}
                className="px-4 py-2 bg-green-600 hover:bg-green-700 rounded-lg font-medium transition-colors"
              >
                Start Game
              </button>
            ) : (
              <>
                <button
                  onClick={() => setIsPaused(!isPaused)}
                  disabled={gameOver}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    isPaused 
                      ? "bg-green-600 hover:bg-green-700" 
                      : "bg-yellow-600 hover:bg-yellow-700"
                  } ${gameOver ? "opacity-50 cursor-not-allowed" : ""}`}
                >
                  {isPaused ? "Resume" : "Pause"}
                </button>
                <button
                  onClick={initGame}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg font-medium transition-colors"
                >
                  Restart
                </button>
              </>
            )}
          </div>
        </div>

        <div 
          className="relative mx-auto border-4 border-gray-700 rounded-lg overflow-hidden shadow-lg"
          style={{ 
            width: GRID_SIZE * CELL_SIZE, 
            height: GRID_SIZE * CELL_SIZE,
            display: 'grid',
            gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)`
          }}
        >
          {grid}
          
          {gameOver && (
            <div className="absolute inset-0 bg-black bg-opacity-80 flex flex-col items-center justify-center">
              <h2 className="text-3xl font-bold text-red-500 mb-4">Game Over!</h2>
              <p className="text-xl mb-4">Score: {score}</p>
              <button
                onClick={initGame}
                className="px-6 py-3 bg-green-600 hover:bg-green-700 rounded-lg font-medium text-lg transition-colors"
              >
                Play Again
              </button>
            </div>
          )}
          
          {isPaused && !gameOver && (
            <div className="absolute inset-0 bg-black bg-opacity-70 flex items-center justify-center">
              <h2 className="text-3xl font-bold text-yellow-400">Paused</h2>
            </div>
          )}
          
          {!gameStarted && (
            <div className="absolute inset-0 bg-black bg-opacity-80 flex flex-col items-center justify-center">
              <h2 className="text-3xl font-bold text-green-400 mb-6">Snake Game</h2>
              <button
                onClick={initGame}
                className="px-6 py-3 bg-green-600 hover:bg-green-700 rounded-lg font-medium text-lg transition-colors"
              >
                Start Game
              </button>
            </div>
          )}
        </div>

        <div className="mt-6 text-center text-gray-400">
          <p className="mb-2">Controls:</p>
          <div className="flex flex-wrap justify-center gap-4">
            <div className="flex items-center gap-2">
              <kbd className="px-2 py-1 bg-gray-800 rounded text-sm">↑</kbd>
              <span>or</span>
              <kbd className="px-2 py-1 bg-gray-800 rounded text-sm">W</kbd>
              <span>Up</span>
            </div>
            <div className="flex items-center gap-2">
              <kbd className="px-2 py-1 bg-gray-800 rounded text-sm">↓</kbd>
              <span>or</span>
              <kbd className="px-2 py-1 bg-gray-800 rounded text-sm">S</kbd>
              <span>Down</span>
            </div>
            <div className="flex items-center gap-2">
              <kbd className="px-2 py-1 bg-gray-800 rounded text-sm">←</kbd>
              <span>or</span>
              <kbd className="px-2 py-1 bg-gray-800 rounded text-sm">A</kbd>
              <span>Left</span>
            </div>
            <div className="flex items-center gap-2">
              <kbd className="px-2 py-1 bg-gray-800 rounded text-sm">→</kbd>
              <span>or</span>
              <kbd className="px-2 py-1 bg-gray-800 rounded text-sm">D</kbd>
              <span>Right</span>
            </div>
            <div className="flex items-center gap-2">
              <kbd className="px-2 py-1 bg-gray-800 rounded text-sm">Space</kbd>
              <span>Pause/Resume</span>
            </div>
          </div>
        </div>
        
        <div className="mt-8 text-center text-gray-500 text-sm">
          <p>Tip: The game gets faster as your score increases!</p>
        </div>
      </div>
    </div>
  );
}
