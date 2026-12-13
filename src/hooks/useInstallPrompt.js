import { useEffect, useState } from 'react';
import {
  getInstallState,
  requestInstall,
  subscribeInstallState
} from '../services/installPrompt';

export function useInstallPrompt() {
  const [state, setState] = useState(getInstallState);

  useEffect(() => subscribeInstallState(setState), []);

  return { ...state, install: requestInstall };
}
