import { createContext, useCallback, useContext, useState, useEffect } from 'react';
import { listenToGame } from '../services/gameService';
import { listenToGameAssets, mergeGameWithAssets } from '../services/gameAssetsService';
import { publishVolleyballGameData } from '../utils/displaySnapshot';

const ACTIVE_GAME_KEY = 'dc-volley-active-game';

function readStoredGameCode() {
  try {
    return sessionStorage.getItem(ACTIVE_GAME_KEY) || null;
  } catch {
    return null;
  }
}

const GameContext = createContext();

export function useGame() {
  const context = useContext(GameContext);
  if (!context) {
    throw new Error('useGame must be used within a GameProvider');
  }
  return context;
}

export function GameProvider({ children }) {
  const [gameCode, setGameCodeState] = useState(readStoredGameCode);
  const setGameCode = useCallback((code) => {
    const next = code ? String(code) : null;
    try {
      if (next) sessionStorage.setItem(ACTIVE_GAME_KEY, next);
      else sessionStorage.removeItem(ACTIVE_GAME_KEY);
    } catch (err) {
      console.error('Unable to persist active game code:', err);
    }
    setGameCodeState(next);
  }, []);
  const [gameData, setGameData] = useState(null);
  const [gameAssets, setGameAssets] = useState(null);
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!gameCode) {
      setGameData(null);
      setGameAssets(null);
      return;
    }

    setLoading(true);
    setError(null);

    const unsubscribe = listenToGame(gameCode, (data) => {
      setGameData(data);
      setLoading(false);
      if (!data) {
        setError('Game not found');
      }
    });

    return () => unsubscribe();
  }, [gameCode]);

  useEffect(() => {
    if (!gameCode) {
      setGameAssets(null);
      return;
    }
    return listenToGameAssets(gameCode, setGameAssets);
  }, [gameCode]);

  const mergedGameData = mergeGameWithAssets(gameData, gameAssets);

  useEffect(() => {
    if (mergedGameData) publishVolleyballGameData(mergedGameData);
  }, [mergedGameData]);

  const value = {
    gameCode,
    setGameCode,
    gameData: mergedGameData,
    gameAssets,
    role,
    setRole,
    loading,
    error,
    setError
  };

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}
