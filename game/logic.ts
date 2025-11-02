import { BoardState, Piece, Player, Move, PieceSymbol, Experiment } from '../types';
import { PIECE_VALUES, AI_DEPTH } from '../constants';

export function isInBounds(r: number, c: number): boolean {
    return r >= 0 && r < 8 && c >= 0 && c < 8;
}

export function getWallSquares(board: BoardState, color: Player): Set<string> {
    const wallSquares = new Set<string>();
    const rook = `${color}R` as Piece;

    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            if (board[r][c] !== rook) continue;

            let wallPath: string[] = [];
            for (let nc = c + 1; nc < 8; nc++) {
                const piece = board[r][nc];
                if (piece) {
                    if (piece === rook) {
                        wallPath.forEach(sq => wallSquares.add(sq));
                    }
                    break;
                } else {
                    wallPath.push(`${r},${nc}`);
                }
            }

            wallPath = [];
            for (let nr = r + 1; nr < 8; nr++) {
                const piece = board[nr][c];
                if (piece) {
                    if (piece === rook) {
                        wallPath.forEach(sq => wallSquares.add(sq));
                    }
                    break;
                } else {
                    wallPath.push(`${nr},${c}`);
                }
            }
        }
    }
    return wallSquares;
}

export function isSquareAttacked(board: BoardState, row: number, col: number, attackerColor: Player): boolean {
    const targetColor = attackerColor === 'w' ? 'b' : 'w';
    const defenderWall = getWallSquares(board, targetColor);

    // Check for knight attacks
    const knightMoves = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
    for (const [dr, dc] of knightMoves) {
        const nr = row + dr, nc = col + dc;
        if (isInBounds(nr, nc) && board[nr][nc] === `${attackerColor}N`) return true;
    }

    // Check for sliding piece attacks (Rook, Bishop, Queen)
    const directions = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1]];
    for (const [dr, dc] of directions) {
        let nr = row + dr, nc = col + dc;
        while (isInBounds(nr, nc)) {
            if (defenderWall.has(`${nr},${nc}`)) break;

            const piece = board[nr][nc];
            if (piece) {
                if (piece[0] === attackerColor) {
                    const pieceType = piece[1] as PieceSymbol;
                    if (Math.abs(dr) === Math.abs(dc)) { // Diagonal attack
                        if (pieceType === 'B' || pieceType === 'Q') return true;
                    } else { // Straight attack
                        if (pieceType === 'R' || pieceType === 'Q') return true;
                    }
                }
                break; 
            }
            nr += dr; nc += dc;
        }
    }

    // Check for pawn attacks
    const pawnDir = attackerColor === 'w' ? 1 : -1;
    const pawnAttacks = [[row + pawnDir, col - 1], [row + pawnDir, col + 1]];
    for (const [nr, nc] of pawnAttacks) {
        if (isInBounds(nr, nc) && board[nr][nc] === `${attackerColor}P`) return true;
    }

    // Check for king attacks
    const kingMoves = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
    for (const [dr, dc] of kingMoves) {
        const nr = row + dr, nc = col + dc;
        if (isInBounds(nr, nc) && board[nr][nc] === `${attackerColor}K`) return true;
    }

    return false;
}

export function isKingInCheck(board: BoardState, kingColor: Player): boolean {
    let kRow: number | undefined, kCol: number | undefined;
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            if (board[r][c] === `${kingColor}K`) {
                kRow = r; kCol = c; break;
            }
        }
        if (kRow !== undefined) break;
    }
    if (kRow === undefined || kCol === undefined) return false;

    const opponentColor = kingColor === 'w' ? 'b' : 'w';
    return isSquareAttacked(board, kRow, kCol, opponentColor);
}

export function getCheckingPieces(board: BoardState, kingColor: Player): number[][] {
    const attackers: number[][] = [];
    let kRow: number | undefined, kCol: number | undefined;

    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            if (board[r][c] === `${kingColor}K`) {
                kRow = r; kCol = c; break;
            }
        }
        if (kRow !== undefined) break;
    }

    if (kRow === undefined || kCol === undefined) return [];

    const attackerColor = kingColor === 'w' ? 'b' : 'w';
    const defenderWall = getWallSquares(board, kingColor);

    // Check for knight attacks
    const knightMoves = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
    for (const [dr, dc] of knightMoves) {
        const nr = kRow + dr, nc = kCol + dc;
        if (isInBounds(nr, nc) && board[nr][nc] === `${attackerColor}N`) {
            attackers.push([nr, nc]);
        }
    }

    // Check for sliding piece attacks
    const directions = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1]];
    for (const [dr, dc] of directions) {
        let nr = kRow + dr, nc = kCol + dc;
        while (isInBounds(nr, nc)) {
            if (defenderWall.has(`${nr},${nc}`)) break;

            const piece = board[nr][nc];
            if (piece) {
                if (piece[0] === attackerColor) {
                    const pieceType = piece[1] as PieceSymbol;
                    if (Math.abs(dr) === Math.abs(dc)) { // Diagonal
                        if (pieceType === 'B' || pieceType === 'Q') attackers.push([nr, nc]);
                    } else { // Straight
                        if (pieceType === 'R' || pieceType === 'Q') attackers.push([nr, nc]);
                    }
                }
                break;
            }
            nr += dr; nc += dc;
        }
    }

    // Check for pawn attacks
    const pawnDir = attackerColor === 'w' ? 1 : -1;
    const pawnAttacks = [[kRow + pawnDir, kCol - 1], [kRow + pawnDir, kCol + 1]];
    for (const [nr, nc] of pawnAttacks) {
        if (isInBounds(nr, nc) && board[nr][nc] === `${attackerColor}P`) {
            attackers.push([nr, nc]);
        }
    }

    // Check for king attacks
    const kingMoves = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
    for (const [dr, dc] of kingMoves) {
        const nr = kRow + dr, nc = kCol + dc;
        if (isInBounds(nr, nc) && board[nr][nc] === `${attackerColor}K`) {
            attackers.push([nr, nc]);
        }
    }

    return attackers;
}


function cascadePush(
    board: BoardState, 
    startR: number, 
    startC: number, 
    pushR: number, 
    pushC: number, 
    pieceToPlace: Piece
): void {
    let currentR = startR;
    let currentC = startC;
    let pieceToPush: Piece | null = pieceToPlace;

    while (pieceToPush) {
        if (!isInBounds(currentR, currentC)) {
            // Piece is pushed off the board and disappears.
            break; 
        }

        const pieceOnTarget = board[currentR][currentC];
        
        // If the push chain hits a king, the king is immovable.
        // The piece being pushed is "crushed" and disappears, and the chain stops.
        if (pieceOnTarget && pieceOnTarget[1] === 'K') {
            break;
        }

        board[currentR][currentC] = pieceToPush;
        pieceToPush = pieceOnTarget;
        
        currentR += pushR;
        currentC += pushC;
    }
}

export function performMove(
    board: BoardState,
    fromRow: number,
    fromCol: number,
    toRow: number,
    toCol: number,
    moveType: 'normal' | 'kamikaze' = 'normal'
): BoardState {
    const newBoard = JSON.parse(JSON.stringify(board));
    
    if (moveType === 'kamikaze') {
        newBoard[fromRow][fromCol] = null;
        newBoard[toRow][toCol] = null;
        return newBoard;
    }
    
    const movingPiece = newBoard[fromRow][fromCol];

    if (!movingPiece) {
        console.error("Attempted to move a null piece.");
        return newBoard;
    }

    const capturedPiece = newBoard[toRow][toCol];

    newBoard[fromRow][fromCol] = null;
    newBoard[toRow][toCol] = movingPiece;

    // The special "capture and push" rule only applies when the CAPTURING piece is NOT a King or Pawn.
    if (capturedPiece && movingPiece[1] !== 'K' && movingPiece[1] !== 'P') {
        // The special rule also doesn't apply if the CAPTURED piece is a Pawn (it's just removed).
        // A King can't be captured anyway.
        if (capturedPiece[1] !== 'P') {
            const capturedColor = capturedPiece[0] as Player;
            const newPawn = `${capturedColor}P` as Piece;
            
            const dr = toRow - fromRow;
            const dc = toCol - fromCol;

            const pushR = Math.sign(dr);
            const pushC = Math.sign(dc);

            // Push starts from the square the piece was captured on, in the direction of the attack.
            const pushToR = toRow + pushR;
            const pushToC = toCol + pushC;

            cascadePush(newBoard, pushToR, pushToC, pushR, pushC, newPawn);
        }
    }
    // If the moving piece is a King or Pawn, or if the captured piece is a Pawn, it's a standard capture.
    // The piece has already been moved and the captured piece removed, so no further action is needed.

    // Pawn Promotion Check
    const pieceAfterMove = newBoard[toRow][toCol];
    if (pieceAfterMove) { 
        if (pieceAfterMove === 'wP' && toRow === 0) {
            newBoard[toRow][toCol] = 'wQ';
        } else if (pieceAfterMove === 'bP' && toRow === 7) {
            newBoard[toRow][toCol] = 'bQ';
        }
    }
    
    return newBoard;
}

function getPawnMoves(r: number, c: number, color: Player, board: BoardState): number[][] {
    const moves = [];
    const dir = color === 'w' ? -1 : 1;
    const startRow = color === 'w' ? 6 : 1;

    const r1 = r + dir;
    if (isInBounds(r1, c) && !board[r1][c]) {
        moves.push([r1, c]);
        const r2 = r + (dir * 2);
        if (r === startRow && isInBounds(r2, c) && !board[r2][c]) {
            moves.push([r2, c]);
        }
    }

    const captureMoves = [[r1, c - 1], [r1, c + 1]];
    for (const [nr, nc] of captureMoves) {
        const target = isInBounds(nr, nc) ? board[nr][nc] : null;
        if (target && target[0] !== color && target[1] !== 'K') {
            moves.push([nr, nc]);
        }
    }

    const sideMoves = [[r, c - 1], [r, c + 1]];
    for (const [nr, nc] of sideMoves) {
        if (isInBounds(nr, nc) && !board[nr][nc]) {
            moves.push([nr, nc]);
        }
    }

    return moves;
}

export function getSpecialPawnMoves(piece: Piece, row: number, col: number, board: BoardState): number[][] {
    if (piece[1] !== 'P') {
        return [];
    }

    const color = piece[0] as Player;
    const pawnSquareParity = (row + col) % 2;
    let isEmpowered = false;

    for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
            if (dr === 0 && dc === 0) continue;
            const bishopR = row + dr;
            const bishopC = col + dc;
            if (isInBounds(bishopR, bishopC)) {
                const adjacentPiece = board[bishopR][bishopC];
                const bishopSquareParity = (bishopR + bishopC) % 2;
                if (adjacentPiece === `${color}B` && pawnSquareParity === bishopSquareParity) {
                    isEmpowered = true;
                    break;
                }
            }
        }
        if (isEmpowered) break;
    }

    if (!isEmpowered) {
        return [];
    }

    const moves: number[][] = [];
    const directions = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
    for (const [dr, dc] of directions) {
        let nr = row + dr;
        let nc = col + dc;
        while (isInBounds(nr, nc)) {
            const target = board[nr][nc];
            if (!target) {
                moves.push([nr, nc]);
            } else if (target[0] !== color) {
                if (target[1] !== 'K') {
                    moves.push([nr, nc]);
                }
                break;
            } else {
                break;
            }
            nr += dr;
            nc += dc;
        }
    }
    return moves;
}


function getKnightMoves(r: number, c: number, color: Player, board: BoardState): number[][] {
    const moves = [];
    const knightMoves = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
    for (const [dr, dc] of knightMoves) {
        const nr = r + dr, nc = c + dc;
        if (isInBounds(nr, nc)) {
            const target = board[nr][nc];
            if (!target || (target[0] !== color && target[1] !== 'K')) {
                moves.push([nr, nc]);
            }
        }
    }
    return moves;
}

function getKingMoves(r: number, c: number, color: Player, board: BoardState): number[][] {
    const moves = [];
    const kingMoves = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
    for (const [dr, dc] of kingMoves) {
        const nr = r + dr, nc = c + dc;
        if (isInBounds(nr, nc)) {
            const target = board[nr][nc];
            // Generate move to any adjacent square not occupied by a friendly piece.
            // The check for moving into an attacked square is handled later in getValidMoves.
            if (!target || (target[0] !== color && target[1] !== 'K')) {
                moves.push([nr, nc]);
            }
        }
    }
    return moves;
}


function getSlidingMoves(r: number, c: number, color: Player, board: BoardState, directions: number[][], wallSquares: Set<string>): number[][] {
    const moves = [];
    for (const [dr, dc] of directions) {
        let nr = r + dr, nc = c + dc;
        while (isInBounds(nr, nc)) {
            if (wallSquares.has(`${nr},${nc}`)) break;
            const target = board[nr][nc];
            if (!target) {
                moves.push([nr, nc]);
            } else {
                if (target[0] !== color) {
                    if (target[1] !== 'K') {
                        moves.push([nr, nc]);
                    }
                }
                break;
            }
            nr += dr; nc += dc;
        }
    }
    return moves;
}

export function getValidMoves(piece: Piece, row: number, col: number, board: BoardState): number[][] {
    const pseudoMoves: number[][] = [];
    const color = piece[0] as Player;
    const type = piece[1] as PieceSymbol;

    const opponentColor = color === 'w' ? 'b' : 'w';
    const opponentWall = getWallSquares(board, opponentColor);

    switch (type) {
        case 'P': pseudoMoves.push(...getPawnMoves(row, col, color, board)); break;
        case 'N': pseudoMoves.push(...getKnightMoves(row, col, color, board)); break;
        case 'B': pseudoMoves.push(...getSlidingMoves(row, col, color, board, [[-1, -1], [-1, 1], [1, -1], [1, 1]], opponentWall)); break;
        case 'R': pseudoMoves.push(...getSlidingMoves(row, col, color, board, [[-1, 0], [1, 0], [0, -1], [0, 1]], opponentWall)); break;
        case 'Q': pseudoMoves.push(...getSlidingMoves(row, col, color, board, [[-1, -1], [-1, 1], [1, -1], [1, 1], [-1, 0], [1, 0], [0, -1], [0, 1]], opponentWall)); break;
        case 'K': pseudoMoves.push(...getKingMoves(row, col, color, board)); break;
    }

    const legalMoves: number[][] = [];
    for (const move of pseudoMoves) {
        const [toR, toC] = move;
        if (opponentWall.has(`${toR},${toC}`)) continue;

        const tempBoard = performMove(board, row, col, toR, toC, 'normal');

        if (!isKingInCheck(tempBoard, color)) {
            legalMoves.push(move);
        }
    }
    return legalMoves;
}

// --- AI Logic ---

function getAllPossibleMoves(board: BoardState, color: Player): Move[] {
    const allMoves: Move[] = [];
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const piece = board[r][c];
            if (piece && piece[0] === color) {
                const validNormalMoves = getValidMoves(piece, r, c, board);
                for (const [toR, toC] of validNormalMoves) {
                    allMoves.push({ piece, fromRow: r, fromCol: c, toRow: toR, toCol: toC, type: 'normal' });
                }

                if (piece[1] === 'P') {
                    const specialMoves = getSpecialPawnMoves(piece, r, c, board);
                    for (const [toR, toC] of specialMoves) {
                        const tempBoard = performMove(board, r, c, toR, toC, 'kamikaze');
                        if (!isKingInCheck(tempBoard, color)) {
                             allMoves.push({ piece, fromRow: r, fromCol: c, toRow: toR, toCol: toC, type: 'kamikaze' });
                        }
                    }
                }
            }
        }
    }
    return allMoves;
}

export function isCheckmate(board: BoardState, player: Player): boolean {
    if (!isKingInCheck(board, player)) return false;
    return getAllPossibleMoves(board, player).length === 0;
}

export function isStalemate(board: BoardState, player: Player): boolean {
    if (isKingInCheck(board, player)) return false;
    return getAllPossibleMoves(board, player).length === 0;
}

function simulateMove(board: BoardState, move: Move): BoardState {
    return performMove(board, move.fromRow, move.fromCol, move.toRow, move.toCol, move.type ?? 'normal');
}

function evaluateBoard(board: BoardState): number {
    let totalScore = 0;
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const piece = board[r][c];
            if (piece) {
                const value = PIECE_VALUES[piece[1] as PieceSymbol];
                totalScore += (piece[0] === 'b' ? value : -value);
            }
        }
    }
    return totalScore;
}

function minimax(board: BoardState, depth: number, alpha: number, beta: number, isMaximizingPlayer: boolean): number {
    if (depth === 0) {
        return evaluateBoard(board);
    }

    if (isMaximizingPlayer) { // AI's turn (black)
        let bestScore = -Infinity;
        const moves = getAllPossibleMoves(board, 'b');
        if (isCheckmate(board, 'b')) return -1000000;
        if (isStalemate(board, 'b')) return 0;


        for (const move of moves) {
            const newBoard = simulateMove(board, move);
            const score = minimax(newBoard, depth - 1, alpha, beta, false);
            bestScore = Math.max(bestScore, score);
            alpha = Math.max(alpha, bestScore);
            if (beta <= alpha) break;
        }
        return bestScore;
    } else { // Player's turn (white)
        let bestScore = +Infinity;
        const moves = getAllPossibleMoves(board, 'w');
        if (isCheckmate(board, 'w')) return 1000000;
        if (isStalemate(board, 'w')) return 0;


        for (const move of moves) {
            const newBoard = simulateMove(board, move);
            const score = minimax(newBoard, depth - 1, alpha, beta, true);
            bestScore = Math.min(bestScore, score);
            beta = Math.min(beta, bestScore);
            if (beta <= alpha) break;
        }
        return bestScore;
    }
}

export function findBestMove(currentBoard: BoardState, playerColor: Player): Move | null {
    let bestScore = -Infinity;
    let bestMove: Move | null = null;
    const possibleMoves = getAllPossibleMoves(currentBoard, playerColor);
    if (possibleMoves.length === 0) return null;
    
    possibleMoves.sort(() => Math.random() - 0.5);

    for (const move of possibleMoves) {
        const tempBoard = simulateMove(currentBoard, move);
        const score = minimax(tempBoard, AI_DEPTH - 1, -Infinity, +Infinity, false);
        if (score > bestScore) {
            bestScore = score;
            bestMove = move;
        }
    }
    return bestMove;
}

// --- Experiment Mode Logic ---

export function hasRookWall(board: BoardState, color: Player): boolean {
    const rook = `${color}R` as Piece;
    const rooks: { r: number, c: number }[] = [];
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            if (board[r][c] === rook) {
                rooks.push({ r, c });
            }
        }
    }

    for (let i = 0; i < rooks.length; i++) {
        for (let j = i + 1; j < rooks.length; j++) {
            const r1 = rooks[i];
            const r2 = rooks[j];
            
            if (r1.r === r2.r) {
                const startC = Math.min(r1.c, r2.c);
                const endC = Math.max(r1.c, r2.c);
                if (endC <= startC + 1) continue;
                let pathIsClear = true;
                for (let c = startC + 1; c < endC; c++) {
                    if (board[r1.r][c] !== null) {
                        pathIsClear = false;
                        break;
                    }
                }
                if (pathIsClear) return true;
            }

            if (r1.c === r2.c) {
                const startR = Math.min(r1.r, r2.r);
                const endR = Math.max(r1.r, r2.r);
                if (endR <= startR + 1) continue;
                let pathIsClear = true;
                for (let r = startR + 1; r < endR; r++) {
                    if (board[r][r1.c] !== null) {
                        pathIsClear = false;
                        break;
                    }
                }
                if (pathIsClear) return true;
            }
        }
    }

    return false;
}

export function isKamikazeSetup(board: BoardState, color: Player): boolean {
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const piece = board[r][c];
            if (piece === `${color}P`) {
                 const pawnSquareParity = (r + c) % 2;
                 for (let dr = -1; dr <= 1; dr++) {
                    for (let dc = -1; dc <= 1; dc++) {
                        if (dr === 0 && dc === 0) continue;
                        const bishopR = r + dr;
                        const bishopC = c + dc;
                        if (isInBounds(bishopR, bishopC)) {
                            const adjacentPiece = board[bishopR][bishopC];
                            const bishopSquareParity = (bishopR + bishopC) % 2;
                            if (adjacentPiece === `${color}B` && pawnSquareParity === bishopSquareParity) {
                                return true;
                            }
                        }
                    }
                }
            }
        }
    }
    return false;
}


export function findBestMoveForExperiment(currentBoard: BoardState, playerColor: Player, experiment: Experiment): Move | null {
    const possibleMoves = getAllPossibleMoves(currentBoard, playerColor);
    possibleMoves.sort(() => Math.random() - 0.5);
    if (possibleMoves.length === 0) return null;

    if (experiment === 'rook-wall' && !hasRookWall(currentBoard, playerColor)) {
        for (const move of possibleMoves) {
            const tempBoard = simulateMove(currentBoard, move);
            if (hasRookWall(tempBoard, playerColor)) return move;
        }
    }

    if (experiment === 'capture-push') {
        for (const move of possibleMoves) {
            const capturedPiece = currentBoard[move.toRow][move.toCol];
            if (capturedPiece && capturedPiece[1] !== 'P' && capturedPiece[1] !== 'K') {
                return move;
            }
        }
    }

    if (experiment === 'kamikaze-pawn') {
        const setupExists = isKamikazeSetup(currentBoard, playerColor);
        if (setupExists) {
             for (const move of possibleMoves) {
                if (move.type === 'kamikaze') return move;
             }
        } 
        else {
             for (const move of possibleMoves) {
                const tempBoard = simulateMove(currentBoard, move);
                if (isKamikazeSetup(tempBoard, playerColor)) return move;
            }
        }
    }

    // Fallback to a random, non-competitive move if no specific experiment move is found
    return possibleMoves[0] || null;
}