import { WORD_LIMITS } from '../types/game';

/**
 * Count words in a text string
 */
export function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(word => word.length > 0).length;
}

/**
 * Truncate text to a specific word limit
 */
export function truncateToWordLimit(text: string, limit: number): string {
  const words = text.trim().split(/\s+/).filter(word => word.length > 0);
  if (words.length <= limit) return text;
  return words.slice(0, limit).join(' ');
}

/**
 * Check if text exceeds word limit
 */
export function exceedsWordLimit(text: string, limit: number): boolean {
  return countWords(text) > limit;
}

/**
 * Get word limit for an agent's message
 */
export function getWordLimitForAgent(bonusWords: number, isInterrupt: boolean): number {
  if (isInterrupt) {
    return WORD_LIMITS.INTERRUPT;
  }
  return WORD_LIMITS.ARGUMENT + bonusWords;
}

