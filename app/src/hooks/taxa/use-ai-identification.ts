import { useState } from 'react';

import { identifyWithAi } from '@/services/identify-runner';
import type { AiSuggestion } from '@/types/observation';

export type AiMessage = 'disabled' | 'no-server' | 'unavailable' | 'rejected' | 'empty' | null;

export type AiIdentification = {
  suggestions: AiSuggestion[];
  isIdentifying: boolean;
  message: AiMessage;
};

export type AiIdentificationControls = AiIdentification & {
  identify: (photoUri: string) => Promise<void>;
  clear: () => void;
};

const IDLE: AiIdentification = { suggestions: [], isIdentifying: false, message: null };

export function useAiIdentification(): AiIdentificationControls {
  const [state, setState] = useState<AiIdentification>(IDLE);

  async function identify(photoUri: string) {
    if (state.isIdentifying) return;
    setState({ suggestions: [], isIdentifying: true, message: null });
    const outcome = await identifyWithAi(photoUri);
    if (outcome.status === 'ok') {
      setState({
        suggestions: outcome.suggestions,
        isIdentifying: false,
        message: outcome.suggestions.length === 0 ? 'empty' : null,
      });
    } else {
      setState({ suggestions: [], isIdentifying: false, message: outcome.status });
    }
  }

  return { ...state, identify, clear: () => setState(IDLE) };
}
