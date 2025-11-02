import React from 'react';
import { Piece } from '../types';
import { PIECES, PIECE_COLORS } from '../constants';

interface SquareProps {
  piece: Piece | null;
  isLight: boolean;
  isSelected: boolean;
  isValidMove: boolean;
  isSpecialPawnMove: boolean;
  isWhiteWall: boolean;
  isBlackWall: boolean;
  isCheckingPiece: boolean;
  onClick: () => void;
}

const Square: React.FC<SquareProps> = ({
  piece,
  isLight,
  isSelected,
  isValidMove,
  isSpecialPawnMove,
  isWhiteWall,
  isBlackWall,
  isCheckingPiece,
  onClick,
}) => {
  const bgColor = isLight ? 'bg-[#f0d9b5]' : 'bg-[#b58863]';
  const pieceColor = piece ? (piece.startsWith('w') ? `text-[${PIECE_COLORS.w}]` : `text-[${PIECE_COLORS.b}]`) : '';

  const wallClass = isWhiteWall
    ? "after:content-[''] after:absolute after:inset-0 after:bg-yellow-400/40 after:pointer-events-none"
    : isBlackWall
    ? "after:content-[''] after:absolute after:inset-0 after:bg-blue-600/40 after:pointer-events-none"
    : "";
  
  // Determine highlight classes with priority
  let highlightClasses = '';
  if (isCheckingPiece) {
    highlightClasses = 'bg-red-500/40 ring-2 ring-red-600 animate-pulse';
  } else if (isSelected) {
    highlightClasses = 'bg-green-500/70 shadow-inner';
  } else if (isValidMove) {
    highlightClasses = 'bg-sky-400/60 hover:bg-sky-400/80';
  } else if (isSpecialPawnMove) {
    highlightClasses = 'bg-red-500/60 hover:bg-red-500/80';
  }

  const finalClassName = `
    relative w-full h-full flex justify-center items-center 
    text-[clamp(28px,9vmin,60px)] cursor-pointer select-none
    transition-all duration-150 ease-in-out
    ${highlightClasses || bgColor}
    ${pieceColor}
    ${wallClass}
  `;

  return (
    <div className={finalClassName} onClick={onClick}>
      {piece ? PIECES[piece] : ''}
    </div>
  );
};

export default Square;