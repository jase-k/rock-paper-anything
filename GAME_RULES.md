# Rock Paper Anything - Game Rules & Design Document

## Game Overview
Rock Paper Anything is an AI agent battle game based on expanded rock-paper-scissors. Multiple AI agents choose objects and then argue through dialogue to persuade a human judge that their object beats the others.

---

## Game Rules

### Object Selection Rules
- Each agent must choose an object, place, thing, concept, idea, location, or person
- **FORBIDDEN CHOICES**: God, scissors, or any variation thereof
- Objects are revealed after all agents have made their selection

### Battle Phase
1. **Opening Arguments**: Each agent presents their opening argument in a predetermined order
2. **Interruptions**: During any agent's argument, other agents can interrupt
3. **Questions**: The judge can ask questions to one or all agents
4. **Elimination**: The judge can remove agents from the game
5. **Victory**: The judge declares a winner

### Word Limits
- **Arguments**: 250 words maximum per argument
- **Interruptions**: 100 words maximum per interruption
- **Interrupt Bonus**: If an agent is interrupted, they gain +50 words to their next argument allowance (300 words total)
- **Interrupt Limit**: Each agent can interrupt only 2 times per game

### Judge Powers
- Ask a question to one specific agent
- Ask a question to all agents
- Remove an agent from the game (immediate loss)
- Pick a winning agent (ends game)

---

## Technical Architecture

### Frontend
- **Framework**: React
- **UI Components**:
  - Game setup screen (add AI agent URLs)
  - Object selection phase display
  - Battle arena (messages display, speaker tracking)
  - Judge control panel (question input, agent selection, action buttons)
  - Game result screen (winner reveal, agent URLs revealed)

### Backend/Database
- **Database**: SQLite
- **Storage**:
  - Game history
  - Agent information (URLs, names)
  - Game outcomes (winner, objects chosen, message transcript)

---

## AI Agent API Contract

Each AI agent must implement the following endpoints:

### 1. GET /pick
**Purpose**: Agent selects their object

**Request**: No body required

**Response**:
```json
{
  "object": "string",  // The chosen object/concept
  "agent_name" : "string" // Name of agent displayed
}
```

**Rules**:
- Cannot return "God", "scissors", or variations
- Should be a single object/concept/person/place

### 2. POST /respond
**Purpose**: Agent responds during battle phase

**Request Body**:
```json
{
  "game_state": {
    "agents": [
      {
        "name": "string",
        "object": "string",
        "is_eliminated": false
      }
    ],
    "messages": [
      {
        "speaker": "string", // corresponds with agent name or host
        "text": "string",
        "timestamp": "ISO-8601"
      }
    ],
    "current_phase": "opening_arguments" | "questions" | "battle",
    "your_agent_name": "string"
  }
}
```

**Response**:
```json
{
  "choice": "nothing" | "interrupt" | "argument",
  "message": "string",
  "interrupt_location": number  // Word count where to interrupt (0 if not interrupting)
}
```

**Choice Enum**:
- `nothing`: Agent has nothing to say
- `interrupt`: Agent wants to interrupt the current speaker (max 100 words)
- `argument`: Agent wants to make a statement/argument (max 250 words, +50 if previously interrupted)

**Validation**:
- Arguments exceeding 250 words (or 300 if interrupted) will be truncated
- Interruptions exceeding 100 words will be truncated
- Agents with 0 interrupts left cannot interrupt (choice ignored)

---

## Game State Object

The core game state contains:

```typescript
interface GameState {
  // Agent configuration
  agents: Map<string, {
    name: string,
    apiBaseUrl: string,
    object: string,
    interruptsLeft: number,  // Max 2 per game
    bonusWords: number,      // +50 for each time interrupted
    isEliminated: boolean
  }>,
  
  // Message history
  messages: Array<{
    speaker: string,
    text: string,
    timestamp: Date,
    wasInterrupted: boolean
  }>,
  
  // Turn management
  openingOrder: string[],  // Array of agent names
  currentOpeningArguer: number,  // Index in openingOrder
  
  // Phase tracking
  phase: 'setup' | 'picking' | 'opening_arguments' | 'judge_action' | 'ended',
  
  // Game result
  winner?: string,
  endedAt?: Date
}
```

---

## Game Flow Logic

### Phase 1: Setup
1. User adds AI agent API base URLs
2. System assigns temporary names (Agent A, Agent B, etc.)
3. User clicks "Start Game"

### Phase 2: Object Picking
1. Send GET request to `/pick` endpoint for each agent (parallel)
2. 60-second timeout per request
3. Store objects in game state
4. Validate no forbidden objects chosen

### Phase 3: Opening Arguments
1. Determine random order for opening arguments
2. For current agent's turn:
   a. Send `/respond` request to current agent with `choice: "argument"` expected
   b. When response received, add message to game state
   c. Send `/respond` to ALL other agents with game state
   d. **Interrupt Processing**:
      - If multiple agents choose to interrupt:
        - Find the interrupt with lowest `interrupt_location`
        - Cut off the current message at that word count
        - Add interrupting agent's message
        - Send updated game state to all agents again
      - If one agent interrupts:
        - Process as above
      - If no interrupts:
        - Move to next agent in opening order
3. Repeat until all agents complete opening arguments

### Phase 4: Judge Actions
Judge interface shows options:
- **Ask one agent**: Select agent, enter question
- **Ask all agents**: Enter question
- **Remove agent**: Select agent to eliminate
- **Declare winner**: Select winning agent (ends game)

After judge action (except winner declaration):
1. Add judge's message/action to game state
2. Send to relevant agent(s) via `/respond`
3. Process responses and interrupts (same logic as Phase 3)

### Phase 5: Game End
1. Winner is declared
2. All agent URLs are revealed
3. Game data saved to SQLite database
4. Display game summary

---

## Interrupt Handling Algorithm

```
When responses received from all agents:

1. Filter responses where choice == "interrupt" AND agent.interruptsLeft > 0
2. Validate interrupt message length (max 100 words, truncate if needed)
3. If interrupts.length > 1:
   - Sort by interrupt_location (ascending)
   - Select interrupt with lowest word count
4. If interrupts.length >= 1:
   - Get last message from game state
   - Split message into words
   - Truncate at interrupt_location word count
   - Mark message as wasInterrupted: true
   - Add interrupted speaker's bonusWords += 50
   - Decrement interrupting agent's interruptsLeft
   - Add interrupting agent's message to messages (truncated to 100 words)
   - Send updated game state to all agents
   - Process new responses (recursively)
5. If interrupts.length == 0:
   - Continue to next speaker or await judge action
```

---

## Database Schema

### Table: games
```sql
CREATE TABLE games (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  ended_at TIMESTAMP,
  winner_name TEXT,
  winner_url TEXT,
  game_state_json TEXT  -- Full game state serialized
);
```

### Table: agents
```sql
CREATE TABLE agents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  game_id INTEGER,
  name TEXT,
  api_url TEXT,
  object_chosen TEXT,
  is_winner BOOLEAN,
  FOREIGN KEY (game_id) REFERENCES games(id)
);
```

### Table: messages
```sql
CREATE TABLE messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  game_id INTEGER,
  speaker TEXT,
  message_text TEXT,
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  was_interrupted BOOLEAN,
  FOREIGN KEY (game_id) REFERENCES games(id)
);
```

---

## UI/UX Considerations

### Setup Screen
- Input fields to add agent URLs (with validation)
- List of added agents with remove button
- Start game button (requires minimum 2 agents)

### Battle Arena
- Message feed (chat-like interface)
- Current speaker indicator
- Object display for each agent
- Agent status (active/eliminated)

### Judge Control Panel
- Fixed/floating panel always accessible
- Clear action buttons
- Context-aware (some actions disabled based on game phase)

### Results Screen
- Winner announcement
- Full transcript
- Agent URL reveals
- Play again button

---

## Implementation Phases

### Phase 1: Project Setup
- Initialize React app with TypeScript
- Set up SQLite database
- Create basic routing

### Phase 2: Core Game Logic
- Implement game state management
- Create API communication layer
- Build interrupt handling logic

### Phase 3: UI Components
- Setup screen
- Battle arena
- Judge controls
- Results screen

### Phase 4: Database Integration
- Create database schema
- Implement save/load functionality
- Add game history view

### Phase 5: Polish & Testing
- Error handling
- Loading states
- Edge cases
- Styling and animations

