import { useState } from 'react';
import { useGame } from '../../context/GameContext';
import { Agent } from '../../types/game';

interface JudgePanelProps {
  onAskQuestion: (question: string, targetAgent?: string) => void;
  onEliminate: (agentName: string) => void;
  onDeclareWinner: (agentName: string) => void;
  isProcessing: boolean;
}

export default function JudgePanel({
  onAskQuestion,
  onEliminate,
  onDeclareWinner,
  isProcessing
}: JudgePanelProps) {
  const { gameState } = useGame();
  const [question, setQuestion] = useState('');
  const [selectedAgent, setSelectedAgent] = useState<string>('all');
  const [actionType, setActionType] = useState<'question' | 'eliminate' | 'winner'>('question');

  const activeAgents = Array.from(gameState.agents.values()).filter(
    agent => !agent.isEliminated
  );

  const handleSubmit = () => {
    if (actionType === 'question') {
      if (!question.trim()) {
        alert('Please enter a question');
        return;
      }
      onAskQuestion(question, selectedAgent === 'all' ? undefined : selectedAgent);
      setQuestion('');
    } else if (actionType === 'eliminate') {
      if (selectedAgent === 'all') {
        alert('Please select a specific agent to eliminate');
        return;
      }
      const agent = gameState.agents.get(selectedAgent);
      if (agent && window.confirm(`Are you sure you want to eliminate ${agent.name}?`)) {
        onEliminate(agent.name);
      }
    } else if (actionType === 'winner') {
      if (selectedAgent === 'all') {
        alert('Please select a specific agent as the winner');
        return;
      }
      const agent = gameState.agents.get(selectedAgent);
      if (agent && window.confirm(`Declare ${agent.name} as the winner?`)) {
        onDeclareWinner(agent.name);
      }
    }
  };

  const canSubmit = !isProcessing && (
    (actionType === 'question' && question.trim()) ||
    (actionType !== 'question' && selectedAgent !== 'all')
  );

  return (
    <div className="card">
      <h2 className="text-2xl font-bold text-white mb-4">Judge Controls</h2>
      
      <div className="space-y-4">
        {/* Action Type Selector */}
        <div>
          <label className="block text-gray-300 font-semibold mb-2">Action</label>
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={() => setActionType('question')}
              className={`py-2 px-4 rounded-lg font-semibold transition-colors ${
                actionType === 'question'
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
              }`}
            >
              Ask Question
            </button>
            <button
              onClick={() => setActionType('eliminate')}
              className={`py-2 px-4 rounded-lg font-semibold transition-colors ${
                actionType === 'eliminate'
                  ? 'bg-red-600 text-white'
                  : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
              }`}
            >
              Eliminate
            </button>
            <button
              onClick={() => setActionType('winner')}
              className={`py-2 px-4 rounded-lg font-semibold transition-colors ${
                actionType === 'winner'
                  ? 'bg-green-600 text-white'
                  : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
              }`}
            >
              Declare Winner
            </button>
          </div>
        </div>

        {/* Agent Selector */}
        <div>
          <label className="block text-gray-300 font-semibold mb-2">
            {actionType === 'question' ? 'Ask to' : 'Select Agent'}
          </label>
          <select
            value={selectedAgent}
            onChange={(e) => setSelectedAgent(e.target.value)}
            className="input-field"
            disabled={isProcessing}
          >
            {actionType === 'question' && <option value="all">All Agents</option>}
            {activeAgents.map((agent) => (
              <option key={agent.id} value={agent.id}>
                {agent.name} - {agent.object}
              </option>
            ))}
          </select>
        </div>

        {/* Question Input (only for question action) */}
        {actionType === 'question' && (
          <div>
            <label className="block text-gray-300 font-semibold mb-2">Question</label>
            <textarea
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Enter your question..."
              rows={3}
              className="input-field resize-none"
              disabled={isProcessing}
            />
          </div>
        )}

        {/* Submit Button */}
        <button
          onClick={handleSubmit}
          disabled={!canSubmit}
          className={`w-full py-3 font-bold text-lg rounded-lg transition-colors ${
            actionType === 'eliminate'
              ? 'btn-danger'
              : actionType === 'winner'
              ? 'bg-green-600 hover:bg-green-700 text-white disabled:opacity-50 disabled:cursor-not-allowed'
              : 'btn-primary'
          }`}
        >
          {isProcessing
            ? 'Processing...'
            : actionType === 'question'
            ? 'Ask Question'
            : actionType === 'eliminate'
            ? 'Eliminate Agent'
            : 'Declare Winner'}
        </button>
      </div>

      {/* Agent Count Info */}
      <div className="mt-4 pt-4 border-t border-gray-700">
        <p className="text-gray-400 text-sm">
          Active Agents: <span className="text-white font-semibold">{activeAgents.length}</span>
        </p>
      </div>
    </div>
  );
}

