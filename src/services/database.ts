import initSqlJs, { Database } from 'sql.js';
import { GameState } from '../types/game';

let db: Database | null = null;

/**
 * Initialize the SQLite database
 */
export async function initDatabase(): Promise<void> {
  const SQL = await initSqlJs({
    locateFile: file => `https://sql.js.org/dist/${file}`
  });
  
  // Try to load existing database from localStorage
  const savedDb = localStorage.getItem('rockPaperAnythingDB');
  if (savedDb) {
    const uint8Array = new Uint8Array(JSON.parse(savedDb));
    db = new SQL.Database(uint8Array);
  } else {
    db = new SQL.Database();
  }
  
  // Create tables if they don't exist
  db.run(`
    CREATE TABLE IF NOT EXISTS games (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      started_at TEXT DEFAULT CURRENT_TIMESTAMP,
      ended_at TEXT,
      winner_name TEXT,
      winner_url TEXT,
      game_state_json TEXT
    );
  `);
  
  db.run(`
    CREATE TABLE IF NOT EXISTS agents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      game_id INTEGER,
      name TEXT,
      api_url TEXT,
      object_chosen TEXT,
      is_winner INTEGER,
      FOREIGN KEY (game_id) REFERENCES games(id)
    );
  `);
  
  db.run(`
    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      game_id INTEGER,
      speaker TEXT,
      message_text TEXT,
      timestamp TEXT DEFAULT CURRENT_TIMESTAMP,
      was_interrupted INTEGER,
      FOREIGN KEY (game_id) REFERENCES games(id)
    );
  `);
  
  saveDatabase();
}

/**
 * Save database to localStorage
 */
function saveDatabase(): void {
  if (!db) return;
  const data = db.export();
  const buffer = Array.from(data);
  localStorage.setItem('rockPaperAnythingDB', JSON.stringify(buffer));
}

/**
 * Save a completed game to the database
 */
export async function saveGame(gameState: GameState): Promise<number> {
  if (!db) {
    throw new Error('Database not initialized');
  }
  
  const winner = gameState.agents.get(gameState.winner || '');
  const winnerUrl = winner?.apiBaseUrl || null;
  
  // Insert game record
  db.run(
    `INSERT INTO games (started_at, ended_at, winner_name, winner_url, game_state_json)
     VALUES (?, ?, ?, ?, ?)`,
    [
      gameState.startedAt.toISOString(),
      gameState.endedAt?.toISOString() || null,
      gameState.winner || null,
      winnerUrl,
      JSON.stringify({
        agents: Array.from(gameState.agents.entries()),
        messages: gameState.messages,
        openingOrder: gameState.openingOrder
      })
    ]
  );
  
  // Get the inserted game ID
  const result = db.exec('SELECT last_insert_rowid() as id');
  const gameId = result[0].values[0][0] as number;
  
  // Insert agents
  for (const agent of gameState.agents.values()) {
    db.run(
      `INSERT INTO agents (game_id, name, api_url, object_chosen, is_winner)
       VALUES (?, ?, ?, ?, ?)`,
      [
        gameId,
        agent.name,
        agent.apiBaseUrl,
        agent.object,
        agent.name === gameState.winner ? 1 : 0
      ]
    );
  }
  
  // Insert messages
  for (const message of gameState.messages) {
    db.run(
      `INSERT INTO messages (game_id, speaker, message_text, timestamp, was_interrupted)
       VALUES (?, ?, ?, ?, ?)`,
      [
        gameId,
        message.speaker,
        message.text,
        message.timestamp.toISOString(),
        message.wasInterrupted ? 1 : 0
      ]
    );
  }
  
  saveDatabase();
  return gameId;
}

/**
 * Get game history (list of all games)
 */
export function getGameHistory(): Array<{
  id: number;
  started_at: string;
  ended_at: string | null;
  winner_name: string | null;
  agent_count: number;
  message_count: number;
}> {
  if (!db) {
    return [];
  }
  
  const result = db.exec(`
    SELECT 
      g.id,
      g.started_at,
      g.ended_at,
      g.winner_name,
      COUNT(DISTINCT a.id) as agent_count,
      COUNT(DISTINCT m.id) as message_count
    FROM games g
    LEFT JOIN agents a ON g.id = a.game_id
    LEFT JOIN messages m ON g.id = m.game_id
    GROUP BY g.id
    ORDER BY g.started_at DESC
  `);
  
  if (result.length === 0) {
    return [];
  }
  
  return result[0].values.map(row => ({
    id: row[0] as number,
    started_at: row[1] as string,
    ended_at: row[2] as string | null,
    winner_name: row[3] as string | null,
    agent_count: row[4] as number,
    message_count: row[5] as number
  }));
}

/**
 * Get full game details by ID
 */
export function getGameById(gameId: number): {
  game: any;
  agents: any[];
  messages: any[];
} | null {
  if (!db) {
    return null;
  }
  
  // Get game
  const gameResult = db.exec(`SELECT * FROM games WHERE id = ?`, [gameId]);
  if (gameResult.length === 0) {
    return null;
  }
  
  // Get agents
  const agentsResult = db.exec(`SELECT * FROM agents WHERE game_id = ?`, [gameId]);
  
  // Get messages
  const messagesResult = db.exec(
    `SELECT * FROM messages WHERE game_id = ? ORDER BY timestamp ASC`,
    [gameId]
  );
  
  return {
    game: gameResult[0].values[0],
    agents: agentsResult.length > 0 ? agentsResult[0].values : [],
    messages: messagesResult.length > 0 ? messagesResult[0].values : []
  };
}

/**
 * Clear all game data (for testing)
 */
export function clearDatabase(): void {
  if (!db) return;
  
  db.run('DELETE FROM messages');
  db.run('DELETE FROM agents');
  db.run('DELETE FROM games');
  
  saveDatabase();
}

