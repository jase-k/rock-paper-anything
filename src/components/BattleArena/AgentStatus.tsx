import { Agent } from '../../types/game';

interface AgentStatusProps {
  agent: Agent;
  isCurrentSpeaker?: boolean;
}

export default function AgentStatus({ agent, isCurrentSpeaker = false }: AgentStatusProps) {
  return (
    <div
      className={`p-4 rounded-lg border-2 transition-all ${
        agent.isEliminated
          ? 'bg-gray-800 border-red-600 opacity-50'
          : isCurrentSpeaker
          ? 'bg-primary-900 border-primary-500 shadow-lg'
          : 'bg-gray-700 border-gray-600'
      }`}
    >
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-white font-semibold text-lg">{agent.name}</h3>
        {agent.isEliminated && (
          <span className="text-red-400 text-sm font-semibold">ELIMINATED</span>
        )}
        {isCurrentSpeaker && !agent.isEliminated && (
          <span className="text-primary-300 text-sm font-semibold animate-pulse">
            SPEAKING
          </span>
        )}
      </div>
      
      <div className="text-sm space-y-1">
        <p className="text-gray-300">
          <span className="font-semibold">Object:</span>{' '}
          <span className="text-primary-300">{agent.object || 'Not chosen'}</span>
        </p>
        
        {!agent.isEliminated && (
          <>
            <p className="text-gray-300">
              <span className="font-semibold">Interrupts:</span>{' '}
              <span className="text-yellow-400">{agent.interruptsLeft} left</span>
            </p>
            
            {agent.bonusWords > 0 && (
              <p className="text-gray-300">
                <span className="font-semibold">Bonus Words:</span>{' '}
                <span className="text-green-400">+{agent.bonusWords}</span>
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}

