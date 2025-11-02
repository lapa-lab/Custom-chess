export type PieceSymbol = 'R' | 'N' | 'B' | 'Q' | 'K' | 'P';
export type Player = 'w' | 'b';
export type Piece = `${Player}${PieceSymbol}`;

export type BoardState = (Piece | null)[][];

export interface SelectedPiece {
    piece: Piece;
    fromRow: number;
    fromCol: number;
}

export interface Move {
    piece: Piece;
    fromRow: number;
    fromCol: number;
    toRow: number;
    toCol: number;
    type?: 'normal' | 'kamikaze';
}

export type GameMode = 'pvp' | 'pva' | 'experiment';
export type Experiment = 'rook-wall' | 'capture-push' | 'kamikaze-pawn';