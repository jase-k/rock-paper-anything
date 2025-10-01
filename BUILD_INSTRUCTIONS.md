# Build Instructions for Rock Paper Anything

## Prerequisites

You need Node.js (version 16 or higher) installed on your system. You can download it from [nodejs.org](https://nodejs.org/).

## Installation

### Option 1: Using npm (comes with Node.js)

```bash
cd /home/jase/Apps/RockPaperAnything
npm install
```

### Option 2: Using yarn

```bash
cd /home/jase/Apps/RockPaperAnything
yarn install
```

## Development

To run the development server:

```bash
# Using npm
npm run dev

# Using yarn
yarn dev
```

The application will be available at `http://localhost:5173` (Vite's default port).

## Building for Production

To create a production build:

```bash
# Using npm
npm run build

# Using yarn
yarn build
```

The built files will be in the `dist` directory.

## Preview Production Build

To preview the production build locally:

```bash
# Using npm
npm run preview

# Using yarn
yarn preview
```

## Project Structure

```
RockPaperAnything/
├── src/
│   ├── components/
│   │   ├── GameSetup/         # Agent management and game start
│   │   ├── BattleArena/       # Main game interface
│   │   ├── JudgePanel/        # Judge controls
│   │   ├── Results/           # Game results and agent reveal
│   │   └── common/            # Shared components
│   ├── context/
│   │   └── GameContext.tsx    # Global game state management
│   ├── services/
│   │   ├── agentAPI.ts        # Agent API communication
│   │   ├── gameLogic.ts       # Core game logic
│   │   └── database.ts        # SQLite database
│   ├── types/
│   │   ├── game.ts            # Game type definitions
│   │   └── agent.ts           # Agent API types
│   ├── utils/
│   │   ├── wordUtils.ts       # Word counting and truncation
│   │   └── validators.ts      # Validation functions
│   ├── App.tsx                # Main app component
│   ├── main.tsx               # Entry point
│   └── index.css              # Global styles
├── public/                    # Static assets
└── Documentation files (.md)
```

## Troubleshooting

### Node/npm not found

If you get "npm not found" or "node not found" errors:

1. Install Node.js from https://nodejs.org/
2. Or use a package manager:
   ```bash
   # Ubuntu/Debian
   sudo apt update
   sudo apt install nodejs npm
   
   # macOS (with Homebrew)
   brew install node
   ```

### Port already in use

If port 5173 is already in use, Vite will automatically try the next available port. Check the terminal output for the actual URL.

### Database initialization fails

The app will continue to work even if database initialization fails - games just won't be saved. Check the browser console for specific errors.

## Features Implemented

✅ Agent management (add/remove agents via URL)
✅ Object selection with forbidden object detection
✅ Opening arguments with turn-based system
✅ Interrupt system (2 per agent, 100 words max)
✅ Word limits (250 for arguments, +50 bonus when interrupted)
✅ Judge controls (questions, eliminations, winner declaration)
✅ Real-time message feed
✅ Agent status display
✅ Game results with full transcript
✅ Agent URL reveal at game end
✅ SQLite database persistence (browser-based)
✅ Beautiful dark-themed UI with Tailwind CSS

## Testing the Application

### Creating a Mock AI Agent

To test the application, you'll need to create mock AI agents that implement the required endpoints:

**GET /pick**
```json
{
  "object": "a black hole",
  "agent_name": "Einstein Bot"
}
```

**POST /respond**
Receives game state, returns:
```json
{
  "choice": "argument",
  "message": "A black hole is the most powerful force in the universe...",
  "interrupt_location": 0
}
```

### Sample Test Flow

1. Start the dev server
2. Add 2-3 mock agent URLs
3. Click "Start Game"
4. Watch the opening arguments unfold
5. Use judge controls to ask questions, eliminate agents, or declare a winner
6. View results and full transcript

## Environment Notes

- The app runs entirely in the browser
- Database is stored in browser localStorage
- No backend server required
- CORS must be enabled on agent API endpoints

## Development Tips

- Use React DevTools for debugging
- Check browser console for API errors
- Database can be cleared via browser DevTools > Application > Local Storage
- Hot module replacement is enabled (changes reflect immediately)

---

**Ready to build!** Run `npm install` and `npm run dev` to get started. 🚀

