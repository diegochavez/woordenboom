import * as Speech from 'expo-speech';
import { useEffect, useRef, useState } from 'react';

// A shared voice avoids a device-voice lookup on every card. Voice identifiers
// are device-specific, so never persist one across installations.
let dutchVoice: string | undefined;
let voiceLookup: Promise<void> | null = null;
function loadDutchVoice() {
  if (!voiceLookup) {
    voiceLookup = Speech.getAvailableVoicesAsync().then((voices) => {
      const dutch = voices.filter((voice) => voice.language.toLowerCase().startsWith('nl'));
      dutchVoice = (dutch.find((voice) => voice.quality === Speech.VoiceQuality.Enhanced && voice.language.toLowerCase() === 'nl-nl')
        ?? dutch.find((voice) => voice.language.toLowerCase() === 'nl-nl') ?? dutch[0])?.identifier;
    }).catch(() => { voiceLookup = null; });
  }
  return voiceLookup;
}

export function useDutchSpeech(word: string) {
  const generation = useRef(0);
  const [state, setState] = useState({ word, error: '', played: false });

  useEffect(() => {
    generation.current += 1;
    void Speech.stop().catch(() => {});
    return () => {
      generation.current += 1;
      void Speech.stop().catch(() => {});
    };
  }, [word]);

  async function play() {
    const current = ++generation.current;
    setState({ word, error: '', played: false });
    try {
      await Speech.stop(); // Repeated taps replay rather than queue utterances.
      await loadDutchVoice();
      if (generation.current !== current) return;
      Speech.speak(word, {
        language: 'nl-NL', voice: dutchVoice,
        onError: () => { if (generation.current === current) setState({ word, error: 'Pronunciation is unavailable on this device.', played: false }); },
      });
      setState({ word, error: '', played: true });
    } catch {
      if (generation.current === current) setState({ word, error: 'Pronunciation is unavailable on this device.', played: false });
    }
  }

  return { error: state.word === word ? state.error : '', played: state.word === word && state.played, play };
}
