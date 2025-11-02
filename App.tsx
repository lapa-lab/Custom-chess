import React, { useState, useEffect, useCallback } from 'react';
import { BoardState, Player, SelectedPiece, Piece, GameMode, Experiment } from './types';
import { INITIAL_BOARD } from './constants';
import { 
  getValidMoves, isKingInCheck, findBestMove, getWallSquares, 
  performMove, getSpecialPawnMoves, isCheckmate, isStalemate,
  hasRookWall, isKamikazeSetup, findBestMoveForExperiment, getCheckingPieces
} from './game/logic';
import Board from './components/Board';
import RulesModal from './components/RulesModal';

function App() {
  const [boardState, setBoardState] = useState<BoardState>(() => JSON.parse(JSON.stringify(INITIAL_BOARD)));
  const [currentPlayer, setCurrentPlayer] = useState<Player>('w');
  const [selectedPiece, setSelectedPiece] = useState<SelectedPiece | null>(null);
  const [validMoves, setValidMoves] = useState<number[][]>([]);
  const [specialPawnMoves, setSpecialPawnMoves] = useState<number[][]>([]);
  const [isThinking, setIsThinking] = useState(false);
  const [statusMessage, setStatusMessage] = useState('Ход: Белые');
  const [whiteWalls, setWhiteWalls] = useState<Set<string>>(new Set());
  const [blackWalls, setBlackWalls] = useState<Set<string>>(new Set());
  const [gameMode, setGameMode] = useState<GameMode | null>(null);
  const [gameOver, setGameOver] = useState(false);
  const [history, setHistory] = useState<BoardState[]>([]);
  const [playerHistory, setPlayerHistory] = useState<Player[]>([]);
  const [showRules, setShowRules] = useState(false);
  const [checkingPieces, setCheckingPieces] = useState<number[][]>([]);


  // Experiment Mode State
  const [selectedExperiment, setSelectedExperiment] = useState<Experiment | null>(null);
  const [isPausedForExperiment, setIsPausedForExperiment] = useState(false);
  const [experimentGoalAchieved, setExperimentGoalAchieved] = useState(false);
  const [experimentMessage, setExperimentMessage] = useState('');
  
  const updateWalls = useCallback((board: BoardState) => {
    setWhiteWalls(getWallSquares(board, 'w'));
    setBlackWalls(getWallSquares(board, 'b'));
  }, []);

  const resetGame = useCallback(() => {
    const initialBoard = JSON.parse(JSON.stringify(INITIAL_BOARD));
    setBoardState(initialBoard);
    setCurrentPlayer('w');
    setSelectedPiece(null);
    setValidMoves([]);
    setSpecialPawnMoves([]);
    setIsThinking(false);
    setGameOver(false);
    setHistory([initialBoard]);
    setPlayerHistory(['w']);
    setExperimentGoalAchieved(false);
    setIsPausedForExperiment(false);
    setExperimentMessage('');
    setCheckingPieces([]);
  }, []);

  useEffect(() => {
      if (!gameMode) return;
      
      updateWalls(boardState);

      if (gameOver || isPausedForExperiment) return;

      const isMate = isCheckmate(boardState, currentPlayer);
      const isStale = isStalemate(boardState, currentPlayer);

      if (isMate) {
          setGameOver(true);
          const winner = currentPlayer === 'w' ? 'Черные' : 'Белые';
          setStatusMessage(`Шах и мат! ${winner} победили!`);
          setCheckingPieces(getCheckingPieces(boardState, currentPlayer));
      } else if (isStale) {
          setGameOver(true);
          setStatusMessage("Пат! Ничья!");
          setCheckingPieces([]);
      } else {
          let status = `Ход: ${currentPlayer === 'w' ? 'Белые' : 'Черные'}`;
          if (isKingInCheck(boardState, currentPlayer)) {
            status += ' (Шах!)';
            setCheckingPieces(getCheckingPieces(boardState, currentPlayer));
          } else {
            setCheckingPieces([]);
          }
          if ((gameMode === 'pva' && currentPlayer === 'b') || gameMode === 'experiment') {
              status = `Ход: ${currentPlayer === 'w' ? 'Белые' : 'Черные'} (Думают...)`;
          }
          setStatusMessage(status);
      }
  }, [boardState, currentPlayer, gameMode, gameOver, updateWalls, isPausedForExperiment]);
  
  const commitMove = useCallback((board: BoardState, nextPlayer: Player) => {
      setBoardState(board);
      setHistory(prev => [...prev, board]);
      setCurrentPlayer(nextPlayer);
      setPlayerHistory(prev => [...prev, nextPlayer]);
      setSelectedPiece(null);
      setValidMoves([]);
      setSpecialPawnMoves([]);
  }, []);

  const triggerAIMove = useCallback((board: BoardState) => {
    setIsThinking(true);
    setTimeout(() => {
      const bestMove = findBestMove(board, 'b');
      if (bestMove) {
        const newBoard = performMove(board, bestMove.fromRow, bestMove.fromCol, bestMove.toRow, bestMove.toCol, bestMove.type ?? 'normal');
        commitMove(newBoard, 'w');
      } else {
        setCurrentPlayer('w');
      }
      setIsThinking(false);
    }, 500);
  }, [commitMove]);
  
  useEffect(() => {
    const isPlayerTurn = gameMode !== 'pva' || currentPlayer === 'w';
    if (gameMode === 'pva' && !isPlayerTurn && !isThinking && !gameOver) {
      triggerAIMove(boardState);
    }
  }, [gameMode, currentPlayer, isThinking, gameOver, triggerAIMove, boardState]);

  // AI vs AI loop for experiment mode
  useEffect(() => {
    if (gameMode !== 'experiment' || gameOver || isPausedForExperiment) return;

    const handleAITurn = () => {
      const aiFunction = !experimentGoalAchieved && selectedExperiment 
        ? findBestMoveForExperiment
        : findBestMove;

      const move = aiFunction(boardState, currentPlayer, selectedExperiment!);
      
      if (move) {
        const boardBeforeMove = boardState;
        const newBoard = performMove(boardState, move.fromRow, move.fromCol, move.toRow, move.toCol, move.type ?? 'normal');
        
        if (!experimentGoalAchieved && selectedExperiment) {
          let goalAchieved = false;
          let message = '';
          if (selectedExperiment === 'rook-wall' && hasRookWall(newBoard, currentPlayer)) {
            goalAchieved = true;
            message = 'Стена Ладей создана!';
          } else if (selectedExperiment === 'capture-push') {
            const captured = boardBeforeMove[move.toRow][move.toCol];
            if(captured && captured[1] !== 'P' && captured[1] !== 'K') {
              goalAchieved = true;
              message = 'Активировано Взятие и Сдвиг!';
            }
          } else if (selectedExperiment === 'kamikaze-pawn') {
            if (move.type === 'kamikaze') {
              goalAchieved = true;
              message = 'Пешка-Камикадзе использовала свою способность!';
            } else if (!isKamikazeSetup(boardBeforeMove, currentPlayer) && isKamikazeSetup(newBoard, currentPlayer)) {
              goalAchieved = true;
              message = 'Пешка-Камикадзе готова!';
            }
          }
          
          if (goalAchieved) {
            setExperimentGoalAchieved(true);
            setIsPausedForExperiment(true);
            setExperimentMessage(message);
          }
        }
        
        commitMove(newBoard, currentPlayer === 'w' ? 'b' : 'w');
      } else {
        setGameOver(true);
      }
    };
    
    const timer = setTimeout(handleAITurn, 500);
    return () => clearTimeout(timer);

  }, [gameMode, boardState, currentPlayer, gameOver, isPausedForExperiment, experimentGoalAchieved, selectedExperiment, commitMove]);


  const handleSquareClick = (row: number, col: number) => {
    if (isThinking || gameOver || gameMode === 'experiment' || (gameMode === 'pva' && currentPlayer === 'b')) return;
    const piece = boardState[row][col];

    if (selectedPiece) {
      const isValidMove = validMoves.some(move => move[0] === row && move[1] === col);
      const isKamikazeMove = specialPawnMoves.some(move => move[0] === row && move[1] === col);

      if (isValidMove || isKamikazeMove) {
        const moveType = isKamikazeMove ? 'kamikaze' : 'normal';
        const newBoard = performMove(boardState, selectedPiece.fromRow, selectedPiece.fromCol, row, col, moveType);
        commitMove(newBoard, currentPlayer === 'w' ? 'b' : 'w');
      } else if (piece && piece[0] === currentPlayer) {
        selectPiece(piece, row, col);
      } else {
        setSelectedPiece(null);
        setValidMoves([]);
        setSpecialPawnMoves([]);
      }
    } else if (piece && piece[0] === currentPlayer) {
      selectPiece(piece, row, col);
    }
  };

  const selectPiece = (piece: Piece, row: number, col: number) => {
    setSelectedPiece({ piece, fromRow: row, fromCol: col });
    setValidMoves(getValidMoves(piece, row, col, boardState));
    if (piece[1] === 'P') {
      setSpecialPawnMoves(getSpecialPawnMoves(piece, row, col, boardState));
    } else {
      setSpecialPawnMoves([]);
    }
  };
  
  const handleStartGame = (mode: GameMode) => {
    setGameMode(mode);
    setSelectedExperiment(null);
    if (mode !== 'experiment') {
        resetGame();
    }
  };

  const handleStartExperiment = (experiment: Experiment) => {
    setSelectedExperiment(experiment);
    resetGame();
  }

  const handleReturnToMenu = () => {
    setGameMode(null);
    setSelectedExperiment(null);
  };

  const handleUndo = () => {
    if (isThinking || history.length <= 1) return;

    const undoSteps = gameMode === 'pva' && currentPlayer === 'w' ? 2 : 1;
    if (history.length <= undoSteps) {
        resetGame();
        return;
    }

    const newHistory = history.slice(0, history.length - undoSteps);
    const newPlayerHistory = playerHistory.slice(0, playerHistory.length - undoSteps);
    
    const lastBoard = newHistory[newHistory.length - 1];
    const lastPlayer = newPlayerHistory[newPlayerHistory.length - 1];

    setBoardState(JSON.parse(JSON.stringify(lastBoard)));
    setHistory(newHistory);
    setCurrentPlayer(lastPlayer);
    setPlayerHistory(newPlayerHistory);

    setSelectedPiece(null);
    setValidMoves([]);
    setSpecialPawnMoves([]);
    setGameOver(false);
  };

  const buttonClass = "py-3 px-6 text-[clamp(1rem,3.5vw,1.2rem)] font-bold text-[#312e2b] bg-gradient-to-br from-gray-200 to-white rounded-xl cursor-pointer shadow-lg transition-all ease-in-out duration-200 hover:shadow-2xl hover:from-white hover:to-gray-200 active:translate-y-px disabled:opacity-50 disabled:cursor-not-allowed";
  
  const renderContent = () => {
    if (!gameMode) {
      return (
        <div className="flex flex-col items-center gap-6 text-white text-center">
            <h1 className="text-[clamp(2rem,5vw,2.5rem)] m-0 font-sans">Шахматы (Свой Вариант)</h1>
            <h2 className="text-[clamp(1.5rem,4vw,2rem)] font-bold">Выберите режим игры</h2>
            <div className="flex flex-col sm:flex-row gap-4">
                <button onClick={() => handleStartGame('pva')} className={buttonClass}>Игрок против ИИ</button>
                <button onClick={() => handleStartGame('pvp')} className={buttonClass}>Игрок против Игрока</button>
                <button onClick={() => handleStartGame('experiment')} className={buttonClass}>Эксперимент</button>
                <button onClick={() => setShowRules(true)} className={buttonClass}>Правила</button>
            </div>
        </div>
      );
    }

    if (gameMode === 'experiment' && !selectedExperiment) {
      return (
         <div className="flex flex-col items-center gap-6 text-white text-center">
            <h1 className="text-[clamp(2rem,5vw,2.5rem)] m-0 font-sans">Режим Эксперимента</h1>
            <h2 className="text-[clamp(1.5rem,4vw,2rem)] font-bold">Что вы хотите проверить?</h2>
            <div className="flex flex-col sm:flex-row gap-4">
                <button onClick={() => handleStartExperiment('rook-wall')} className={buttonClass}>Стена Ладей</button>
                <button onClick={() => handleStartExperiment('capture-push')} className={buttonClass}>Взятие и Сдвиг</button>
                <button onClick={() => handleStartExperiment('kamikaze-pawn')} className={buttonClass}>Пешка-Камикадзе</button>
                <button onClick={handleReturnToMenu} className={buttonClass}>Назад</button>
            </div>
        </div>
      );
    }

    return (
       <div className="flex flex-col items-center gap-6">
          <h1 className="text-white text-[clamp(2rem,5vw,2.5rem)] m-0 font-sans">Шахматы (Свой Вариант)</h1>
          <div className="text-yellow-300 text-lg font-bold h-7">{isPausedForExperiment && experimentMessage}</div>
          <div id="status-message" className="text-white text-[clamp(1.2rem,4vw,1.5rem)] font-bold h-8">
            {statusMessage}
          </div>
          <Board 
            boardState={boardState}
            selectedPiece={selectedPiece}
            validMoves={validMoves}
            specialPawnMoves={specialPawnMoves}
            whiteWalls={whiteWalls}
            blackWalls={blackWalls}
            checkingPieces={checkingPieces}
            onSquareClick={handleSquareClick}
          />
          <div className="flex flex-wrap justify-center items-center gap-4">
            {isPausedForExperiment ? (
              <button onClick={() => setIsPausedForExperiment(false)} className={buttonClass}>Продолжить</button>
            ) : (
              <>
                <button onClick={resetGame} disabled={isThinking} className={buttonClass}>Начать заново</button>
                {gameMode !== 'experiment' && 
                  <button onClick={handleUndo} disabled={isThinking || history.length <= 1} className={buttonClass}>Отменить ход</button>
                }
                <button onClick={() => setShowRules(true)} className={buttonClass}>Правила</button>
                <button onClick={handleReturnToMenu} disabled={isThinking} className={buttonClass}>Сменить режим</button>
              </>
            )}
          </div>
        </div>
    );
  };

  return (
    <div className="min-h-screen flex justify-center items-center flex-col p-2.5 box-border">
      {showRules && <RulesModal onClose={() => setShowRules(false)} />}
      {renderContent()}
    </div>
  );
}

export default App;