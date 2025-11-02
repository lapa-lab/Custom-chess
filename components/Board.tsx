
import React from 'react';
import { BoardState, SelectedPiece } from '../types';
import Square from './Square';

interface BoardProps {
  boardState: BoardState;
  selectedPiece: SelectedPiece | null;
  validMoves: number[][];
  specialPawnMoves: number[][];
  whiteWalls: Set<string>;
  blackWalls: Set<string>;
  checkingPieces: number[][];
  onSquareClick: (row: number, col: number) => void;
}

const Board: React.FC<BoardProps> = ({
  boardState,
  selectedPiece,
  validMoves,
  specialPawnMoves,
  whiteWalls,
  blackWalls,
  checkingPieces,
  onSquareClick,
}) => {
  return (
    <div className="grid grid-cols-8 grid-rows-8 w-[90vmin] h-[90vmin] max-w-[640px] max-h-[640px] border-6 border-[#5a4a3a] rounded-lg shadow-2xl">
      {boardState.map((row, r) =>
        row.map((piece, c) => (
          <Square
            key={`${r}-${c}`}
            piece={piece}
            isLight={(r + c) % 2 === 0}
            isSelected={!!selectedPiece && selectedPiece.fromRow === r && selectedPiece.fromCol === c}
            isValidMove={validMoves.some(move => move[0] === r && move[1] === c)}
            isSpecialPawnMove={specialPawnMoves.some(move => move[0] === r && move[1] === c)}
            isWhiteWall={whiteWalls.has(`${r},${c}`)}
            isBlackWall={blackWalls.has(`${r},${c}`)}
            isCheckingPiece={checkingPieces.some(pos => pos[0] === r && pos[1] === c)}
            onClick={() => onSquareClick(r, c)}
          />
        ))
      )}
    </div>
  );
};

export default Board;