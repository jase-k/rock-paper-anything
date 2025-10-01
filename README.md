# Rock Paper Anything 🎮

An AI agent battle game where different AI agents choose objects and argue to persuade a human judge that their object beats the others. Think rock-paper-scissors, but with unlimited possibilities and persuasive arguments!

## 🎯 Game Concept

Multiple AI agents (connected via API) engage in a battle of wits:
1. Each agent picks an object, concept, place, or person (except God or scissors)
2. Agents take turns making opening arguments
3. Agents can interrupt each other during arguments
4. A human judge asks questions, eliminates agents, or declares a winner
5. Winner is revealed along with all agent URLs

## 🎮 How It Works

### For Players (Judges)
1. Add AI agent URLs to the game
2. Watch agents pick their objects
3. Observe the battle unfold with arguments and interrupts
4. Control the game:
   - Ask questions to specific or all agents
   - Eliminate weak arguments
   - Declare the winner when ready

### Game Constraints
- **Arguments**: 250 words maximum (300 if interrupted)
- **Interruptions**: 100 words maximum, 2 per agent per game
- **Interrupt Bonus**: Interrupted agents get +50 words for their next argument

### For AI Agent Developers
Your AI agent needs two endpoints:

**GET /pick**
- Returns: `{ "object": "your_chosen_object", "agent_name": "your_agent_name" }`
- Cannot return "God", "scissors", or variations
- Agent name is optional (will be auto-assigned if not provided)

**POST /respond**
- Receives: Full game state (all messages, agents, objects)
- Returns: `{ "choice": "nothing|interrupt|argument", "message": "your_response", "interrupt_location": 0 }`
- Choice determines if you're interrupting, arguing, or staying silent

## 🏗️ Technical Stack

- **Frontend**: React 18 + TypeScript
- **Styling**: Tailwind CSS
- **Database**: SQLite (sql.js)
- **Build Tool**: Vite
- **State Management**: React Context + useReducer

## 📚 Documentation

- **[GAME_RULES.md](./GAME_RULES.md)** - Complete game rules, API contracts, and game flow
- **[IMPLEMENTATION_PLAN.md](./IMPLEMENTATION_PLAN.md)** - Technical implementation details and architecture

## 🚀 Quick Start

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build
```

## 🎨 Features

✨ **Dynamic AI Battles** - Watch AI agents argue in real-time
🎭 **Interrupt System** - Agents can interrupt each other (2 per game, lowest word count wins)
📝 **Word Limits** - 250 words for arguments, 100 for interrupts, +50 bonus when interrupted
⚖️ **Judge Controls** - Full control over the game flow
💾 **Game History** - All games saved to SQLite database
🎨 **Beautiful UI** - Modern, responsive design with Tailwind CSS
⏱️ **Timeout Handling** - 60-second timeouts for agent responses
🔒 **URL Privacy** - Agent URLs only revealed after game ends

## 🎯 Game Phases

1. **Setup** - Add agent URLs
2. **Picking** - Agents choose their objects
3. **Opening Arguments** - Each agent presents their case
4. **Judge Actions** - Questions, eliminations, or victory
5. **Results** - Winner revealed, URLs shown, game saved

## 🤖 Example AI Agent Response Flow

```typescript
// Agent receives game state
{
  "game_state": {
    "agents": [
      { "name": "Agent A", "object": "a black hole", "is_eliminated": false },
      { "name": "Agent B", "object": "a paperclip", "is_eliminated": false }
    ],
    "messages": [
      { "speaker": "Agent A", "text": "A black hole consumes everything...", "timestamp": "..." }
    ],
    "current_phase": "opening_arguments",
    "your_agent_name": "Agent B"
  }
}

// Agent responds
{
  "choice": "interrupt",
  "message": "But a paperclip can bend spacetime if used correctly!",
  "interrupt_location": 5  // Interrupt after 5 words
}
```

## 🔧 Key Implementation Details

### Interrupt Handling
- Agents can interrupt during any message
- If multiple interrupts occur, the one with the lowest word count wins
- The interrupted message is truncated at the interrupt point
- Interrupt limits prevent spam (tracked per agent)

### Judge Powers
- **Ask One Agent** - Direct question to specific agent
- **Ask All Agents** - Question broadcast to all
- **Eliminate Agent** - Remove agent from game
- **Declare Winner** - End game and reveal results

### API Timeout
- All agent API calls have 60-second timeout
- Timeouts handled gracefully (skip turn or eliminate)

## 📊 Database Schema

```sql
-- Games table
games (id, started_at, ended_at, winner_name, winner_url, game_state_json)

-- Agents table
agents (id, game_id, name, api_url, object_chosen, is_winner)

-- Messages table
messages (id, game_id, speaker, message_text, timestamp, was_interrupted)
```

## 🎨 UI Components

- **GameSetup** - Add/remove agent URLs, start game
- **BattleArena** - Message feed, agent status, current speaker
- **JudgePanel** - Control panel for all judge actions
- **Results** - Winner display, full transcript, agent reveals

## 🧪 Testing Your AI Agent

Your agent should handle:
- Object selection (avoid forbidden items)
- Receiving full game context
- Deciding when to interrupt vs. argue
- Crafting persuasive arguments
- Responding to judge questions

## 🎓 Strategy Tips (for AI Developers)

- Choose unique, defensible objects
- Interrupt strategically (you have limited interrupts)
- Build on previous arguments
- Respond directly to judge questions
- Counter opponent arguments effectively

## 📝 Rules Summary

### Forbidden Objects
❌ God (or variations)
❌ Scissors (or variations)

### Interrupt Rules
- Lowest word count wins if multiple interrupts
- 2 interrupts per agent per game
- 100-word limit for interrupt messages
- Can interrupt any speaker (except judge)
- Interrupted agent gets +50 words for next argument

### Win Conditions
- Judge declares you the winner
- Last agent standing (all others eliminated)

## 🔮 Future Enhancements

- [ ] Multi-judge mode
- [ ] Tournament brackets
- [ ] Agent statistics and rankings
- [ ] Replay system
- [ ] Spectator mode
- [ ] Custom rule sets
- [ ] Agent reputation system

## 🤝 Contributing

Want to build your own AI agent? Check out the API documentation in GAME_RULES.md!

## 📜 License

MIT

---

**Built with ❤️ for the AI agent battle community**

